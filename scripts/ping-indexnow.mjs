import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './build.mjs';
import { makeUrlHelpers } from './templates.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SITEMAP_PATH = path.join(DIST, 'sitemap.xml');

const DRY_RUN = process.argv.includes('--dry-run');
const ENDPOINT = process.env.INDEXNOW_ENDPOINT || 'https://api.indexnow.org/indexnow';
const INDEXNOW_KEY = String(process.env.INDEXNOW_KEY || '').trim();

function extractSitemapUrls(xml) {
  return Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1].trim());
}

async function main() {
  if (!fs.existsSync(SITEMAP_PATH)) {
    console.error(`[IndexNow] Missing ${SITEMAP_PATH}. Run "node scripts/build.mjs" first.`);
    process.exit(1);
  }

  const xml = fs.readFileSync(SITEMAP_PATH, 'utf8');
  const urlList = extractSitemapUrls(xml);
  if (!urlList.length) {
    console.error('[IndexNow] No <loc> URLs found in dist/sitemap.xml.');
    process.exit(1);
  }

  if (!INDEXNOW_KEY) {
    console.log(
      `[IndexNow] Skipped: INDEXNOW_KEY env var is not set (${urlList.length} URLs ready in dist/sitemap.xml).`
    );
    console.log(
      '[IndexNow] To enable instant Bing & ChatGPT Search indexing, set INDEXNOW_KEY (8-128 hex/alphanumeric chars), host <key>.txt at your site root, and re-run.'
    );
    process.exit(0);
  }

  if (!/^[a-zA-Z0-9-]{8,128}$/.test(INDEXNOW_KEY)) {
    console.error(
      '[IndexNow] Invalid INDEXNOW_KEY format. Expected 8-128 alphanumeric or hyphen characters.'
    );
    process.exit(1);
  }

  const config = loadConfig();
  const helpers = makeUrlHelpers(config);
  const firstUrl = new URL(urlList[0]);
  const host = firstUrl.host;
  const keyLocation = helpers.absUrl(`/${INDEXNOW_KEY}.txt`);

  // Ensure key verification file exists in dist/ when running in CI before upload
  const keyFile = path.join(DIST, `${INDEXNOW_KEY}.txt`);
  if (!fs.existsSync(keyFile)) {
    fs.writeFileSync(keyFile, `${INDEXNOW_KEY}\n`, 'utf8');
    console.log(`[IndexNow] Wrote verification file -> ${keyFile}`);
  }

  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation,
    urlList,
  };

  if (DRY_RUN) {
    console.log(
      `[IndexNow] DRY RUN — would POST ${urlList.length} URLs for host "${host}" to ${ENDPOINT}`
    );
    console.log(JSON.stringify({ host, keyLocation, urlCount: urlList.length, sample: urlList.slice(0, 3) }, null, 2));
    return;
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  if (res.status === 200 || res.status === 202) {
    console.log(
      `[IndexNow] Submitted ${urlList.length} URLs for ${host} (HTTP ${res.status}).`
    );
  } else {
    const body = await res.text().catch(() => '');
    console.error(
      `[IndexNow] Submission failed (HTTP ${res.status}): ${body.slice(0, 300)}`
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[IndexNow] Unexpected error:', err);
  process.exit(1);
});
