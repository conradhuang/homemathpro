import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './build.mjs';
import { makeUrlHelpers } from './templates.mjs';
import {
  calculateEvVsGas,
  renderEvCrossoverSvg,
  calculatePaint,
  calculateFlooring,
  calculateConcrete,
  calculateAcBtu,
  calculateSolarPayback,
  renderSolarCashflowSvg,
} from '../src/data/calculators.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

let passedChecks = 0;
function check(label, fn) {
  try {
    fn();
    passedChecks += 1;
  } catch (err) {
    console.error(`FAIL: ${label}`);
    throw err;
  }
}

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

console.log('[HomeMathPro Verify] Starting data, math, and dist/ HTML audit...');

// 1. Verify 51 States Data Integrity
const states = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/data/us-states-energy.json'), 'utf8')
);
const presets = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/data/ev-presets.json'), 'utf8')
);

check('51 US states + DC dataset integrity', () => {
  assert.equal(states.length, 51, 'Expected 50 US states + DC (51 entries)');
  const expectedAbbrs = new Set([
    'AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA',
    'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM',
    'NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA',
    'WV','WI','WY',
  ]);
  const slugs = new Set();
  const seenAbbrs = new Set();
  const allSlugs = new Set(states.map((s) => s.slug));

  for (const s of states) {
    assert.ok(expectedAbbrs.has(s.abbr), `Unexpected abbr: ${s.abbr}`);
    assert.ok(!seenAbbrs.has(s.abbr), `Duplicate abbr: ${s.abbr}`);
    seenAbbrs.add(s.abbr);
    assert.ok(/^[a-z-]+$/.test(s.slug), `Invalid slug: ${s.slug}`);
    assert.ok(!slugs.has(s.slug), `Duplicate slug: ${s.slug}`);
    slugs.add(s.slug);
    assert.ok(s.elecCentsKwh >= 8 && s.elecCentsKwh <= 55, `Out-of-range elec rate for ${s.name}`);
    assert.ok(s.gasDollarGal >= 2.0 && s.gasDollarGal <= 6.5, `Out-of-range gas rate for ${s.name}`);
    assert.ok(s.peakSunHours >= 2.5 && s.peakSunHours <= 7.5, `Out-of-range sun hours for ${s.name}`);
    assert.ok(s.gridCo2LbsPerKwh > 0 && s.gridCo2LbsPerKwh < 2.5, `Out-of-range CO2 factor for ${s.name}`);
    assert.ok(['Northeast', 'Midwest', 'South', 'West'].includes(s.region), `Invalid region for ${s.name}`);
    assert.ok(['hot', 'mixed', 'cold'].includes(s.climateZone), `Invalid climateZone for ${s.name}`);
    assert.ok(typeof s.evTip === 'string' && s.evTip.length > 20, `Missing evTip for ${s.name}`);
    assert.ok(Array.isArray(s.neighbors) && s.neighbors.length >= 2, `Missing neighbors for ${s.name}`);
    for (const n of s.neighbors) {
      assert.ok(allSlugs.has(n), `Broken neighbor slug "${n}" in ${s.name}`);
      assert.notEqual(n, s.slug, `Self-neighbor in ${s.name}`);
    }
  }
  assert.equal(seenAbbrs.size, 51);
});

check('EV presets dataset integrity', () => {
  assert.equal(presets.length, 5);
  assert.ok(presets.some((p) => p.id === 'custom'));
  for (const p of presets) {
    assert.ok(p.evMiPerKwh > 1.5 && p.gasMpg > 10);
  }
});

// 2. Unit-test All 6 Calculator Engines
check('EV vs. Gas calculation math & TCO conservation', () => {
  const res = calculateEvVsGas({
    annualMiles: 12000,
    evMiPerKwh: 4.0,
    gasMpg: 30,
    elecCentsKwh: 15,
    publicCentsKwh: 45,
    homeChargingPct: 100,
    gasDollarGal: 3.5,
    priceDelta: 5000,
    chargerInstallCost: 1000,
    annualMaintSavings: 500,
    gridCo2LbsPerKwh: 0.8,
  });
  assert.equal(res.annualKwh, 3000);
  assert.equal(res.annualGallons, 400);
  assert.ok(Math.abs(res.annualEvFuelCost - 450) < 1e-6);
  assert.ok(Math.abs(res.annualGasFuelCost - 1400) < 1e-6);
  assert.ok(Math.abs(res.annualFuelSavings - 950) < 1e-6);
  assert.ok(Math.abs(res.annualOperatingSavings - 1450) < 1e-6);
  assert.ok(Math.abs(res.breakEvenYears - 6000 / 1450) < 1e-6);
  assert.equal(res.yearly.length, 11);
  for (const row of res.yearly) {
    const expectedNet = row.year * res.annualOperatingSavings - res.upfrontDelta;
    assert.ok(Math.abs(row.netSavings - expectedNet) < 1e-6, `Year ${row.year} TCO mismatch`);
    assert.ok(Math.abs(row.gasCum - row.evCum - row.netSavings) < 1e-6);
  }
  const svg = renderEvCrossoverSvg(res);
  assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'));

  // Negative upfront delta => Day 1 break-even
  const immediate = calculateEvVsGas({ priceDelta: -3000, chargerInstallCost: 1000 });
  assert.equal(immediate.breakEvenYears, 0);
});

check('Paint calculator math', () => {
  const res = calculatePaint({
    lengthFt: 14,
    widthFt: 12,
    wallHeightFt: 9,
    coats: 2,
    doors: 2,
    windows: 2,
    includeCeiling: false,
    includePrimer: true,
    coverageSqFtPerGal: 350,
    pricePerGal: 40,
    primerPricePerGal: 28,
  });
  // Perimeter 52 * 9 = 468; deductions = 42 + 30 = 72; net = 396; 2 coats = 792; 792/350 = 2.26 => 3 gal
  assert.equal(res.grossWallSqFt, 468);
  assert.equal(res.deductionsSqFt, 72);
  assert.equal(res.netWallSqFt, 396);
  assert.equal(res.totalPaintSqFt, 792);
  assert.equal(res.paintGallons, 3);
  assert.equal(res.primerGallons, 2); // ceil(396/300) = 2
  assert.equal(res.totalCost, res.paintCost + res.primerCost + res.suppliesCost);
});

check('Flooring & tile calculator math', () => {
  const res = calculateFlooring({
    rooms: [
      { name: 'A', lengthFt: 10, widthFt: 10 },
      { name: 'B', lengthFt: 20, widthFt: 10 },
    ],
    sqFtPerBox: 20,
    wastePct: 15,
    pricePerSqFt: 4.0,
    includeUnderlayment: true,
    underlaymentPricePerSqFt: 0.5,
    transitionCount: 2,
    transitionPrice: 25,
  });
  assert.equal(res.netSqFt, 300);
  assert.equal(res.wasteSqFt, 45);
  assert.equal(res.totalSqFt, 345);
  assert.equal(res.boxesNeeded, 18); // ceil(345/20) = 18
  assert.equal(res.purchasedSqFt, 360);
  assert.equal(res.materialCost, 1440);
  assert.equal(res.transitionCost, 50);
  assert.equal(res.totalCost, res.materialCost + res.underlaymentCost + res.transitionCost);
});

check('Concrete calculator math (exact 1 cubic yard bag yields)', () => {
  // 9 ft * 9 ft * 4 in = 27 cu ft = 1.00 cubic yard (without overage)
  const yd1 = calculateConcrete({
    mode: 'slab',
    lengthFt: 9,
    widthFt: 9,
    thicknessIn: 4,
    quantity: 1,
    includeOverage: false,
  });
  assert.ok(Math.abs(yd1.totalCuFt - 27) < 1e-6);
  assert.ok(Math.abs(yd1.cubicYards - 1) < 1e-6);
  assert.equal(yd1.bags40, 90);
  assert.equal(yd1.bags60, 60);
  assert.equal(yd1.bags80, 45);
  assert.equal(yd1.totalWeightLbs80, 3600);

  // Round column mode
  const col = calculateConcrete({
    mode: 'column',
    diameterIn: 12,
    depthFt: 4,
    quantity: 2,
    includeOverage: true,
  });
  const expectedBase = Math.PI * 0.5 * 0.5 * 4 * 2;
  assert.ok(Math.abs(col.baseCuFt - expectedBase) < 1e-6);
  assert.ok(Math.abs(col.totalCuFt - expectedBase * 1.1) < 1e-6);
});

check('AC BTU calculator math', () => {
  const res = calculateAcBtu({
    sqFt: 500,
    ceilingHeightFt: 10,
    climateZone: 'hot',
    sunExposure: 'sunny',
    isKitchen: true,
    occupants: 4,
    elecCentsKwh: 20,
    hoursPerDay: 8,
    daysPerMonth: 30,
    seer2: 15,
  });
  // base=10000 * 1.2 (10ft) * 1.15 (hot) * 1.1 (sunny) = 15180 + 4000 (kitchen) + 1200 (2 extra) = 20380
  assert.equal(res.exactBtu, 20380);
  assert.equal(res.recommendedBtu, 24000);
  assert.equal(res.recommendedTonnage, 2.0);
  assert.ok(res.monthlyCost > 0 && res.seasonalCost === res.monthlyCost * 4);
});

check('Solar payback calculator math & SVG chart', () => {
  const base = calculateSolarPayback({
    monthlyBill: 200,
    elecCentsKwh: 25,
    peakSunHours: 5.5,
    shadeFactor: 1.0,
    costPerWatt: 3.0,
    utilityInflationPct: 3.5,
    includeBattery: false,
    incentivePct: 0,
  });
  const withBattery = calculateSolarPayback({
    monthlyBill: 200,
    elecCentsKwh: 25,
    peakSunHours: 5.5,
    shadeFactor: 1.0,
    costPerWatt: 3.0,
    utilityInflationPct: 3.5,
    includeBattery: true,
    batteryCost: 12500,
    incentivePct: 0,
  });
  assert.equal(base.cashflow.length, 26);
  assert.ok(base.recommendedKw >= 2.0);
  assert.ok(base.paybackYears > 0 && base.paybackYears < 15);
  assert.ok(withBattery.grossSystemCost === base.grossSystemCost + 12500);
  assert.ok(withBattery.paybackYears > base.paybackYears);
  const svg = renderSolarCashflowSvg(base);
  assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'));
});

// 3. Audit EVERY Generated File in dist/
const config = loadConfig();
const helpers = makeUrlHelpers(config);

check('dist/ root technical files exist and are valid', () => {
  assert.ok(fs.existsSync(path.join(DIST, '.nojekyll')), 'Missing .nojekyll');
  assert.ok(fs.existsSync(path.join(DIST, 'ads.txt')), 'Missing ads.txt');
  assert.ok(fs.existsSync(path.join(DIST, 'robots.txt')), 'Missing robots.txt');
  assert.ok(fs.existsSync(path.join(DIST, 'sitemap.xml')), 'Missing sitemap.xml');

  const robots = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');
  assert.ok(robots.includes(`Sitemap: ${helpers.absUrl('/sitemap.xml')}`), 'robots.txt missing Sitemap URL');
  assert.ok(robots.includes(`Disallow: ${helpers.url('/tracking-status/')}`), 'robots.txt missing tracking-status disallow');

  const adsTxt = fs.readFileSync(path.join(DIST, 'ads.txt'), 'utf8');
  if (config.monetization.adsensePublisherId) {
    assert.ok(adsTxt.includes('google.com, pub-'), 'ads.txt missing valid Google AdSense entry');
  } else {
    assert.ok(adsTxt.includes('ADSENSE_PUBLISHER_ID'), 'ads.txt template comment missing');
  }
});

const htmlFiles = walkHtml(DIST);

check('Exact generated HTML page count (64 pages: Home + 51 states + 5 calcs + 5 legal + tracking + 404)', () => {
  assert.equal(htmlFiles.length, 64, `Expected 64 HTML files, found ${htmlFiles.length}`);
});

check('Every HTML file has unique <title>, valid <meta description>, single <h1>, valid JSON-LD, and zero broken internal links', () => {
  const seenTitles = new Map();
  const seenDescriptions = new Map();

  for (const file of htmlFiles) {
    const rel = path.relative(DIST, file);
    const html = fs.readFileSync(file, 'utf8');

    // <title>
    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    assert.ok(titleMatch, `Missing <title> in ${rel}`);
    const title = titleMatch[1].trim();
    assert.ok(title.length >= 15, `Too-short <title> in ${rel}: ${title}`);
    assert.ok(!seenTitles.has(title), `Duplicate <title> "${title}" in ${rel} and ${seenTitles.get(title)}`);
    seenTitles.set(title, rel);

    // <meta name="description">
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"\s*\/>/);
    assert.ok(descMatch, `Missing meta description in ${rel}`);
    const desc = descMatch[1].trim();
    assert.ok(desc.length >= 45 && desc.length <= 240, `Bad meta description length (${desc.length}) in ${rel}`);
    assert.ok(!seenDescriptions.has(desc), `Duplicate meta description in ${rel} and ${seenDescriptions.get(desc)}`);
    seenDescriptions.set(desc, rel);

    // Single <h1>
    const h1Matches = html.match(/<h1[\s>]/g) || [];
    assert.equal(h1Matches.length, 1, `Expected exactly 1 <h1> in ${rel}, found ${h1Matches.length}`);

    // Canonical URL respects origin + basePath
    const canonMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"\s*\/>/);
    assert.ok(canonMatch, `Missing canonical in ${rel}`);
    const expectedPrefix = `${helpers.origin}${helpers.basePath}/`;
    assert.ok(
      canonMatch[1].startsWith(expectedPrefix),
      `Canonical "${canonMatch[1]}" does not start with "${expectedPrefix}" in ${rel}`
    );

    // Valid JSON-LD blocks
    const ldRegex = /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/g;
    const ldTypes = [];
    let ldMatch;
    while ((ldMatch = ldRegex.exec(html)) !== null) {
      const parsed = JSON.parse(ldMatch[1]);
      assert.equal(parsed['@context'], 'https://schema.org', `Missing @context in JSON-LD of ${rel}`);
      ldTypes.push(parsed['@type']);
    }

    if (rel.startsWith('ev-vs-gas/') || rel.startsWith('calculators/')) {
      assert.ok(ldTypes.includes('FAQPage'), `Missing FAQPage JSON-LD in ${rel}`);
      assert.ok(ldTypes.includes('SoftwareApplication'), `Missing SoftwareApplication JSON-LD in ${rel}`);
      assert.ok(ldTypes.includes('BreadcrumbList'), `Missing BreadcrumbList JSON-LD in ${rel}`);
    }

    if (rel === path.join('tracking-status', 'index.html')) {
      assert.ok(html.includes('content="noindex, nofollow"'), 'tracking-status must have noindex, nofollow');
    }

    // Check all internal href / src links resolve inside dist/
    const attrRegex = /\b(?:href|src)="([^"]+)"/g;
    let attrMatch;
    while ((attrMatch = attrRegex.exec(html)) !== null) {
      const rawUrl = attrMatch[1];
      if (
        rawUrl.startsWith('http://') ||
        rawUrl.startsWith('https://') ||
        rawUrl.startsWith('mailto:') ||
        rawUrl.startsWith('#') ||
        rawUrl.startsWith('data:')
      ) {
        continue;
      }

      const cleanUrl = rawUrl.split('#')[0].split('?')[0];
      if (!cleanUrl) continue;

      let distRel = cleanUrl;
      if (helpers.basePath) {
        assert.ok(
          cleanUrl.startsWith(`${helpers.basePath}/`) || cleanUrl === helpers.basePath,
          `Internal link "${rawUrl}" in ${rel} missing basePath "${helpers.basePath}"`
        );
        distRel = cleanUrl.slice(helpers.basePath.length) || '/';
      }

      const candidate = path.join(DIST, distRel.replace(/^\/+/, ''));
      const existsDirect = fs.existsSync(candidate) && fs.statSync(candidate).isFile();
      const existsIndex = fs.existsSync(path.join(candidate, 'index.html'));
      assert.ok(
        existsDirect || existsIndex,
        `Broken internal link "${rawUrl}" in ${rel} (checked ${candidate})`
      );
    }
  }
});

check('sitemap.xml contains all 62 public URLs and excludes tracking-status & 404', () => {
  const xml = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
  const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
  assert.equal(locs.length, 62, `Expected 62 sitemap URLs, got ${locs.length}`);
  assert.ok(!locs.some((u) => u.includes('tracking-status')), 'tracking-status leaked into sitemap.xml');
  assert.ok(!locs.some((u) => u.includes('404.html')), '404.html leaked into sitemap.xml');
  const prefix = `${helpers.origin}${helpers.basePath}/`;
  for (const loc of locs) {
    assert.ok(loc.startsWith(prefix), `Sitemap URL "${loc}" does not respect basePath prefix "${prefix}"`);
  }
  for (const s of states) {
    assert.ok(
      locs.includes(helpers.absUrl(`/ev-vs-gas/${s.slug}/`)),
      `Missing state page in sitemap.xml: ${s.slug}`
    );
  }
});

console.log(`[HomeMathPro Verify] ALL ${passedChecks} CHECKS PASSED (64 HTML pages, 51 states, 6 math engines, 0 broken links).`);
