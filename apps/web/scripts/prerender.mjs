/**
 * Build-time SSR prerenderer for static localized routes + sitemap generator.
 * Runs after `vite build` and `vite build --ssr src/entry-server.tsx --outDir dist-ssr`.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, '..');
const distDir = path.join(webDir, 'dist');
const ssrDir = path.join(webDir, 'dist-ssr');

function escapeAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeHtmlText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function serializeJsonLd(data) {
  // Escape `<` so a string containing `</script>` can never break out of the script tag.
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

async function findInterPreloadLinks() {
  const assetsDir = path.join(distDir, 'assets');
  try {
    const files = await fs.readdir(assetsDir);
    const woff2 = files.filter(
      (f) =>
        f.endsWith('.woff2') &&
        (f.includes('inter-latin-wght-normal') || f.includes('inter-vietnamese-wght-normal')),
    );
    return woff2
      .sort()
      .map(
        (f) =>
          `    <link rel="preload" href="/assets/${escapeAttr(f)}" as="font" type="font/woff2" crossorigin />`,
      );
  } catch {
    return [];
  }
}

function buildSeoHeadTags(meta, fontPreloadLinks) {
  const lines = [
    ...fontPreloadLinks,
    `    <meta name="robots" content="${escapeAttr(meta.robots)}" />`,
    `    <link rel="canonical" href="${escapeAttr(meta.canonical)}" />`,
    ...meta.alternates.map(
      (alt) =>
        `    <link rel="alternate" hreflang="${escapeAttr(alt.hreflang)}" href="${escapeAttr(alt.href)}" />`,
    ),
    `    <meta property="og:type" content="website" />`,
    `    <meta property="og:site_name" content="WebSec Check" />`,
    `    <meta property="og:locale" content="${escapeAttr(meta.ogLocale)}" />`,
    `    <meta property="og:locale:alternate" content="${escapeAttr(meta.ogLocaleAlternate)}" />`,
    `    <meta property="og:title" content="${escapeAttr(meta.ogTitle)}" />`,
    `    <meta property="og:description" content="${escapeAttr(meta.ogDescription)}" />`,
    `    <meta property="og:url" content="${escapeAttr(meta.ogUrl)}" />`,
    `    <meta property="og:image" content="${escapeAttr(meta.ogImage)}" />`,
    `    <meta property="og:image:alt" content="${escapeAttr(meta.ogImageAlt)}" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${escapeAttr(meta.ogTitle)}" />`,
    `    <meta name="twitter:description" content="${escapeAttr(meta.ogDescription)}" />`,
    `    <meta name="twitter:image" content="${escapeAttr(meta.ogImage)}" />`,
    `    <meta name="twitter:image:alt" content="${escapeAttr(meta.ogImageAlt)}" />`,
  ];

  for (const schema of meta.jsonLd) {
    lines.push(`    <script type="application/ld+json">${serializeJsonLd(schema)}</script>`);
  }

  return lines.join('\n');
}

function applyTemplate(template, meta, appHtml, fontPreloadLinks) {
  let html = template;
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${escapeAttr(meta.htmlLang)}"`);
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtmlText(meta.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeAttr(meta.description)}" />`,
  );
  html = html.replace('<!--SEO_HEAD-->', buildSeoHeadTags(meta, fontPreloadLinks));
  html = html.replace('<!--APP_HTML-->', appHtml);
  return html;
}

async function main() {
  const templatePath = path.join(distDir, 'index.html');
  const template = await fs.readFile(templatePath, 'utf8');

  const ssrEntryUrl = pathToFileURL(path.join(ssrDir, 'entry-server.js')).href;
  const { render, buildHeadMetadata, buildSitemapXml, INDEXABLE_PAGES, SITE_ORIGIN } =
    await import(ssrEntryUrl);

  const fontPreloadLinks = await findInterPreloadLinks();

  // 1. Prerender all indexable static pages (VI & EN)
  for (const locale of ['vi', 'en']) {
    for (const page of INDEXABLE_PAGES) {
      const stripped = page.path === '' ? '/' : page.path;
      const routeUrl = `/${locale}${page.path}`;
      const meta = buildHeadMetadata(stripped, locale, SITE_ORIGIN);
      const appHtml = render(routeUrl);
      const html = applyTemplate(template, meta, appHtml, fontPreloadLinks);

      const outDir = path.join(distDir, locale, page.path.replace(/^\//, ''));
      await fs.mkdir(outDir, { recursive: true });
      await fs.writeFile(path.join(outDir, 'index.html'), html, 'utf8');
    }

    // 2. Prerender localized 404 pages
    const notFoundMeta = buildHeadMetadata('/404', locale, SITE_ORIGIN);
    const notFoundHtml = applyTemplate(
      template,
      notFoundMeta,
      render(`/${locale}/404`),
      fontPreloadLinks,
    );
    await fs.writeFile(path.join(distDir, locale, '404.html'), notFoundHtml, 'utf8');
  }

  // 3. Clean up template placeholders in fallback dist/index.html (used for dynamic /:lang/r/:id)
  const fallbackHtml = template
    .replace('<!--SEO_HEAD-->', `    <meta name="robots" content="noindex, nofollow" />`)
    .replace('<!--APP_HTML-->', '');
  await fs.writeFile(templatePath, fallbackHtml, 'utf8');

  // 4. Generate sitemap.xml at build time
  const sitemapXml = buildSitemapXml(SITE_ORIGIN);
  await fs.writeFile(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

  // 5. Remove temporary SSR bundle
  await fs.rm(ssrDir, { recursive: true, force: true });

  process.stdout.write(
    `Prerendered ${INDEXABLE_PAGES.length * 2} static pages + 2 localized 404 pages + sitemap.xml (preloaded ${fontPreloadLinks.length} font files).\n`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
