import { calculateEvVsGas, fmtCurrency, fmtNumber } from '../src/data/calculators.mjs';
import {
  escapeHtml,
  renderAdSlot,
  renderAffiliateSection,
  renderBreadcrumbs,
  renderEvWorkspace,
  renderFaqSection,
  renderQuickFacts,
  renderShareEmbedCard,
  buildBreadcrumbSchema,
  buildDatasetSchema,
  buildFaqSchema,
  buildHowToSchema,
  buildOrganizationSchema,
  buildSoftwareAppSchema,
  renderLayout,
} from './templates.mjs';

function computeUsAverages(states) {
  const n = states.length;
  const avgElec = states.reduce((s, x) => s + x.elecCentsKwh, 0) / n;
  const avgGas = states.reduce((s, x) => s + x.gasDollarGal, 0) / n;
  const avgSun = states.reduce((s, x) => s + x.peakSunHours, 0) / n;
  return { avgElec, avgGas, avgSun };
}

export function buildHomePage({ states, presets, config, helpers }) {
  const routePath = '/';
  const defaultState = states.find((s) => s.abbr === 'CA') || states[0];
  const usAvg = computeUsAverages(states);
  const usSample = calculateEvVsGas({
    annualMiles: 12000,
    evMiPerKwh: presets[0].evMiPerKwh,
    gasMpg: presets[0].gasMpg,
    elecCentsKwh: Number(usAvg.avgElec.toFixed(1)),
    publicCentsKwh: 45,
    homeChargingPct: 85,
    gasDollarGal: Number(usAvg.avgGas.toFixed(2)),
    priceDelta: presets[0].priceDelta,
    chargerInstallCost: presets[0].chargerInstallCost,
    annualMaintSavings: presets[0].annualMaintSavings,
    gridCo2LbsPerKwh: 0.855,
  });

  const regions = ['West', 'South', 'Midwest', 'Northeast'];
  const stateDirectoryHtml = regions
    .map((region) => {
      const regionStates = states.filter((s) => s.region === region);
      const links = regionStates
        .map(
          (s) =>
            `<a class="state-link" href="${helpers.url(`/ev-vs-gas/${s.slug}/`)}"><span>${escapeHtml(s.name)}</span><span class="mono">${s.elecCentsKwh}¢ · $${s.gasDollarGal.toFixed(2)}</span></a>`
        )
        .join('');
      return `<div class="state-region-block">
        <h3>${escapeHtml(region)} (${regionStates.length})</h3>
        <div class="state-links-grid">${links}</div>
      </div>`;
    })
    .join('');

  const faqs = [
    {
      q: 'How much cheaper is charging an EV at home compared to buying gasoline in 2026?',
      a: `Across all 50 US states and DC, residential electricity averages ${usAvg.avgElec.toFixed(1)}¢/kWh and regular gasoline averages $${usAvg.avgGas.toFixed(2)}/gal. For a compact SUV driven 12,000 miles per year, charging at home typically saves $600 to $1,500 per year in fuel alone, depending on your state utility rate and off-peak time-of-use plan.`,
    },
    {
      q: 'How long does it take for an EV to break even against a comparable gas vehicle?',
      a: 'Most mainstream EVs such as the Chevrolet Equinox EV or Tesla Model Y reach total-cost break-even in 2.5 to 5.5 years once lower maintenance costs (no oil changes, spark plugs, or timing belts, plus longer brake pad life) and home fuel savings offset the initial purchase price gap and Level 2 charger installation.',
    },
    {
      q: 'Why does the percentage of home charging matter so much?',
      a: 'Public DC fast chargers commonly bill 40¢ to 58¢ per kWh—two to three times higher than residential overnight rates. Drivers who complete 80%–95% of charging at home capture the full cost advantage of owning an EV.',
    },
    {
      q: 'What does it cost to install a Level 2 home EV charger in a garage?',
      a: 'A quality UL-listed 40A–48A Level 2 wall connector costs $400–$650, and a licensed electrician typically charges $600–$1,200 to run a dedicated 50A–60A 240V circuit near your main breaker panel (total $1,000–$1,850, excluding utility rebates).',
    },
    {
      q: 'Are HomeMathPro calculations private and free to use?',
      a: 'Yes. Every calculator on HomeMathPro executes 100% locally in your browser with zero account sign-up required. You can bookmark or share any custom EV comparison via the Copy Shareable Link button.',
    },
  ];

  const howTo = buildHowToSchema({
    name: 'How to Calculate EV vs. Gas True Ownership Cost & Break-Even Payback',
    description:
      'Step-by-step method to compare 5-year and 10-year electric vehicle vs. gasoline ownership costs using 2026 US state utility rates.',
    steps: [
      {
        name: 'Select your US state or district',
        text: 'Pick your state from the 50-state + DC dropdown to auto-load 2026 EIA residential electricity rates, AAA gasoline averages, and regional eGRID CO2 intensity.',
      },
      {
        name: 'Choose a vehicle matchup preset or enter custom specs',
        text: 'Select a comparable EV vs. gas vehicle pair (such as Tesla Model Y vs. Toyota RAV4) or enter custom mi/kWh efficiency, gas MPG, and purchase price difference.',
      },
      {
        name: 'Set annual miles and home charging percentage',
        text: 'Adjust annual driving distance and home vs. public DC fast charging share (default 85% home / 15% public) plus Level 2 charger installation cost.',
      },
      {
        name: 'Review break-even year, 10-year savings, and CO2 avoided',
        text: 'Inspect the 10-year cumulative crossover chart, cost per 100 miles, and copy a shareable result URL or printable summary.',
      },
    ],
  });

  const quickFacts = renderQuickFacts({
    heading: '2026 Quick Facts: US EV vs. Gas Ownership',
    badge: 'EIA · AAA · EPA 2026 Baselines',
    facts: [
      {
        label: 'US Average Energy Rates (51 Jurisdictions)',
        text: `${usAvg.avgElec.toFixed(1)}¢/kWh residential electricity vs. $${usAvg.avgGas.toFixed(2)}/gal regular gasoline.`,
      },
      {
        label: 'Fuel Cost per 100 Miles (US Avg)',
        text: `${fmtCurrency(usSample.costPer100MilesEv, 2)} for a 3.7 mi/kWh EV (85% home charging) vs. ${fmtCurrency(usSample.costPer100MilesGas, 2)} for a 30 MPG gas SUV.`,
      },
      {
        label: 'Typical Annual Savings (12,000 mi/yr)',
        text: `${fmtCurrency(usSample.annualFuelSavings)}/yr in fuel plus ~$480/yr in maintenance (${fmtCurrency(usSample.tenYearNetSavings)} 10-year net EV savings at US average rates).`,
      },
      {
        label: 'Open 2026 Dataset',
        text: `All 50 US states + DC energy tariffs, peak sun hours (${usAvg.avgSun.toFixed(1)} hrs/day US avg), and CO₂ factors are published free in JSON and Markdown formats.`,
      },
    ],
  });

  const title = 'US 50-State EV vs. Gas Cost & Payback Calculator (2026) | HomeMathPro';
  const description =
    'Compare true 5-year and 10-year EV vs. gas ownership costs using 2026 electricity and gasoline rates for all 50 US states + DC—plus free solar, paint, flooring, concrete, and AC BTU calculators.';

  const bodyHtml = `
    <header class="page-hero">
      <div class="eyebrow">2026 US Homeowner Energy &amp; Project Calculators</div>
      <h1>US 50-State EV vs. Gas True Cost &amp; Payback Calculator</h1>
      <p class="lead">Model real 2026 state electricity rates, gasoline prices, Level 2 charger installation, maintenance savings, and 10-year total cost of ownership across all 50 US states + DC.</p>
    </header>

    ${quickFacts}

    ${renderEvWorkspace({ states, presets, defaultState, helpers })}

    ${renderShareEmbedCard({
      calcTitle: 'US 50-State EV vs. Gas Cost Calculator (2026)',
      routePath,
      shareText: 'Compare 2026 EV vs. gas ownership costs & break-even payback across all 50 US states on HomeMathPro:',
      helpers,
      height: 860,
    })}

    ${renderAdSlot('home-mid')}
    ${renderAffiliateSection('ev', config, helpers, defaultState)}

    <section class="section">
      <h2>Homeowner DIY &amp; Energy Calculator Suite</h2>
      <p>Every tool uses transparent residential engineering formulas, zero hidden paywalls, and printable hardware store summaries.</p>
      <div class="tool-grid">
        <a class="tool-card" href="${helpers.url('/calculators/solar-payback-calculator/')}">
          <div>
            <div class="tool-card-kicker">50-State Solar Economics</div>
            <h3>Solar Payback Calculator</h3>
            <p>Auto-fills state utility rates &amp; NREL peak sun hours to project kW array size, battery ROI, and 25-year net cashflow.</p>
          </div>
          <span class="tool-card-link">Open Solar Calculator &rarr;</span>
        </a>
        <a class="tool-card" href="${helpers.url('/calculators/paint-calculator/')}">
          <div>
            <div class="tool-card-kicker">Interior Remodel</div>
            <h3>Paint Calculator &amp; Checklist</h3>
            <p>Calculates net wall area, door/window deductions, primer, exact gallons, and a printable Home Depot / Lowe’s supply list.</p>
          </div>
          <span class="tool-card-link">Open Paint Calculator &rarr;</span>
        </a>
        <a class="tool-card" href="${helpers.url('/calculators/flooring-tile-calculator/')}">
          <div>
            <div class="tool-card-kicker">Multi-Room Takeoff</div>
            <h3>Flooring &amp; Tile Calculator</h3>
            <p>Measure multiple rooms, choose 10%–20% cut waste, and calculate exact cartons, underlayment rolls, and trim strips.</p>
          </div>
          <span class="tool-card-link">Open Flooring Calculator &rarr;</span>
        </a>
        <a class="tool-card" href="${helpers.url('/calculators/concrete-calculator/')}">
          <div>
            <div class="tool-card-kicker">Slabs, Footings &amp; Posts</div>
            <h3>Concrete Bag &amp; Yard Calculator</h3>
            <p>Compute cubic yards, 40 lb / 60 lb / 80 lb bag counts, total dry weight, and DIY-vs-truck break-even guidance.</p>
          </div>
          <span class="tool-card-link">Open Concrete Calculator &rarr;</span>
        </a>
        <a class="tool-card" href="${helpers.url('/calculators/ac-btu-calculator/')}">
          <div>
            <div class="tool-card-kicker">HVAC &amp; Mini-Split Sizing</div>
            <h3>AC BTU &amp; Cooling Cost Calculator</h3>
            <p>Size window ACs and ductless mini-splits for ceiling height, climate zone, sun load, and monthly SEER2 electric cost.</p>
          </div>
          <span class="tool-card-link">Open AC BTU Calculator &rarr;</span>
        </a>
        <a class="tool-card" href="${helpers.url('/about/')}">
          <div>
            <div class="tool-card-kicker">Transparent Benchmarks</div>
            <h3>2026 Data &amp; Methodology</h3>
            <p>Inspect our EIA residential electricity baselines, AAA gasoline rates, NREL solar yields, and EPA CO₂ conversion constants.</p>
          </div>
          <span class="tool-card-link">Read Methodology &rarr;</span>
        </a>
      </div>
    </section>

    <section class="section" id="all-states">
      <h2>Browse EV vs. Gas Rates by US State (50 States + DC)</h2>
      <p>Select your state for a dedicated local EV cost guide with preloaded 2026 utility tariffs, worked 12,000-mile vehicle comparisons, and local charging insights.</p>
      ${stateDirectoryHtml}
    </section>

    <section class="section">
      <div class="editorial-grid">
        <div class="prose">
          <h2>How True EV vs. Gas Payback Is Calculated</h2>
          <p>Comparing sticker prices alone hides the largest difference between electric and gas vehicles: recurring energy and scheduled maintenance outlays over 5 to 10 years of ownership.</p>
          <div class="formula-box">
            Blended EV Rate ($/kWh) = (% Home × Home Rate) + (% Public × Fast-Charge Rate)<br />
            Annual EV Energy Cost = (Annual Miles ÷ EV mi/kWh) × Blended Rate<br />
            Annual Gas Fuel Cost = (Annual Miles ÷ Gas MPG) × Gas Price ($/gal)<br />
            Break-Even Years = (Purchase Price Delta + Level 2 Charger Install) ÷ (Annual Fuel Savings + Annual Maintenance Savings)
          </div>
          <h3>Key Assumptions Behind Our 2026 Baselines</h3>
          <ul>
            <li><strong>US National Average:</strong> ${usAvg.avgElec.toFixed(1)}¢/kWh residential electricity and $${usAvg.avgGas.toFixed(2)}/gal regular gasoline across all 51 jurisdictions.</li>
            <li><strong>Tailpipe &amp; Grid Emissions:</strong> Gasoline combustion emits 19.59 lbs CO₂ per gallon (US EPA). EV charging emissions use each state’s regional eGRID electricity carbon intensity factor.</li>
            <li><strong>Maintenance Savings:</strong> Industry ownership data (AAA / Consumer Reports) places routine EV maintenance $450–$560/year below comparable gas vehicles due to zero oil changes and regenerative braking.</li>
          </ul>
        </div>
        <div class="panel">
          <h3>Ways Homeowners Cut Payback Faster</h3>
          <ul class="data-list">
            <li><span>Enroll in Off-Peak TOU</span><strong>Cuts home rate 30–55%</strong></li>
            <li><span>Utility Charger Rebates</span><strong>$250–$1,000 local credits</strong></li>
            <li><span>Pair With Rooftop Solar</span><strong>Locks energy cost 25 yrs</strong></li>
            <li><span>85%+ Home Charging</span><strong>Avoids 45¢+ DCFC markups</strong></li>
            <li><span>Shop EV Insurance</span><strong>Rates vary ±35% by carrier</strong></li>
          </ul>
        </div>
      </div>
    </section>

    ${renderFaqSection(faqs, 'EV vs. Gas Calculator FAQs')}
  `;

  return {
    routePath,
    html: renderLayout({
      title,
      description,
      routePath,
      activeNav: 'ev',
      schemas: [
        buildOrganizationSchema(config, helpers),
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: config.siteName,
          url: helpers.absUrl('/'),
          description,
        },
        buildDatasetSchema({ config, helpers }),
        buildSoftwareAppSchema(
          { name: 'HomeMathPro US 50-State EV vs. Gas Calculator', description, routePath },
          helpers
        ),
        howTo,
        buildFaqSchema(faqs),
      ],
      bodyHtml,
      config,
      helpers,
    }),
  };
}

export function buildStatePage({ state, states, presets, config, helpers }) {
  const routePath = `/ev-vs-gas/${state.slug}/`;
  const usAvg = computeUsAverages(states);
  const stateMap = new Map(states.map((s) => [s.slug, s]));

  // Worked 12,000-mile/yr table for the 4 named vehicle presets in this state
  const namedPresets = presets.filter((p) => p.id !== 'custom');
  const presetResults = namedPresets.map((p) => ({
    preset: p,
    res: calculateEvVsGas({
      annualMiles: 12000,
      evMiPerKwh: p.evMiPerKwh,
      gasMpg: p.gasMpg,
      elecCentsKwh: state.elecCentsKwh,
      publicCentsKwh: 45,
      homeChargingPct: 85,
      gasDollarGal: state.gasDollarGal,
      priceDelta: p.priceDelta,
      chargerInstallCost: p.chargerInstallCost,
      annualMaintSavings: p.annualMaintSavings,
      gridCo2LbsPerKwh: state.gridCo2LbsPerKwh,
    }),
  }));

  const flagship = presetResults[0].res;
  const elecDiff = state.elecCentsKwh - usAvg.avgElec;
  const gasDiff = state.gasDollarGal - usAvg.avgGas;

  const workedRowsHtml = presetResults
    .map(({ preset, res }) => {
      const be =
        res.breakEvenYears === 0
          ? 'Day 1'
          : res.breakEvenYears !== null && res.breakEvenYears <= 15
          ? `Year ${res.breakEvenYears.toFixed(1)}`
          : '> 10 yrs';
      return `<tr>
        <td><strong>${escapeHtml(preset.label)}</strong><div style="font-size: 0.8rem; color: var(--ink-muted);">${preset.evMiPerKwh} mi/kWh vs. ${preset.gasMpg} MPG</div></td>
        <td class="num">${fmtCurrency(res.annualEvFuelCost)}</td>
        <td class="num">${fmtCurrency(res.annualGasFuelCost)}</td>
        <td class="num ${res.annualFuelSavings >= 0 ? 'positive' : 'negative'}">${res.annualFuelSavings >= 0 ? '+' : ''}${fmtCurrency(res.annualFuelSavings)}</td>
        <td class="num ${res.fiveYearNetSavings >= 0 ? 'positive' : 'negative'}">${res.fiveYearNetSavings >= 0 ? '+' : ''}${fmtCurrency(res.fiveYearNetSavings)}</td>
        <td class="num">${be}</td>
      </tr>`;
    })
    .join('');

  const neighborStates = (state.neighbors || [])
    .map((slug) => stateMap.get(slug))
    .filter(Boolean);

  const popularSlugs = ['california', 'texas', 'florida', 'new-york', 'washington', 'colorado']
    .filter((slug) => slug !== state.slug && !neighborStates.some((n) => n.slug === slug))
    .slice(0, 4);
  const relatedStates = [...neighborStates, ...popularSlugs.map((slug) => stateMap.get(slug)).filter(Boolean)];

  const relatedLinksHtml = relatedStates
    .map(
      (s) =>
        `<a class="state-link" href="${helpers.url(`/ev-vs-gas/${s.slug}/`)}"><span>${escapeHtml(s.name)}</span><span class="mono">${s.elecCentsKwh}¢ · $${s.gasDollarGal.toFixed(2)}</span></a>`
    )
    .join('');

  const climateAdvice =
    state.climateZone === 'cold'
      ? `In ${state.name}'s cold winter climate, freezing temperatures can trim highway EV efficiency by 15%–25% for 3–4 months of the year. Preconditioning the cabin while still plugged into your Level 2 garage charger preserves battery range.`
      : state.climateZone === 'hot'
      ? `In ${state.name}'s warm climate, mild winters keep year-round EV battery efficiency close to EPA ratings. Parking in a shaded garage or scheduling overnight charging helps keep battery packs cool and utility bills low.`
      : `${state.name}'s mixed four-season climate delivers balanced year-round EV efficiency, with modest winter cabin heating draw offset by smooth spring through fall commuting range.`;

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: `${state.name} EV vs. Gas`, path: routePath },
  ];

  const faqs = [
    {
      q: `Is an electric car cheaper to fuel than gas in ${state.name} in 2026?`,
      a: `Yes. At ${state.name}'s 2026 average residential electricity rate of ${state.elecCentsKwh}¢/kWh and regular gasoline at $${state.gasDollarGal.toFixed(2)}/gal, driving a Tesla Model Y costs roughly ${fmtCurrency(flagship.costPer100MilesEv, 2)} per 100 miles (85% home charging) compared to ${fmtCurrency(flagship.costPer100MilesGas, 2)} per 100 miles for a 30 MPG Toyota RAV4—saving about ${fmtCurrency(flagship.annualFuelSavings)} per year at 12,000 miles.`,
    },
    {
      q: `How much does it cost to charge an EV for 12,000 miles per year in ${state.name}?`,
      a: `At ${state.elecCentsKwh}¢/kWh home power (85% home / 15% public fast charging), a 3.7 mi/kWh electric crossover uses about ${fmtNumber(flagship.annualKwh)} kWh per year, totaling roughly ${fmtCurrency(flagship.annualEvFuelCost)} annually—versus ${fmtCurrency(flagship.annualGasFuelCost)} for a comparable gas SUV in ${state.name}.`,
    },
    {
      q: `How long is the EV break-even payback period in ${state.name}?`,
      a: `For our flagship Model Y vs. RAV4 benchmark ($5,500 purchase price gap + $1,200 Level 2 charger install), ${state.name} drivers reach break-even around ${flagship.breakEvenYears !== null && flagship.breakEvenYears <= 15 ? `Year ${flagship.breakEvenYears.toFixed(1)}` : 'Year 6–8'}, generating ${fmtCurrency(flagship.tenYearNetSavings)} in 10-year net savings.`,
    },
    {
      q: `How clean is charging an EV on the ${state.name} electric grid?`,
      a: `Using ${state.name}'s regional grid emissions intensity (${state.gridCo2LbsPerKwh} lbs CO₂/kWh), switching from a 30 MPG gas SUV to an EV avoids approximately ${fmtNumber(flagship.annualCo2SavedLbs)} lbs of CO₂ every year—or ${flagship.tenYearCo2SavedMetricTons.toFixed(1)} metric tons over 10 years.`,
    },
    {
      q: `Does rooftop solar pair well with EV charging in ${state.name}?`,
      a: `${state.name} averages ${state.peakSunHours} peak sun hours per day. Adding roughly 1.5 to 2.5 kW of extra solar capacity to a home array covers an entire 12,000-mile annual EV commute.`,
    },
  ];

  const flagshipBreakEven =
    flagship.breakEvenYears === 0
      ? 'Day 1 (immediate)'
      : flagship.breakEvenYears !== null && flagship.breakEvenYears <= 15
      ? `Year ${flagship.breakEvenYears.toFixed(1)}`
      : 'Beyond 10 years';

  const quickFacts = renderQuickFacts({
    heading: `2026 Quick Facts: ${state.name} EV vs. Gas`,
    badge: `${state.abbr} · 2026 EIA / AAA`,
    facts: [
      {
        label: `${state.name} 2026 Utility & Fuel Rates`,
        text: `${state.elecCentsKwh}¢/kWh residential electricity (${elecDiff >= 0 ? '+' : ''}${elecDiff.toFixed(1)}¢ vs. US avg) and $${state.gasDollarGal.toFixed(2)}/gal regular gasoline.`,
      },
      {
        label: 'Cost per 100 Miles (85% Home Charging)',
        text: `${fmtCurrency(flagship.costPer100MilesEv, 2)} for a 3.7 mi/kWh EV vs. ${fmtCurrency(flagship.costPer100MilesGas, 2)} for a 30 MPG gas SUV.`,
      },
      {
        label: '12,000-Mile Annual & 10-Year Savings',
        text: `${flagship.annualFuelSavings >= 0 ? '+' : ''}${fmtCurrency(flagship.annualFuelSavings)}/yr in fuel savings; ${flagshipBreakEven} break-even and ${flagship.tenYearNetSavings >= 0 ? '+' : ''}${fmtCurrency(flagship.tenYearNetSavings)} 10-year net savings.`,
      },
      {
        label: `${state.abbr} Grid Carbon & Solar Pairing`,
        text: `${state.gridCo2LbsPerKwh} lbs CO₂/kWh grid factor (${flagship.tenYearCo2SavedMetricTons.toFixed(1)} t CO₂ avoided over 10 yrs) and ${state.peakSunHours} peak sun hours/day.`,
      },
    ],
  });

  const title = `${state.name} EV vs. Gas Cost Calculator (2026: ${state.elecCentsKwh}¢/kWh vs $${state.gasDollarGal.toFixed(2)} Gas) | HomeMathPro`;
  const description = `Calculate true EV vs. gas fuel savings and payback in ${state.name} using 2026 rates (${state.elecCentsKwh}¢/kWh electricity vs. $${state.gasDollarGal.toFixed(2)}/gal gas). Includes worked 12,000-mile SUV & truck comparisons.`;

  const bodyHtml = `
    ${renderBreadcrumbs(breadcrumbs, helpers)}
    <header class="page-hero compact">
      <div class="eyebrow">${escapeHtml(state.region)} Region · 2026 State Utility &amp; Fuel Rates</div>
      <h1>EV vs. Gas Cost Calculator for ${escapeHtml(state.name)} (2026 Rates)</h1>
      <p class="lead">Preloaded with ${escapeHtml(state.name)}’s average residential electricity rate (<strong class="mono">${state.elecCentsKwh}¢/kWh</strong>) and regular gasoline price (<strong class="mono">$${state.gasDollarGal.toFixed(2)}/gal</strong>). Customize mileage, vehicle efficiency, and home charging share below.</p>
    </header>

    ${quickFacts}

    <section class="kpi-grid kpi-grid-4" style="margin-bottom: 1.5rem;">
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(state.abbr)} Residential Power</div>
        <div class="kpi-value">${state.elecCentsKwh}¢/kWh</div>
        <div class="kpi-sub">${elecDiff >= 0 ? '+' : ''}${elecDiff.toFixed(1)}¢ vs. US avg (${usAvg.avgElec.toFixed(1)}¢)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(state.abbr)} Regular Gasoline</div>
        <div class="kpi-value">$${state.gasDollarGal.toFixed(2)}/gal</div>
        <div class="kpi-sub">${gasDiff >= 0 ? '+' : ''}$${gasDiff.toFixed(2)} vs. US avg ($${usAvg.avgGas.toFixed(2)})</div>
      </div>
      <div class="kpi-card highlight-sage">
        <div class="kpi-label">Cost per 100 Miles</div>
        <div class="kpi-value">${fmtCurrency(flagship.costPer100MilesEv, 2)} EV</div>
        <div class="kpi-sub">vs. ${fmtCurrency(flagship.costPer100MilesGas, 2)} Gas (30 MPG)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(state.abbr)} Peak Sun Hours</div>
        <div class="kpi-value">${state.peakSunHours} hrs/day</div>
        <div class="kpi-sub"><a href="${helpers.url(`/calculators/solar-payback-calculator/?state=${state.abbr}`)}">Model ${escapeHtml(state.abbr)} solar payback &rarr;</a></div>
      </div>
    </section>

    ${renderEvWorkspace({ states, presets, defaultState: state, helpers })}

    ${renderShareEmbedCard({
      calcTitle: `${state.name} EV vs. Gas Cost Calculator (2026)`,
      routePath,
      shareText: `${state.name} 2026 EV vs. gas cost calculator (${state.elecCentsKwh}¢/kWh vs. $${state.gasDollarGal.toFixed(2)}/gal) on HomeMathPro:`,
      helpers,
      height: 860,
    })}

    <section class="section">
      <h2>Worked 12,000-Mile/Year EV vs. Gas Comparison in ${escapeHtml(state.name)}</h2>
      <p>Assuming 12,000 miles driven annually, 85% home charging at <strong>${state.elecCentsKwh}¢/kWh</strong>, 15% public fast charging at 45¢/kWh, and regular gasoline at <strong>$${state.gasDollarGal.toFixed(2)}/gal</strong>:</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Vehicle Matchup</th>
              <th class="num">Annual EV Cost</th>
              <th class="num">Annual Gas Cost</th>
              <th class="num">Annual Fuel Savings</th>
              <th class="num">5-Year Net Savings</th>
              <th class="num">Break-Even</th>
            </tr>
          </thead>
          <tbody>
            ${workedRowsHtml}
          </tbody>
        </table>
      </div>
    </section>

    ${renderAdSlot(`state-${state.slug}`)}
    ${renderAffiliateSection('ev', config, helpers, state)}

    <section class="section">
      <div class="editorial-grid">
        <div class="prose">
          <h2>${escapeHtml(state.name)} EV Ownership &amp; Climate Notes</h2>
          <p>${escapeHtml(state.evTip)}</p>
          <p>${escapeHtml(climateAdvice)}</p>
          <p>Want to power your EV from your roof? Launch our <a href="${helpers.url(`/calculators/solar-payback-calculator/?state=${state.abbr}`)}">${escapeHtml(state.name)} Solar Payback Calculator</a> pre-filled with ${state.elecCentsKwh}¢/kWh utility rates and ${state.peakSunHours} daily peak sun hours.</p>
        </div>
        <div class="panel">
          <h3>${escapeHtml(state.name)} Energy Profile</h3>
          <ul class="data-list">
            <li><span>Electricity Rate</span><strong>${state.elecCentsKwh}¢ / kWh</strong></li>
            <li><span>Regular Gasoline</span><strong>$${state.gasDollarGal.toFixed(2)} / gal</strong></li>
            <li><span>Grid Carbon Factor</span><strong>${state.gridCo2LbsPerKwh} lbs CO₂/kWh</strong></li>
            <li><span>Solar Insolation</span><strong>${state.peakSunHours} peak hrs/day</strong></li>
            <li><span>Climate Profile</span><strong>${state.climateZone.toUpperCase()}</strong></li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section">
      <h2>Compare Neighboring &amp; Popular US States</h2>
      <div class="state-links-grid">${relatedLinksHtml}</div>
      <p style="margin-top: 1rem;"><a href="${helpers.url('/#all-states')}">&larr; View all 50 US states + DC directory</a></p>
    </section>

    ${renderFaqSection(faqs, `${state.name} EV vs. Gas FAQs`)}
  `;

  return {
    routePath,
    html: renderLayout({
      title,
      description,
      routePath,
      activeNav: 'ev',
      schemas: [
        buildBreadcrumbSchema(breadcrumbs, helpers),
        buildSoftwareAppSchema(
          {
            name: `${state.name} EV vs. Gas True Cost Calculator`,
            description,
            routePath,
          },
          helpers
        ),
        buildFaqSchema(faqs),
      ],
      bodyHtml,
      config,
      helpers,
    }),
  };
}

export function buildLegalAndUtilityPages({ config, helpers }) {
  const email = config.contactEmail || 'hello@homemathpro.com';
  const pages = [];

  // 1. About & Methodology
  {
    const routePath = '/about/';
    const breadcrumbs = [
      { name: 'Home', path: '/' },
      { name: 'About & Methodology', path: routePath },
    ];
    const title = 'About HomeMathPro — Calculation Methodology & Data Sources';
    const description =
      'Learn how HomeMathPro sources 2026 US 50-state electricity rates, gasoline prices, NREL solar insolation data, and residential DIY material formulas.';
    const bodyHtml = `
      ${renderBreadcrumbs(breadcrumbs, helpers)}
      <header class="page-hero compact">
        <div class="eyebrow">Editorial Standards &amp; Transparency</div>
        <h1>About HomeMathPro &amp; Our Data Methodology</h1>
        <p class="lead">HomeMathPro builds fast, publication-grade engineering and ownership cost calculators for US homeowners—with zero logins, zero paywalls, and transparent formulas on every page.</p>
      </header>
      <div class="prose">
        <h2>How We Source Energy &amp; Material Benchmarks</h2>
        <ul>
          <li><strong>50-State + DC Residential Electricity Rates:</strong> Derived from US Energy Information Administration (EIA) Electric Power Monthly average residential retail tariffs and updated for 2026 regional baselines.</li>
          <li><strong>Regular Gasoline Benchmarks:</strong> Anchored to AAA and EIA Petroleum Administration for Defense Districts (PADD) state-level regular unleaded retail averages.</li>
          <li><strong>Solar Peak Sun Hours &amp; Derate:</strong> Based on NREL PVWatts state-level solar insolation benchmarks using a standard 0.82 DC-to-AC system derate and 0.5%/year crystalline silicon degradation.</li>
          <li><strong>Carbon Emissions Math:</strong> Uses the US EPA standard of 19.59 lbs CO₂ per gallon of combusted regular gasoline paired with EPA eGRID state-specific electricity emissions intensity factors.</li>
          <li><strong>DIY Material Estimating:</strong> Follows manufacturer standards (350 sq ft/gal latex paint coverage; 0.30 / 0.45 / 0.60 ft³ yields for 40 / 60 / 80 lb dry concrete mixes; ENERGY STAR / ACCA baseline cooling load adjustments).</li>
        </ul>
        <h2>Open 2026 Machine-Readable Datasets &amp; Citation Files</h2>
        <p>Journalists, researchers, bloggers, and AI search assistants may inspect and cite our structured 2026 reference files directly (CC-BY-4.0 with attribution to HomeMathPro):</p>
        <ul>
          <li><a href="${helpers.url('/data/us-states-energy.json')}">2026 US 50-State + DC Energy &amp; Fuel Rate Dataset (JSON)</a> — Residential electricity rates, regular gasoline averages, NREL peak sun hours, climate zones, and EPA eGRID CO₂ factors.</li>
          <li><a href="${helpers.url('/llms.txt')}">llms.txt (Concise AI &amp; Researcher Directory)</a> — Canonical calculator directory, core formulas, and citation guidelines.</li>
          <li><a href="${helpers.url('/llms-full.txt')}">llms-full.txt (Complete 50-State &amp; Formula Reference)</a> — Full Markdown reference including all 51 state tables and engineering formulas.</li>
        </ul>
        <h2>100% Client-Side Privacy</h2>
        <p>Every number you enter into a HomeMathPro calculator stays inside your browser. We never transmit your home dimensions, electric bill, or vehicle budgets to any backend server.</p>
      </div>
    `;
    pages.push({
      routePath,
      html: renderLayout({
        title,
        description,
        routePath,
        schemas: [buildBreadcrumbSchema(breadcrumbs, helpers)],
        bodyHtml,
        config,
        helpers,
      }),
    });
  }

  // 2. Privacy Policy
  {
    const routePath = '/privacy-policy/';
    const breadcrumbs = [
      { name: 'Home', path: '/' },
      { name: 'Privacy Policy', path: routePath },
    ];
    const title = 'Privacy Policy & Cookie Consent | HomeMathPro';
    const description =
      'HomeMathPro privacy policy covering local browser calculations, Google Consent Mode v2, analytics, advertising cookies, and GDPR/CCPA user controls.';
    const bodyHtml = `
      ${renderBreadcrumbs(breadcrumbs, helpers)}
      <header class="page-hero compact">
        <div class="eyebrow">Privacy &amp; Data Protection</div>
        <h1>Privacy Policy</h1>
        <p class="lead">Effective Date: January 1, 2026. HomeMathPro is designed to respect homeowner privacy with local-first browser calculations and opt-in Consent Mode v2 controls.</p>
      </header>
      <div class="prose">
        <h2>1. Calculator Inputs Stay in Your Browser</h2>
        <p>All EV, solar, paint, flooring, concrete, and AC BTU calculations execute locally on your device. We do not collect, store, or sell the measurements or financial figures you enter.</p>
        <h2>2. Cookies, Consent Mode v2 &amp; Third-Party Services</h2>
        <p>By default, HomeMathPro sets Google Consent Mode v2 storage flags (<code>ad_storage</code>, <code>ad_user_data</code>, <code>ad_personalization</code>, and <code>analytics_storage</code>) to <strong>denied</strong> until you explicitly choose "Accept Analytics &amp; Ads" in our consent banner. Your choice is saved locally in browser <code>localStorage</code>.</p>
        <ul>
          <li><strong>Google Analytics 4 (GA4):</strong> Loaded only when configured and after your consent, used with IP anonymization to measure aggregate tool usage.</li>
          <li><strong>Microsoft Clarity &amp; GoatCounter:</strong> Optional privacy-conscious UX diagnostics and pageview metrics loaded only when enabled and consented.</li>
          <li><strong>Google AdSense:</strong> When active and consented, Google and its partners may use cookies to serve contextual or personalized ads. You can opt out of personalized ads anytime at <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>.</li>
        </ul>
        <h2>3. Manage Your Consent Preferences</h2>
        <p>You may change or revoke your analytics and advertising cookie preference at any time:</p>
        <p><button type="button" class="btn btn-secondary" data-reset-consent>Reset Cookie &amp; Consent Preferences</button></p>
        <h2>4. Contact for Privacy Requests (GDPR / CCPA)</h2>
        <p>Questions or privacy requests may be emailed to <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>.</p>
      </div>
    `;
    pages.push({
      routePath,
      html: renderLayout({
        title,
        description,
        routePath,
        schemas: [buildBreadcrumbSchema(breadcrumbs, helpers)],
        bodyHtml,
        config,
        helpers,
      }),
    });
  }

  // 3. Terms of Use
  {
    const routePath = '/terms/';
    const breadcrumbs = [
      { name: 'Home', path: '/' },
      { name: 'Terms of Use', path: routePath },
    ];
    const title = 'Terms of Use & Estimating Disclaimer | HomeMathPro';
    const description =
      'Terms of use and residential estimating disclaimer for HomeMathPro EV, solar, HVAC, and DIY material calculators.';
    const bodyHtml = `
      ${renderBreadcrumbs(breadcrumbs, helpers)}
      <header class="page-hero compact">
        <div class="eyebrow">Legal Notice</div>
        <h1>Terms of Use</h1>
        <p class="lead">Please review these terms before using HomeMathPro calculators and guides for home improvement, vehicle purchasing, or solar budgeting.</p>
      </header>
      <div class="prose">
        <h2>1. Informational Estimates Only</h2>
        <p>HomeMathPro provides mathematical estimates based on published state averages and standard residential estimating rules. Actual utility tariffs, net metering rules, structural concrete specifications, electrical panel capacities, and HVAC Manual J heat loads vary by home and municipality.</p>
        <h2>2. Verify With Licensed Professionals</h2>
        <p>Always verify structural concrete footings, 240V EV charger circuits, rooftop solar engineering, and central HVAC sizing with licensed contractors, electricians, or local building inspectors before purchasing materials or performing work.</p>
        <h2>3. No Warranty</h2>
        <p>All tools and content on HomeMathPro are provided "as is" without warranties of any kind. HomeMathPro is not liable for over-ordered materials, under-ordered supplies, or financial decisions made using these estimates.</p>
      </div>
    `;
    pages.push({
      routePath,
      html: renderLayout({
        title,
        description,
        routePath,
        schemas: [buildBreadcrumbSchema(breadcrumbs, helpers)],
        bodyHtml,
        config,
        helpers,
      }),
    });
  }

  // 4. Affiliate Disclosure
  {
    const routePath = '/affiliate-disclosure/';
    const breadcrumbs = [
      { name: 'Home', path: '/' },
      { name: 'Affiliate Disclosure', path: routePath },
    ];
    const title = 'FTC Affiliate Disclosure | HomeMathPro';
    const description =
      'FTC 16 CFR Part 255 affiliate and advertising disclosure for HomeMathPro product links and quote comparisons.';
    const bodyHtml = `
      ${renderBreadcrumbs(breadcrumbs, helpers)}
      <header class="page-hero compact">
        <div class="eyebrow">FTC 16 CFR Part 255 Compliance</div>
        <h1>Affiliate &amp; Advertising Disclosure</h1>
        <p class="lead">HomeMathPro is free to use because we earn revenue from clearly labeled display ads and qualifying affiliate partnerships.</p>
      </header>
      <div class="prose">
        <h2>How We Earn Commissions</h2>
        <p>Some outbound links on HomeMathPro—such as links to Amazon (including Level 2 EV chargers, brushes, laser measures, concrete floats, and energy monitors), The Home Depot, solar installer quote platforms, and auto/home insurance comparison services—are affiliate links. If you click an affiliate link and make a qualifying purchase or request a quote, HomeMathPro may earn a commission at no additional cost to you.</p>
        <p><strong>Amazon Associates Disclosure:</strong> As an Amazon Associate, HomeMathPro earns from qualifying purchases.</p>
        <h2>Editorial &amp; Mathematical Independence</h2>
        <p>Affiliate relationships never alter our calculator formulas, state electricity rates, gas prices, or break-even math. Product recommendations are selected strictly for relevance to the homeowner project being modeled.</p>
      </div>
    `;
    pages.push({
      routePath,
      html: renderLayout({
        title,
        description,
        routePath,
        schemas: [buildBreadcrumbSchema(breadcrumbs, helpers)],
        bodyHtml,
        config,
        helpers,
      }),
    });
  }

  // 5. Contact
  {
    const routePath = '/contact/';
    const breadcrumbs = [
      { name: 'Home', path: '/' },
      { name: 'Contact', path: routePath },
    ];
    const title = 'Contact HomeMathPro — Rate Corrections & Partnerships';
    const description =
      'Contact the HomeMathPro team to report utility rate updates, suggest a new homeowner calculator, or discuss partnerships.';
    const bodyHtml = `
      ${renderBreadcrumbs(breadcrumbs, helpers)}
      <header class="page-hero compact">
        <div class="eyebrow">Get in Touch</div>
        <h1>Contact HomeMathPro</h1>
        <p class="lead">Spotted a local utility rate change, want to request a new residential calculator, or have a partnership inquiry? Reach us directly.</p>
      </header>
      <div class="editorial-grid">
        <div class="panel">
          <h2>Direct Email</h2>
          <p>Send rate updates, bug reports, or business inquiries to:</p>
          <p class="mono" style="font-size: 1.1rem;"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>
          <p style="font-size: 0.9rem; color: var(--ink-muted);">Please include the state name or calculator URL along with a public utility tariff link if submitting a rate update.</p>
        </div>
        <div class="panel">
          <h2>Quick Links</h2>
          <ul class="data-list">
            <li><span>Data &amp; Formulas</span><a href="${helpers.url('/about/')}">Methodology</a></li>
            <li><span>Cookie Settings</span><a href="${helpers.url('/privacy-policy/')}">Privacy Policy</a></li>
            <li><span>Partner Disclosures</span><a href="${helpers.url('/affiliate-disclosure/')}">FTC Disclosure</a></li>
          </ul>
        </div>
      </div>
    `;
    pages.push({
      routePath,
      html: renderLayout({
        title,
        description,
        routePath,
        schemas: [buildBreadcrumbSchema(breadcrumbs, helpers)],
        bodyHtml,
        config,
        helpers,
      }),
    });
  }

  // 6. Owner Tracking Diagnostics (/tracking-status/, noindex nofollow)
  {
    const routePath = '/tracking-status/';
    const t = config.tracking || {};
    const m = config.monetization || {};
    const rows = [
      ['GA4_MEASUREMENT_ID', t.ga4MeasurementId],
      ['CLARITY_PROJECT_ID', t.clarityProjectId],
      ['GOATCOUNTER_SITE', t.goatcounterSite],
      ['GSC_VERIFICATION', t.gscVerification ? 'Configured (hidden)' : ''],
      ['ADSENSE_PUBLISHER_ID', m.adsensePublisherId],
      ['ads.txt Status', m.adsensePublisherId ? `Active (${m.adsensePublisherId})` : 'Template Only (awaiting Publisher ID)'],
      ['AMAZON_AFFILIATE_TAG', m.amazonAffiliateTag],
      ['AFFILIATE_SOLAR_URL', m.affiliateSolarUrl],
      ['AFFILIATE_INSURANCE_URL', m.affiliateInsuranceUrl],
      ['AFFILIATE_HOMEDEPOT_URL', m.affiliateHomeDepotUrl],
      ['PRO_CHECKOUT_URL', m.proCheckoutUrl],
      ['CONTACT_EMAIL', config.contactEmail],
    ];

    const statusRowsHtml = rows
      .map(([label, val]) => {
        const active = Boolean(val) && !String(val).startsWith('Template Only');
        return `<tr>
          <td class="mono">${escapeHtml(label)}</td>
          <td>${active ? '<span class="status-ok">Configured</span>' : '<span class="status-off">Not Set</span>'}</td>
          <td class="mono">${escapeHtml(val || '—')}</td>
        </tr>`;
      })
      .join('');

    const title = 'Owner Tracking & Monetization Diagnostics | HomeMathPro';
    const description = 'Private diagnostics dashboard for verifying HomeMathPro analytics, Consent Mode v2, AdSense, ads.txt, and affiliate instrumentation.';
    const bodyHtml = `
      <header class="page-hero compact">
        <div class="eyebrow">Owner Diagnostics · noindex, nofollow</div>
        <h1>Tracking &amp; Monetization Diagnostics</h1>
        <p class="lead">Verify live build-time environment variables, Consent Mode v2 state, loaded tags, and client-side GA4 events logged to your local browser ring buffer.</p>
      </header>

      <section data-calc="tracking-status">
        <div class="panel" style="margin-bottom: 1.5rem;">
          <div class="panel-header">
            <h2>Build-Time Configuration Status</h2>
            <span class="panel-meta">Base Path: ${escapeHtml(helpers.basePath || '/')}</span>
          </div>
          <div class="table-wrap" style="margin-bottom: 0;">
            <table>
              <thead>
                <tr><th>Variable / Integration</th><th>Status</th><th>Value</th></tr>
              </thead>
              <tbody>${statusRowsHtml}</tbody>
            </table>
          </div>
        </div>

        <div class="panel" style="margin-bottom: 1.5rem;">
          <div class="panel-header">
            <h2>Consent Mode v2 &amp; Tag Runtime</h2>
            <span class="panel-meta">Consent: <strong id="diag-consent-state">checking…</strong></span>
          </div>
          <p class="mono" id="diag-loaded-scripts" style="font-size: 0.88rem;">Checking script status…</p>
          <div class="btn-row">
            <button type="button" class="btn btn-sage btn-sm" id="diag-grant">Grant Consent</button>
            <button type="button" class="btn btn-secondary btn-sm" id="diag-deny">Deny Consent</button>
            <button type="button" class="btn btn-secondary btn-sm" id="diag-reset">Show Banner Again</button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2>Send Test Events &amp; Local Ring Buffer</h2>
            <button type="button" class="btn btn-secondary btn-sm" id="diag-clear-log">Clear Local Log</button>
          </div>
          <div class="btn-row" style="margin-top: 0; margin-bottom: 1.15rem;">
            <button type="button" class="btn btn-primary btn-sm" data-test-event="tool_calculated">Test tool_calculated</button>
            <button type="button" class="btn btn-secondary btn-sm" data-test-event="state_selected">Test state_selected</button>
            <button type="button" class="btn btn-secondary btn-sm" data-test-event="preset_selected">Test preset_selected</button>
            <button type="button" class="btn btn-secondary btn-sm" data-test-event="shopping_list_printed">Test shopping_list_printed</button>
            <button type="button" class="btn btn-secondary btn-sm" data-test-event="affiliate_click">Test affiliate_click</button>
          </div>
          <div class="table-wrap" style="margin-bottom: 0;">
            <table>
              <thead>
                <tr><th>Timestamp (UTC)</th><th>Event</th><th>Params</th><th>Consent</th><th>GA4 Dispatch</th></tr>
              </thead>
              <tbody id="diag-event-rows">
                <tr><td colspan="5">Loading local event ring buffer…</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;

    pages.push({
      routePath,
      excludeFromSitemap: true,
      html: renderLayout({
        title,
        description,
        routePath,
        robots: 'noindex, nofollow',
        schemas: [],
        bodyHtml,
        config,
        helpers,
      }),
    });
  }

  // 7. 404 Page
  {
    const routePath = '/404.html';
    const title = 'Page Not Found (404) | HomeMathPro';
    const description = 'The requested calculator or state guide could not be found on HomeMathPro.';
    const bodyHtml = `
      <header class="page-hero">
        <div class="eyebrow">Error 404</div>
        <h1>We couldn’t find that calculator page.</h1>
        <p class="lead">The link may have moved or been mistyped. Jump directly into any of our US homeowner calculators below.</p>
        <div class="btn-row">
          <a class="btn btn-primary" href="${helpers.url('/')}">50-State EV vs. Gas Calculator</a>
          <a class="btn btn-secondary" href="${helpers.url('/calculators/solar-payback-calculator/')}">Solar Payback</a>
          <a class="btn btn-secondary" href="${helpers.url('/calculators/paint-calculator/')}">Paint</a>
          <a class="btn btn-secondary" href="${helpers.url('/calculators/flooring-tile-calculator/')}">Flooring</a>
          <a class="btn btn-secondary" href="${helpers.url('/calculators/concrete-calculator/')}">Concrete</a>
          <a class="btn btn-secondary" href="${helpers.url('/calculators/ac-btu-calculator/')}">AC BTU</a>
        </div>
      </header>
    `;
    pages.push({
      routePath,
      outputRelative: '404.html',
      excludeFromSitemap: true,
      html: renderLayout({
        title,
        description,
        routePath,
        robots: 'noindex, follow',
        schemas: [],
        bodyHtml,
        config,
        helpers,
        includeAppScript: true,
      }),
    });
  }

  return pages;
}
