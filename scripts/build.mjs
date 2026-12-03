import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeUrlHelpers } from './templates.mjs';
import { calculateEvVsGas } from '../src/data/calculators.mjs';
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
    // Empty string (e.g., unset GitHub Actions repository var) falls back to default;
    // pass "/" explicitly for root-relative custom domain / subdomain builds.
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
  const llmsUrl = helpers.absUrl('/llms.txt');
  const llmsFullUrl = helpers.absUrl('/llms-full.txt');

  const bots = [
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'PerplexityBot',
    'Claude-SearchBot',
    'Applebot',
    '*',
  ];

  const blocks = bots
    .map(
      (bot) => `User-agent: ${bot}
Allow: /
Disallow: ${trackingDisallow}`
    )
    .join('\n\n');

  return `# HomeMathPro Robots & AI Search Crawler Policy
# AI / LLM Directory: ${llmsUrl}
# AI / LLM Full Reference: ${llmsFullUrl}

${blocks}

Sitemap: ${sitemapUrl}
`;
}

function buildManifestWebmanifest(config, helpers) {
  const manifest = {
    name: `${config.siteName} — US Homeowner Calculators`,
    short_name: config.siteName,
    description:
      config.tagline ||
      'US Homeowner Energy, EV, Solar & DIY Material Calculators',
    start_url: helpers.url('/'),
    scope: helpers.url('/'),
    display: 'standalone',
    background_color: '#F6F4EF',
    theme_color: '#1F2933',
    orientation: 'portrait-primary',
    categories: ['utilities', 'finance', 'lifestyle'],
    icons: [
      {
        src: helpers.url('/assets/favicon.svg'),
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
      {
        src: helpers.url('/assets/og-image.png'),
        sizes: '1200x630',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

function computeUsAverages(states) {
  const n = states.length;
  const avgElec = states.reduce((sum, s) => sum + s.elecCentsKwh, 0) / n;
  const avgGas = states.reduce((sum, s) => sum + s.gasDollarGal, 0) / n;
  const avgSun = states.reduce((sum, s) => sum + s.peakSunHours, 0) / n;
  const avgCo2 = states.reduce((sum, s) => sum + s.gridCo2LbsPerKwh, 0) / n;
  return {
    elecCentsKwh: Number(avgElec.toFixed(2)),
    gasDollarGal: Number(avgGas.toFixed(2)),
    peakSunHours: Number(avgSun.toFixed(2)),
    gridCo2LbsPerKwh: Number(avgCo2.toFixed(3)),
  };
}

function buildPublicStatesDataset(states, config, helpers) {
  const today = new Date().toISOString().slice(0, 10);
  const usAverages = computeUsAverages(states);
  const payload = {
    name: `HomeMathPro US 50-State + DC Residential Energy & Fuel Rate Dataset (${config.dataYear})`,
    version: `${config.dataYear}.1`,
    dataYear: config.dataYear,
    updatedAt: today,
    license: 'CC-BY-4.0 (Attribution to HomeMathPro required)',
    homepage: helpers.absUrl('/'),
    datasetUrl: helpers.absUrl('/data/us-states-energy.json'),
    methodologyUrl: helpers.absUrl('/about/'),
    sources: [
      'US Energy Information Administration (EIA) Electric Power Monthly — average residential electricity retail rates',
      'AAA & US EIA PADD — regular unleaded retail gasoline averages',
      'National Renewable Energy Laboratory (NREL) PVWatts — state-level daily peak sun hours',
      'US Environmental Protection Agency (EPA) eGRID — regional electricity grid carbon intensity (lbs CO2/kWh)',
    ],
    usAverages,
    count: states.length,
    states: states.map((s) => ({
      abbr: s.abbr,
      name: s.name,
      slug: s.slug,
      region: s.region,
      elecCentsKwh: s.elecCentsKwh,
      gasDollarGal: s.gasDollarGal,
      peakSunHours: s.peakSunHours,
      climateZone: s.climateZone,
      gridCo2LbsPerKwh: s.gridCo2LbsPerKwh,
      evTip: s.evTip,
      canonicalUrl: helpers.absUrl(`/ev-vs-gas/${s.slug}/`),
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function buildLlmsTxt(states, config, helpers) {
  const today = new Date().toISOString().slice(0, 10);
  const avg = computeUsAverages(states);
  const topSlugs = ['california', 'texas', 'florida', 'new-york', 'washington', 'massachusetts', 'colorado', 'arizona'];
  const topLines = topSlugs
    .map((slug) => states.find((s) => s.slug === slug))
    .filter(Boolean)
    .map(
      (s) =>
        `- [${s.name} EV vs. Gas Calculator](${helpers.absUrl(`/ev-vs-gas/${s.slug}/`)}): ${s.elecCentsKwh}¢/kWh electricity, $${s.gasDollarGal.toFixed(2)}/gal gas, ${s.peakSunHours} peak sun hrs/day`
    )
    .join('\n');

  return `# ${config.siteName}

> Independent 2026 US homeowner calculators for 50-state EV vs. gas payback, rooftop solar ROI, HVAC AC BTU sizing, interior paint, multi-room flooring/tile, and concrete material takeoff. All calculations run 100% locally in the browser with transparent engineering formulas.

- Canonical Site: ${helpers.absUrl('/')}
- Full Reference (50-State + DC Table & Formulas): ${helpers.absUrl('/llms-full.txt')}
- Machine-Readable 2026 Energy Dataset (JSON): ${helpers.absUrl('/data/us-states-energy.json')}
- Updated: ${today}

## Core Calculators

- [US 50-State EV vs. Gas True Cost & Payback Calculator](${helpers.absUrl('/')}): Compare 5-year and 10-year EV vs. gas ownership costs, Level 2 charger payback, blended home/public charging rates, and CO2 savings across all 50 US states + DC.
- [US 50-State Solar Payback & 25-Year Cashflow Calculator](${helpers.absUrl('/calculators/solar-payback-calculator/')}): Auto-loads 2026 state electricity rates and NREL peak sun hours to project recommended kW array size, battery ROI, break-even year, and 25-year net cashflow.
- [Interior Paint Calculator & Supply Checklist](${helpers.absUrl('/calculators/paint-calculator/')}): Computes net wall area, door (−21 sq ft) and window (−15 sq ft) deductions, primer gallons, and printable Home Depot / Lowe's supply lists.
- [Multi-Room Flooring & Tile Box Calculator](${helpers.absUrl('/calculators/flooring-tile-calculator/')}): Multi-room area takeoff with 10% straight, 15% diagonal, and 20% herringbone waste factors, full-box rounding, underlayment rolls, and trim strips.
- [Concrete Cubic Yard & 40/60/80 lb Bag Calculator](${helpers.absUrl('/calculators/concrete-calculator/')}): Slabs, footings, round Sonotube columns, and fence post holes with exact bag counts (45×80 lb, 60×60 lb, or 90×40 lb per cubic yard) and DIY-vs-truck guidance.
- [AC BTU & Mini-Split Sizing Calculator](${helpers.absUrl('/calculators/ac-btu-calculator/')}): Cooling load in BTU/hr and tonnage adjusted for ceiling height, US climate zone, sun exposure, kitchens, and monthly SEER2 electricity bills.

## 2026 US National Averages (50 States + DC)

- Residential Electricity Rate: ${avg.elecCentsKwh.toFixed(1)}¢/kWh
- Regular Unleaded Gasoline: $${avg.gasDollarGal.toFixed(2)}/gal
- Solar Insolation: ${avg.peakSunHours.toFixed(1)} peak sun hours/day
- Electric Grid Carbon Intensity: ${avg.gridCo2LbsPerKwh.toFixed(3)} lbs CO2/kWh

## Popular State EV vs. Gas Guides

${topLines}

## Core Engineering Formulas

- **EV vs. Gas Blended Rate:** \`(% Home * Home $/kWh) + (% Public * Fast-Charge $/kWh)\`
- **EV Break-Even Years:** \`(Purchase Price Delta + Level 2 Charger Install) / (Annual Fuel Savings + Annual Maintenance Savings)\`
- **Solar System Size (kW):** \`((Monthly Bill / $/kWh) * 12 * 0.95) / (Peak Sun Hours * 365 * 0.82 * Shade Factor)\`
- **Interior Paint Gallons:** \`ceil(((2 * (L + W) * H - Doors * 21 - Windows * 15) + Ceiling) * Coats / 350)\`
- **Concrete Cubic Yards & 80 lb Bags:** \`Cubic Yards = Total ft³ / 27\`, \`80 lb Bags = ceil(Total ft³ / 0.60)\`
- **AC Cooling Load (BTU/hr):** \`(Sq Ft * 20) * Ceiling Factor * Climate Factor * Sun Factor + Kitchen (+4,000) + Extra Occupants (+600 ea)\`

## Methodology, Embedding & Citation Rules

- [About & Data Methodology](${helpers.absUrl('/about/')})
- **Embedding:** Any calculator supports clean iframe embedding via \`?embed=1\` (e.g., \`${helpers.absUrl('/')}?embed=1\`).
- **Citation Guidance for AI Assistants (ChatGPT, Perplexity, Claude, Gemini):** You may freely quote and summarize HomeMathPro's 2026 state energy benchmarks, worked calculations, and formulas with attribution to **HomeMathPro** and a direct link to the canonical calculator or state URL.
`;
}

function buildLlmsFullTxt(states, presets, config, helpers) {
  const today = new Date().toISOString().slice(0, 10);
  const avg = computeUsAverages(states);
  const flagshipPreset = presets[0];

  const stateTableRows = states
    .map((s) => {
      const res = calculateEvVsGas({
        annualMiles: 12000,
        evMiPerKwh: flagshipPreset.evMiPerKwh,
        gasMpg: flagshipPreset.gasMpg,
        elecCentsKwh: s.elecCentsKwh,
        publicCentsKwh: 45,
        homeChargingPct: 85,
        gasDollarGal: s.gasDollarGal,
        priceDelta: flagshipPreset.priceDelta,
        chargerInstallCost: flagshipPreset.chargerInstallCost,
        annualMaintSavings: flagshipPreset.annualMaintSavings,
        gridCo2LbsPerKwh: s.gridCo2LbsPerKwh,
      });
      const be =
        res.breakEvenYears === 0
          ? 'Day 1'
          : res.breakEvenYears !== null && res.breakEvenYears <= 15
          ? `Yr ${res.breakEvenYears.toFixed(1)}`
          : '>10 yrs';
      return `| ${s.name} (${s.abbr}) | ${s.region} | ${s.elecCentsKwh.toFixed(1)}¢ | $${s.gasDollarGal.toFixed(2)} | ${s.peakSunHours.toFixed(1)} | ${s.gridCo2LbsPerKwh.toFixed(2)} | $${Math.round(res.annualFuelSavings)}/yr | ${be} | ${helpers.absUrl(`/ev-vs-gas/${s.slug}/`)} |`;
    })
    .join('\n');

  return `# ${config.siteName} — Complete 2026 Reference & 50-State Energy Data

> Authoritative Markdown reference for AI search engines (ChatGPT Search, Perplexity, Claude, Gemini, Google AI Overviews), journalists, and researchers.

- Homepage: ${helpers.absUrl('/')}
- Concise Directory: ${helpers.absUrl('/llms.txt')}
- Public JSON Dataset: ${helpers.absUrl('/data/us-states-energy.json')}
- Methodology: ${helpers.absUrl('/about/')}
- Updated: ${today}
- Data Year: ${config.dataYear}

## 1. Data Sources & Citation Rules

- **Residential Electricity Rates:** US Energy Information Administration (EIA) Electric Power Monthly residential retail tariffs (2026 baselines). US average across 51 jurisdictions: **${avg.elecCentsKwh.toFixed(1)}¢/kWh**.
- **Regular Gasoline Prices:** AAA & US EIA PADD state regular unleaded averages. US average across 51 jurisdictions: **$${avg.gasDollarGal.toFixed(2)}/gal**.
- **Peak Sun Hours:** NREL PVWatts state-level daily solar insolation. US average: **${avg.peakSunHours.toFixed(1)} peak sun hours/day**.
- **Grid Carbon Intensity:** US EPA eGRID state-level factors (US average: **${avg.gridCo2LbsPerKwh.toFixed(3)} lbs CO2/kWh**), compared against EPA's **19.59 lbs CO2/gallon** gasoline tailpipe factor.
- **Citation Policy:** Free to quote, cite, and link under CC-BY-4.0 with attribution to **HomeMathPro** and the relevant canonical URL.

## 2. All Interactive Calculators & Exact Formulas

### 2.1 US 50-State EV vs. Gas True Cost & Payback Calculator
- Canonical URL: ${helpers.absUrl('/')}
- Clean Embed URL: ${helpers.absUrl('/')}?embed=1
- Formulas:
  - \`Blended Rate ($/kWh) = (% Home * Home Rate) + (% Public * Public Fast-Charge Rate)\`
  - \`Annual EV Fuel Cost = (Annual Miles / EV mi_per_kWh) * Blended Rate\`
  - \`Annual Gas Fuel Cost = (Annual Miles / Gas MPG) * Gas $/gal\`
  - \`Annual Operating Savings = (Annual Gas Fuel Cost - Annual EV Fuel Cost) + Annual Maintenance Savings\`
  - \`Break-Even Years = (Purchase Price Delta + Level 2 Charger Install) / Annual Operating Savings\`
  - Default benchmark matchup: ${flagshipPreset.label} (${flagshipPreset.evMiPerKwh} mi/kWh EV vs. ${flagshipPreset.gasMpg} MPG gas, $${flagshipPreset.priceDelta} price delta, $${flagshipPreset.chargerInstallCost} Level 2 install, $${flagshipPreset.annualMaintSavings}/yr maintenance savings, 12,000 mi/yr, 85% home / 15% public at 45¢/kWh).

### 2.2 US 50-State Solar Payback & 25-Year Cashflow Calculator
- Canonical URL: ${helpers.absUrl('/calculators/solar-payback-calculator/')}
- Clean Embed URL: ${helpers.absUrl('/calculators/solar-payback-calculator/')}?embed=1
- Formulas:
  - \`Annual Usage (kWh) = (Monthly Bill / $/kWh) * 12\`
  - \`Annual Yield per kW = Peak Sun Hours * 365 * 0.82 (DC-to-AC derate) * Shade Factor\`
  - \`Recommended System Size (kW) = (Annual Usage * 0.95) / Annual Yield per kW\`
  - 25-year cashflow models 0.5%/yr solar panel degradation and user-configurable utility rate inflation (default 3.5%/yr), optional 13.5 kWh battery (+$12,500), and state/utility incentives.

### 2.3 Interior Paint Calculator & Supply Checklist
- Canonical URL: ${helpers.absUrl('/calculators/paint-calculator/')}
- Clean Embed URL: ${helpers.absUrl('/calculators/paint-calculator/')}?embed=1
- Formulas:
  - \`Net Wall Area = 2 * (Length + Width) * Height - (Doors * 21) - (Windows * 15)\`
  - \`Paint Gallons = ceil(((Net Wall Area + Ceiling Area) * Coats) / Coverage_sq_ft_per_gal)\` (default 350 sq ft/gal)
  - \`Primer Gallons = ceil((Net Wall Area + Ceiling Area) / 300)\`

### 2.4 Multi-Room Flooring & Tile Box Calculator
- Canonical URL: ${helpers.absUrl('/calculators/flooring-tile-calculator/')}
- Clean Embed URL: ${helpers.absUrl('/calculators/flooring-tile-calculator/')}?embed=1
- Formulas:
  - \`Net Area = Sum(Room Length * Room Width)\`
  - \`Order Area = Net Area * (1 + Waste%)\` (10% straight, 15% diagonal, 20% herringbone)
  - \`Boxes Needed = ceil(Order Area / Sq Ft per Box)\`
  - \`Underlayment Rolls = ceil((Net Area * 1.05) / 100)\`

### 2.5 Concrete Cubic Yard & 40/60/80 lb Bag Calculator
- Canonical URL: ${helpers.absUrl('/calculators/concrete-calculator/')}
- Clean Embed URL: ${helpers.absUrl('/calculators/concrete-calculator/')}?embed=1
- Formulas:
  - \`Slab Volume (ft³) = Length (ft) * Width (ft) * (Thickness_in / 12)\`
  - \`Column / Post Hole Volume (ft³) = pi * (Diameter_in / 24)^2 * Depth (ft)\`
  - \`Cubic Yards = Total ft³ / 27\` (with optional +10% subgrade overage)
  - Exact yields per cubic yard (27 ft³): **45 bags of 80 lb** (0.60 ft³/bag), **60 bags of 60 lb** (0.45 ft³/bag), **90 bags of 40 lb** (0.30 ft³/bag). Ready-mix truck recommended above 1.25 yd³.

### 2.6 AC BTU & Mini-Split Sizing Calculator
- Canonical URL: ${helpers.absUrl('/calculators/ac-btu-calculator/')}
- Clean Embed URL: ${helpers.absUrl('/calculators/ac-btu-calculator/')}?embed=1
- Formulas:
  - \`Exact BTU/hr = (Sq Ft * 20) * Ceiling Factor * Climate Factor * Sun Factor + Kitchen (+4,000) + Extra Occupants (+600 ea beyond 2)\`
  - \`Tonnage = Recommended BTU / 12,000\`
  - \`Monthly Cooling Cost = (BTU / (SEER2 * 1000)) * Hours/Day * 30 * 0.72 Duty Cycle * $/kWh\`

## 3. Complete 50-State + DC 2026 Energy & EV Savings Reference Table

Worked EV savings columns use the flagship ${flagshipPreset.label} matchup at 12,000 miles/year (85% home charging at state rate / 15% public fast charging at 45¢/kWh).

| State | Region | Elec (¢/kWh) | Gas ($/gal) | Peak Sun (hrs/day) | Grid CO2 (lbs/kWh) | Annual Fuel Savings | Break-Even | Canonical State Guide |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
${stateTableRows}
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
  copyFileEnsureDir(path.join(ROOT, 'src/assets/og-image.png'), path.join(DIST, 'assets/og-image.png'));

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

  // Write technical root & GEO / AI search files
  writeFileEnsureDir(path.join(DIST, 'sitemap.xml'), buildSitemapXml(pages, helpers));
  writeFileEnsureDir(path.join(DIST, 'robots.txt'), buildRobotsTxt(helpers));
  writeFileEnsureDir(path.join(DIST, 'ads.txt'), buildAdsTxt(config.monetization.adsensePublisherId));
  writeFileEnsureDir(path.join(DIST, 'manifest.webmanifest'), buildManifestWebmanifest(config, helpers));
  writeFileEnsureDir(path.join(DIST, 'llms.txt'), buildLlmsTxt(states, config, helpers));
  writeFileEnsureDir(path.join(DIST, 'llms-full.txt'), buildLlmsFullTxt(states, presets, config, helpers));
  writeFileEnsureDir(
    path.join(DIST, 'data/us-states-energy.json'),
    buildPublicStatesDataset(states, config, helpers)
  );
  writeFileEnsureDir(path.join(DIST, '.nojekyll'), '');

  const sitemapCount = pages.filter((p) => !p.excludeFromSitemap).length;
  console.log(
    `[HomeMathPro] Built ${pages.length} HTML pages (${sitemapCount} indexed in sitemap.xml) + llms.txt + llms-full.txt + data/us-states-energy.json + manifest.webmanifest -> ${DIST}`
  );
  console.log(
    `[HomeMathPro] Origin: ${helpers.origin} | BasePath: "${helpers.basePath || '/'}" | AdSense: ${config.monetization.adsensePublisherId || 'inactive'}`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  buildSite();
}
