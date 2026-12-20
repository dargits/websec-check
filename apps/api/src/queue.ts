import { LRUCache } from 'lru-cache';
import { nanoid } from 'nanoid';
import PQueue from 'p-queue';
import type { Logger } from 'pino';
import type { ScanJob, ScanResult } from '@websec/shared';
import type { Config } from './config.js';
import type { QueueStats } from './routes/health.js';
import { ScanFailureError } from './scanner/collect.js';

export type ScanRunner = (normalizedUrl: string) => Promise<ScanResult>;

export type EnqueueOutcome =
  | { kind: 'cached'; job: ScanJob }
  | { kind: 'queued'; job: ScanJob }
  | { kind: 'full' }
  | { kind: 'draining' };

export interface ScanQueueOptions {
  config: Config;
  logger: Logger;
  runner: ScanRunner;
}

const MAX_STORED_JOBS = 500;

export class ScanQueue {
  private readonly queue: PQueue;
  private readonly jobs: LRUCache<string, ScanJob>;
  private readonly urlCache: LRUCache<string, string>;
  private readonly queuedIds: string[] = [];
  private draining = false;

  constructor(private readonly opts: ScanQueueOptions) {
    this.queue = new PQueue({ concurrency: opts.config.SCAN_CONCURRENCY });
    this.jobs = new LRUCache<string, ScanJob>({
      max: MAX_STORED_JOBS,
      ttl: opts.config.RESULT_TTL_HOURS * 60 * 60 * 1000,
    });
    this.urlCache = new LRUCache<string, string>({
      max: MAX_STORED_JOBS,
      ttl: Math.max(1, opts.config.RESULT_CACHE_TTL_MINUTES * 60 * 1000),
    });
  }

  stats(): QueueStats {
    return { size: this.queue.size, pending: this.queue.pending };
  }

  get(id: string): ScanJob | undefined {
    const job = this.jobs.get(id);
    if (!job) return undefined;
    if (job.status === 'queued') {
      const idx = this.queuedIds.indexOf(id);
      return { ...job, position: idx >= 0 ? idx + 1 : 1 };
    }
    return job;
  }

  enqueue(normalizedUrl: string): EnqueueOutcome {
    if (this.draining) return { kind: 'draining' };

    if (this.opts.config.RESULT_CACHE_TTL_MINUTES > 0) {
      const cachedId = this.urlCache.get(normalizedUrl);
      if (cachedId) {
        const cached = this.jobs.get(cachedId);
        if (cached && cached.status !== 'failed') {
          return { kind: 'cached', job: this.get(cachedId) ?? cached };
        }
      }
    }

    if (this.queue.size >= this.opts.config.QUEUE_MAX) {
      return { kind: 'full' };
    }

    const id = nanoid(12);
    const position = this.queuedIds.length + 1;
    const job: ScanJob = { id, status: 'queued', position };
    this.jobs.set(id, job);
    this.queuedIds.push(id);
    if (this.opts.config.RESULT_CACHE_TTL_MINUTES > 0) {
      this.urlCache.set(normalizedUrl, id);
    }

    void this.queue.add(async () => {
      const idx = this.queuedIds.indexOf(id);
      if (idx >= 0) this.queuedIds.splice(idx, 1);

      const running: ScanJob = { id, status: 'running' };
      this.jobs.set(id, running);

      const started = Date.now();
      let host: string;
      try {
        host = new URL(normalizedUrl).hostname;
      } catch {
        host = 'unknown';
      }

      try {
        const result = await this.opts.runner(normalizedUrl);
        const done: ScanJob = { id, status: 'done', result, blockedRequests: result.blockedRequests };
        this.jobs.set(id, done);
        // Log only host + duration + grade (§8). Never log page content or cookies.
        this.opts.logger.info(
          { scanId: id, host, durationMs: Date.now() - started, grade: result.grade, score: result.score },
          'scan completed',
        );
      } catch (err: unknown) {
        const failed: ScanJob =
          err instanceof ScanFailureError
            ? {
                id,
                status: 'failed',
                error: { code: err.code, message: err.vietnameseMessage },
                blockedRequests: err.blockedRequests,
              }
            : {
                id,
                status: 'failed',
                error: {
                  code: 'SCAN_FAILED',
                  message: 'Không thể hoàn tất quá trình quét. Vui lòng thử lại sau.',
                },
              };
        this.jobs.set(id, failed);
        if (this.urlCache.get(normalizedUrl) === id) {
          this.urlCache.delete(normalizedUrl);
        }
        this.opts.logger.warn(
          { scanId: id, host, durationMs: Date.now() - started, errorCode: failed.error?.code },
          'scan failed',
        );
      }
    });

    return { kind: 'queued', job };
  }

  /** Stop accepting new jobs and wait up to `timeoutMs` for running scans to finish (§8). */
  async drain(timeoutMs = 30_000): Promise<void> {
    this.draining = true;
    this.queue.clear();
    this.queuedIds.length = 0;
    await Promise.race([
      this.queue.onIdle(),
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs).unref()),
    ]);
  }
}
