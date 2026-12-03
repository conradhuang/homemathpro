import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeUrlHelpers } from './templates.mjs';
import { buildHomePage, buildStatePage, buildLegalAndUtilityPages } from './pages-static.mjs';
import {
  buildPaintPage,
  buildFlooringPage,
  buildConcretePage,
  buildAcBtuPage,
  buildSolarPage,
} from './pages-calculators.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function envOr(key, fallback) {
  if (Object.prototype.hasOwnProperty.call(process.env, key)) {
    const raw = process.env[key];
    // Allow explicit empty string for SITE_BASE_PATH; for other vars fall back if empty
    if (key === 'SITE_BASE_PATH') return raw;
    if (raw !== undefined && raw.trim() !== '') return raw.trim();
  }
  return fallback;
}

export function loadConfig() {
  const fileConfig = readJson('site.config.json');
  return {
    siteName: fileConfig.siteName || 'HomeMathPro',
    tagline: fileConfig.tagline || '',
    siteOrigin: envOr('SITE_ORIGIN', fileConfig.siteOrigin || 'https://conradhuang.github.io'),
    basePath: envOr('SITE_BASE_PATH', fileConfig.basePath ?? '/homemathpro'),
    contactEmail: envOr('CONTACT_EMAIL', fileConfig.contactEmail || 'hello@homemathpro.com'),
    dataYear: fileConfig.dataYear || 2026,
    tracking: {
      ga4MeasurementId: envOr('GA4_MEASUREMENT_ID', fileConfig.tracking?.ga4MeasurementId || ''),
      clarityProjectId: envOr('CLARITY_PROJECT_ID', fileConfig.tracking?.clarityProjectId || ''),
      goatcounterSite: envOr('GOATCOUNTER_SITE', fileConfig.tracking?.goatcounterSite || ''),
      gscVerification: envOr('GSC_VERIFICATION', fileConfig.tracking?.gscVerification || ''),
    },
    monetization: {
      adsensePublisherId: envOr('ADSENSE_PUBLISHER_ID', fileConfig.monetization?.adsensePublisherId || ''),
      amazonAffiliateTag: envOr('AMAZON_AFFILIATE_TAG', fileConfig.monetization?.amazonAffiliateTag || ''),
      affiliateSolarUrl: envOr('AFFILIATE_SOLAR_URL', fileConfig.monetization?.affiliateSolarUrl || ''),
      affiliateInsuranceUrl: envOr('AFFILIATE_INSURANCE_URL', fileConfig.monetization?.affiliateInsuranceUrl || ''),
      affiliateHomeDepotUrl: envOr('AFFILIATE_HOMEDEPOT_URL', fileConfig.monetization?.affiliateHomeDepotUrl || ''),
      proCheckoutUrl: envOr('PRO_CHECKOUT_URL', fileConfig.monetization?.proCheckoutUrl || ''),
    },
  };
}

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function copyFileEnsureDir(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function routeToOutputFile(page) {
  if (page.outputRelative) return path.join(DIST, page.outputRelative);
  const clean = page.routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  if (!clean) return path.join(DIST, 'index.html');
  return path.join(DIST, clean, 'index.html');
}

function buildAdsTxt(publisherId) {
  const clean = String(publisherId || '').trim();
  if (clean) {
    // IAB ads.txt requires "pub-XXXXXXXXXXXXXXXX" without the "ca-" prefix
    const normalizedPub = clean.replace(/^ca-/i, '');
    return `# HomeMathPro Authorized Digital Sellers\ngoogle.com, ${normalizedPub}, DIRECT, f08c47fec0942fa0\n`;
  }
  return [
    '# HomeMathPro ads.txt',
    '# Set ADSENSE_PUBLISHER_ID (e.g., ca-pub-1234567890123456) in GitHub Actions Repository Variables',
    '# or site.config.json, then rebuild to activate your Google AdSense entry:',
    '# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0',
    '',
  ].join('\n');
}

function buildSitemapXml(pages, helpers) {
  const today = new Date().toISOString().slice(0, 10);
  const entries = pages
    .filter((p) => !p.excludeFromSitemap)
    .map((p) => {
      let priority = '0.7';
      let changefreq = 'monthly';
      if (p.routePath === '/') {
        priority = '1.0';
        changefreq = 'weekly';
      } else if (p.routePath.startsWith('/calculators/')) {
        priority = '0.9';
        changefreq = 'monthly';
      } else if (p.routePath.startsWith('/ev-vs-gas/')) {
        priority = '0.8';
        changefreq = 'monthly';
      }
      return `  <url>
    <loc>${helpers.absUrl(p.routePath)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function buildRobotsTxt(helpers) {
  const trackingDisallow = helpers.url('/tracking-status/');
  const sitemapUrl = helpers.absUrl('/sitemap.xml');
  return `User-agent: *
Allow: /
Disallow: ${trackingDisallow}

Sitemap: ${sitemapUrl}
`;
}

export function buildSite() {
  const config = loadConfig();
  const helpers = makeUrlHelpers(config);
  const states = readJson('src/data/us-states-energy.json');
  const presets = readJson('src/data/ev-presets.json');

  // Clean dist directory
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  // Copy static assets
  copyFileEnsureDir(path.join(ROOT, 'src/styles/main.css'), path.join(DIST, 'assets/styles/main.css'));
  copyFileEnsureDir(path.join(ROOT, 'src/scripts/monetization.js'), path.join(DIST, 'assets/js/monetization.js'));
  copyFileEnsureDir(path.join(ROOT, 'src/scripts/app.js'), path.join(DIST, 'assets/js/app.js'));
  copyFileEnsureDir(path.join(ROOT, 'src/data/calculators.mjs'), path.join(DIST, 'assets/js/calculators.js'));
  copyFileEnsureDir(path.join(ROOT, 'src/assets/favicon.svg'), path.join(DIST, 'assets/favicon.svg'));
  copyFileEnsureDir(path.join(ROOT, 'src/assets/og-default.svg'), path.join(DIST, 'assets/og-default.svg'));

  // Build all HTML pages
  const pages = [
    buildHomePage({ states, presets, config, helpers }),
    ...states.map((state) => buildStatePage({ state, states, presets, config, helpers })),
    buildPaintPage({ config, helpers }),
    buildFlooringPage({ config, helpers }),
    buildConcretePage({ config, helpers }),
    buildAcBtuPage({ config, helpers }),
    buildSolarPage({ states, config, helpers }),
    ...buildLegalAndUtilityPages({ config, helpers }),
  ];

  for (const page of pages) {
    const outFile = routeToOutputFile(page);
    writeFileEnsureDir(outFile, page.html);
  }

  // Write technical root files
  writeFileEnsureDir(path.join(DIST, 'sitemap.xml'), buildSitemapXml(pages, helpers));
  writeFileEnsureDir(path.join(DIST, 'robots.txt'), buildRobotsTxt(helpers));
  writeFileEnsureDir(path.join(DIST, 'ads.txt'), buildAdsTxt(config.monetization.adsensePublisherId));
  writeFileEnsureDir(path.join(DIST, '.nojekyll'), '');

  const sitemapCount = pages.filter((p) => !p.excludeFromSitemap).length;
  console.log(
    `[HomeMathPro] Built ${pages.length} HTML pages (${sitemapCount} indexed in sitemap.xml) -> ${DIST}`
  );
  console.log(
    `[HomeMathPro] Origin: ${helpers.origin} | BasePath: "${helpers.basePath || '/'}" | AdSense: ${config.monetization.adsensePublisherId || 'inactive'}`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  buildSite();
}
