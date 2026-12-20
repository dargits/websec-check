import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useI18n } from '../../i18n/context';
import { useToast } from './Toast';

export function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();
  const { t } = useI18n();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      showToast(t('common.copiedToast'));
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2 text-xs text-slate-400">
        <span className="font-mono uppercase tracking-wider">{language ?? 'config'}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10"
        >
          {copied ? (
            <>
              <Check className="check-pop h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>{t('common.copied')}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.copy')}</span>
            </>
          )}
        </button>
      </div>
      <pre className="max-w-full overflow-x-auto p-3.5 text-xs leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}
