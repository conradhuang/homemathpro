# HomeMathPro

A zero-dependency, publication-grade US Homeowner Energy, EV, Solar & DIY Material Calculator Suite designed for fast static hosting on GitHub Pages (`https://conradhuang.github.io/homemathpro/`) or any custom domain.

## Included Tools & Programmatic SEO Pages

- **Home (`/`)** — US 50-State + DC EV vs. Gas True Cost & Payback Calculator with 2026 residential electricity (`¢/kWh`) and regular gasoline (`$/gal`) rates, 5 vehicle presets, pure SVG 10-year cumulative crossover chart, shareable URL state, and printable summaries.
- **51 Programmatic US State Pages (`/ev-vs-gas/<state-slug>/`)** — Dedicated local EV calculators for all 50 US states + District of Columbia, pre-selected to each state with worked 12,000-mile comparison tables, neighboring state links, and state-tailored JSON-LD (`FAQPage`, `SoftwareApplication`, `BreadcrumbList`).
- **5 High-Intent DIY & Energy Calculators (`/calculators/<slug>/`)**:
  1. `paint-calculator` — Wall/ceiling area, door/window deductions, primer, exact gallons, and printable Home Depot / Lowe’s supply checklist.
  2. `flooring-tile-calculator` — Multi-room L×W takeoff, 10%/15%/20% waste factor, carton rounding, underlayment & transitions.
  3. `concrete-calculator` — Slab, footing, column/Sonotube, and fence post hole modes with exact 40 lb / 60 lb / 80 lb bag counts and ready-mix threshold.
  4. `ac-btu-calculator` — Room sizing with ceiling height, US climate zone, sun exposure, kitchen/occupant loads, tonnage, and monthly SEER2 cooling cost.
  5. `solar-payback-calculator` — Auto-fills state electricity rates and NREL peak sun hours with battery toggle, 25-year net savings, and pure SVG cashflow payback bar chart.
- **Trust, Legal & Diagnostics** — `/about/`, `/privacy-policy/`, `/terms/`, `/affiliate-disclosure/`, `/contact/`, `404.html`, `/tracking-status/` (`noindex, nofollow`), `sitemap.xml`, `robots.txt`, `ads.txt`, and `.nojekyll`.

## Local Build, Verification & Preview

Requires Node.js 20+ with **zero external npm packages**:

```bash
# Build static site into dist/
node scripts/build.mjs

# Run all data, math, SEO, JSON-LD, and internal link audits
node scripts/verify.mjs

# Optional: preview locally at http://localhost:4173/homemathpro/
node scripts/dev.mjs
```

### Building for a Custom Root Domain

Override `SITE_ORIGIN` and set `SITE_BASE_PATH=""` (empty string) to generate root-relative links:

```bash
SITE_ORIGIN="https://homemathpro.com" SITE_BASE_PATH="" node scripts/build.mjs
SITE_ORIGIN="https://homemathpro.com" SITE_BASE_PATH="" node scripts/verify.mjs
```

## GitHub Pages Deployment

1. Push the repository to GitHub (`main` branch).
2. In GitHub **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` automatically runs `node scripts/build.mjs`, enforces `node scripts/verify.mjs`, and deploys `dist/`.

## Activating Analytics, AdSense & Affiliate Monetization

Set any combination of these **GitHub Actions Repository Variables** (**Settings → Secrets and variables → Actions → Variables**) or edit `site.config.json`:

| Variable | Purpose |
| --- | --- |
| `SITE_ORIGIN` | Canonical origin (default: `https://conradhuang.github.io`) |
| `SITE_BASE_PATH` | Base path (default: `/homemathpro`; set to `/` or empty for custom root domain) |
| `GA4_MEASUREMENT_ID` | Google Analytics 4 ID (`G-XXXXXXXXXX`), loaded only after Consent Mode v2 opt-in |
| `CLARITY_PROJECT_ID` | Microsoft Clarity project ID |
| `GOATCOUNTER_SITE` | GoatCounter subdomain or endpoint |
| `GSC_VERIFICATION` | Google Search Console HTML meta tag verification token |
| `ADSENSE_PUBLISHER_ID` | Google AdSense Publisher ID (`ca-pub-XXXXXXXXXXXXXXXX`); auto-activates `dist/ads.txt` and unhides CLS-safe ad slots |
| `AMAZON_AFFILIATE_TAG` | Amazon Associates tracking tag (appended cleanly to EV charger & DIY tool links) |
| `AFFILIATE_SOLAR_URL` | Custom affiliate URL for solar quote comparison CTA |
| `AFFILIATE_INSURANCE_URL` | Custom affiliate URL for EV auto insurance comparison CTA |
| `AFFILIATE_HOMEDEPOT_URL` | Custom affiliate URL for Home Depot DIY supply CTAs |
| `PRO_CHECKOUT_URL` | Optional checkout URL for future downloadable homeowner workbooks |
| `CONTACT_EMAIL` | Public contact email displayed on `/contact/` and `/privacy-policy/` |

After deploying, open `/tracking-status/` (noindex) to inspect live configuration status, Consent Mode v2 state, and test GA4 event dispatch (`tool_calculated`, `state_selected`, `preset_selected`, `shopping_list_printed`, `affiliate_click`).
