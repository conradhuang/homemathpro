import {
  calculateEvVsGas,
  renderEvCrossoverSvg,
  fmtCurrency,
  fmtNumber,
} from '../src/data/calculators.mjs';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeBasePath(bp) {
  if (!bp || bp === '/') return '';
  const trimmed = String(bp).trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function makeUrlHelpers(config) {
  const origin = String(config.siteOrigin || 'https://conradhuang.github.io').replace(/\/+$/, '');
  const basePath = normalizeBasePath(config.basePath);

  function url(routePath) {
    if (!routePath || routePath === '/') {
      return basePath ? `${basePath}/` : '/';
    }
    const clean = routePath.startsWith('/') ? routePath : `/${routePath}`;
    return `${basePath}${clean}`;
  }

  function absUrl(routePath) {
    return `${origin}${url(routePath)}`;
  }

  return { origin, basePath, url, absUrl };
}

export function amazonSearchUrl(query, tag) {
  const base = `https://www.amazon.com/s?k=${encodeURIComponent(query)}`;
  return tag ? `${base}&tag=${encodeURIComponent(tag)}` : base;
}

export function homeDepotUrl(query, customAffiliateUrl) {
  if (customAffiliateUrl) return customAffiliateUrl;
  return `https://www.homedepot.com/s/${encodeURIComponent(query)}`;
}

export function renderAdSlot(slotName) {
  // Hidden by default; monetization.js activates and unhides ONLY when ADSENSE_PUBLISHER_ID is configured.
  return `<div class="ad-slot" data-ad-slot="${escapeHtml(slotName)}" hidden>
    <div class="ad-slot-label">Advertisement</div>
  </div>`;
}

export function renderBreadcrumbs(items, helpers) {
  const trail = items
    .map((item, idx) => {
      const isLast = idx === items.length - 1;
      if (isLast) {
        return `<span aria-current="page">${escapeHtml(item.name)}</span>`;
      }
      return `<a href="${helpers.url(item.path)}">${escapeHtml(item.name)}</a><span aria-hidden="true">/</span>`;
    })
    .join('');

  return `<nav class="breadcrumbs" aria-label="Breadcrumb">${trail}</nav>`;
}

export function buildBreadcrumbSchema(items, helpers) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: helpers.absUrl(item.path),
    })),
  };
}

export function buildFaqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a,
      },
    })),
  };
}

export function buildSoftwareAppSchema(
  { name, description, routePath, dateModified },
  helpers
) {
  const modified = dateModified || new Date().toISOString().slice(0, 10);
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any (Web Browser)',
    url: helpers.absUrl(routePath),
    description,
    dateModified: modified,
    publisher: {
      '@type': 'Organization',
      name: 'HomeMathPro',
      url: helpers.absUrl('/'),
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };
}

export function buildOrganizationSchema(config, helpers) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: config.siteName || 'HomeMathPro',
    url: helpers.absUrl('/'),
    logo: helpers.absUrl('/assets/og-image.png'),
    email: config.contactEmail || 'hello@homemathpro.com',
    description:
      config.tagline ||
      'Independent US homeowner calculators for EV ownership, rooftop solar payback, HVAC sizing, and residential DIY material takeoff.',
  };
}

export function buildDatasetSchema({ config, helpers, dateModified }) {
  const modified = dateModified || new Date().toISOString().slice(0, 10);
  const dataUrl = helpers.absUrl('/data/us-states-energy.json');
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'US 50-State Residential Electricity & Gas Rate Dataset (2026)',
    description:
      'Machine-readable 2026 dataset of residential electricity rates (cents/kWh), regular gasoline prices ($/gallon), NREL peak sun hours, climate zones, and EPA eGRID electricity carbon intensity across all 50 US states and Washington, D.C.',
    url: dataUrl,
    sameAs: helpers.absUrl('/about/'),
    license: 'https://creativecommons.org/licenses/by/4.0/',
    isAccessibleForFree: true,
    temporalCoverage: '2026',
    dateModified: modified,
    spatialCoverage: {
      '@type': 'Place',
      name: 'United States (50 States and District of Columbia)',
    },
    creator: {
      '@type': 'Organization',
      name: config.siteName || 'HomeMathPro',
      url: helpers.absUrl('/'),
    },
    variableMeasured: [
      'Residential electricity retail price (cents per kWh)',
      'Regular unleaded gasoline retail price (USD per gallon)',
      'Average daily solar peak sun hours (kWh/m2/day)',
      'Electric grid CO2 emissions intensity (lbs CO2 per kWh)',
    ],
    distribution: [
      {
        '@type': 'DataDownload',
        encodingFormat: 'application/json',
        contentUrl: dataUrl,
      },
    ],
  };
}

export function buildHowToSchema({ name, description, steps, totalTime = 'PT2M' }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    description,
    totalTime,
    step: steps.map((s, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

export function renderQuickFacts({
  heading = '2026 Quick Facts',
  badge = 'Citable 2026 Summary',
  facts = [],
}) {
  if (!facts.length) return '';
  const itemsHtml = facts
    .map(
      (f) =>
        `<li><strong>${escapeHtml(f.label)}:</strong> ${escapeHtml(f.text)}</li>`
    )
    .join('');

  return `<aside class="quick-facts" aria-label="${escapeHtml(heading)}">
    <div class="quick-facts-header">
      <h2 class="quick-facts-title">${escapeHtml(heading)}</h2>
      <span class="quick-facts-badge">${escapeHtml(badge)}</span>
    </div>
    <ul class="quick-facts-list">${itemsHtml}</ul>
  </aside>`;
}

export function renderShareEmbedCard({
  calcTitle,
  routePath,
  shareText,
  helpers,
  height = 820,
}) {
  const canonical = helpers.absUrl(routePath);
  const embedUrl = `${canonical}?embed=1`;
  const text = shareText || `${calcTitle} — Free 2026 calculator on HomeMathPro`;

  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(canonical)}`;
  const redditUrl = `https://www.reddit.com/submit?url=${encodeURIComponent(canonical)}&title=${encodeURIComponent(text)}`;
  const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonical)}`;

  const embedCode = `<iframe src="${embedUrl}" title="${calcTitle} — HomeMathPro" width="100%" height="${height}" style="border:1px solid #DFDAD0;border-radius:6px;max-width:100%;" loading="lazy"></iframe>\n<p style="font-size:12px;margin:6px 0 0;font-family:sans-serif;">Powered by <a href="${canonical}" target="_blank" rel="noopener">HomeMathPro</a></p>`;

  return `<aside class="share-embed-card" data-share-embed aria-label="Share and embed this calculator">
    <div class="share-embed-header">
      <h3>Share &amp; Embed This Calculator</h3>
      <span class="panel-meta">Free iframe widget · No API key</span>
    </div>
    <div class="share-embed-grid">
      <div>
        <p style="font-size: 0.9rem; margin-bottom: 0.75rem;">Send your live calculation to a partner, contractor, or community forum:</p>
        <div class="share-actions">
          <button type="button" class="btn btn-primary btn-sm" data-copy-link>Copy Result Link</button>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(xUrl)}" target="_blank" rel="noopener noreferrer" data-share-network="x">Share on X</a>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(redditUrl)}" target="_blank" rel="noopener noreferrer" data-share-network="reddit">Share on Reddit</a>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(fbUrl)}" target="_blank" rel="noopener noreferrer" data-share-network="facebook">Share on Facebook</a>
        </div>
        <div class="toast-status" data-share-toast role="status" aria-live="polite" style="margin-top: 0.55rem;"></div>
      </div>
      <div class="embed-code-wrap">
        <label class="embed-code-label" for="embed-code-field">Embed on Your Blog or Guide (<code>?embed=1</code> clean mode)</label>
        <textarea id="embed-code-field" class="embed-code-box" data-embed-code readonly rows="3" aria-label="HTML iframe embed code">${escapeHtml(embedCode)}</textarea>
        <div class="embed-code-footer">
          <button type="button" class="btn btn-sage btn-sm" data-copy-embed>Copy &lt;iframe&gt; Embed Code</button>
          <span class="field-hint">Includes responsive width &amp; attribution link</span>
        </div>
      </div>
    </div>
  </aside>`;
}

export function renderFaqSection(faqs, heading = 'Frequently Asked Questions') {
  const items = faqs
    .map(
      (f, idx) => `
    <details class="faq-item"${idx === 0 ? ' open' : ''}>
      <summary>${escapeHtml(f.q)}</summary>
      <p>${escapeHtml(f.a)}</p>
    </details>`
    )
    .join('');

  return `<section class="section">
    <h2>${escapeHtml(heading)}</h2>
    <div class="faq-list">${items}</div>
  </section>`;
}

export function renderAffiliateSection(kind, config, helpers, contextState = null) {
  const m = config.monetization || {};
  const tag = m.amazonAffiliateTag || '';
  const stateQuery = contextState ? `?state=${encodeURIComponent(contextState.abbr)}` : '';
  const solarHref = m.affiliateSolarUrl || helpers.url(`/calculators/solar-payback-calculator/${stateQuery}`);
  const solarIsExternal = Boolean(m.affiliateSolarUrl);
  const insuranceHref = m.affiliateInsuranceUrl || 'https://www.policygenius.com/auto-insurance/';

  const sets = {
    ev: {
      title: 'Recommended Home EV Charging & Ownership Gear',
      cards: [
        {
          kicker: 'Level 2 Home Charger',
          title: 'ChargePoint Home Flex (50A)',
          desc: 'UL-listed NEMA 14-50 or hardwired 48A charger with utility time-of-use scheduling for overnight off-peak savings.',
          cta: 'Check Price on Amazon',
          href: amazonSearchUrl('ChargePoint Home Flex Level 2 EV Charger', tag),
          partner: 'amazon',
          item: 'chargepoint_home_flex',
          external: true,
        },
        {
          kicker: 'Best Value 48A Charger',
          title: 'Emporia Classic Level 2 EV Charger',
          desc: 'ENERGY STAR certified 48A smart charger that pairs with rooftop solar excess power and utility rate plans.',
          cta: 'View Emporia Charger',
          href: amazonSearchUrl('Emporia Level 2 EV Charger 48A', tag),
          partner: 'amazon',
          item: 'emporia_level2_charger',
          external: true,
        },
        {
          kicker: 'Lower Ownership Costs',
          title: contextState
            ? `Compare ${contextState.name} Solar & EV Insurance`
            : 'Compare EV Auto Insurance & Solar Quotes',
          desc: 'EV collision premiums vary widely by carrier; pairing home charging with solar locks in per-mile energy costs.',
          cta: solarIsExternal ? 'Get Solar & Energy Quotes' : 'Model Solar Payback',
          href: solarHref,
          partner: solarIsExternal ? 'solar_partner' : 'internal_solar',
          item: 'ev_solar_pairing',
          external: solarIsExternal,
          secondaryHref: insuranceHref,
          secondaryCta: 'Compare Auto Insurance',
        },
      ],
    },
    paint: {
      title: 'Pro-Grade Painting Supplies for Clean Lines',
      cards: [
        {
          kicker: 'Precision Trim',
          title: 'Purdy 2.5" Angled Sash Brush Kit',
          desc: 'Stiff nylon-polyester bristles cut sharp ceiling and baseboard lines without shedding or brush marks.',
          cta: 'Shop on Amazon',
          href: amazonSearchUrl('Purdy Clearcut Glide 2.5 angled sash paint brush', tag),
          partner: 'amazon',
          item: 'purdy_sash_brush',
          external: true,
        },
        {
          kicker: 'Zero Paint Bleed',
          title: 'FrogTape Multi-Surface Painter’s Tape',
          desc: 'PaintBlock edge technology seals against latex paint to prevent seepage along trim and textured drywall.',
          cta: 'Check Tape Multi-Pack',
          href: amazonSearchUrl('FrogTape Multi-Surface Painters Tape 60 yard', tag),
          partner: 'amazon',
          item: 'frogtape_multipack',
          external: true,
        },
        {
          kicker: 'Fast Room Pickup',
          title: 'Interior Paint & Primer Delivery',
          desc: 'Order custom-tinted interior paint, 9-inch microfiber roller covers, and canvas drop cloths for same-day pickup.',
          cta: 'Browse at Home Depot',
          href: homeDepotUrl('interior paint and primer', m.affiliateHomeDepotUrl),
          partner: 'homedepot',
          item: 'homedepot_paint',
          external: true,
        },
      ],
    },
    flooring: {
      title: 'Essential Flooring & Tile Installation Tools',
      cards: [
        {
          kicker: 'Accurate Room Sizing',
          title: 'Bosch GLM165 Laser Distance Measure',
          desc: 'Measure multi-room walls to ±1/16 inch accuracy in seconds before ordering flooring cartons.',
          cta: 'Check on Amazon',
          href: amazonSearchUrl('Bosch Blaze GLM165 laser distance measure', tag),
          partner: 'amazon',
          item: 'bosch_laser_measure',
          external: true,
        },
        {
          kicker: 'LVP & Laminate Kit',
          title: 'Heavy-Duty Pull Bar, Tapping Block & Spacers',
          desc: 'Protects click-lock tongue-and-groove joints while maintaining the required 1/4-inch perimeter expansion gap.',
          cta: 'Shop Install Kits',
          href: amazonSearchUrl('vinyl plank flooring installation kit pull bar tapping block', tag),
          partner: 'amazon',
          item: 'lvp_install_kit',
          external: true,
        },
        {
          kicker: 'Planks & Underlayment',
          title: 'Waterproof LVP, Porcelain Tile & Underlayment',
          desc: 'Compare price per sq ft and sq ft per carton across waterproof vinyl plank, hardwood, and porcelain tile.',
          cta: 'Shop Flooring Supplies',
          href: homeDepotUrl('waterproof vinyl plank flooring', m.affiliateHomeDepotUrl),
          partner: 'homedepot',
          item: 'homedepot_flooring',
          external: true,
        },
      ],
    },
    concrete: {
      title: 'Recommended Concrete Mixing & Finishing Gear',
      cards: [
        {
          kicker: 'Smooth Slab Finish',
          title: 'Marshalltown Magnesium Hand Float & Edger',
          desc: 'Opens slab pores cleanly after screeding without sealing bleed water beneath the top surface.',
          cta: 'View on Amazon',
          href: amazonSearchUrl('Marshalltown magnesium concrete hand float edger kit', tag),
          partner: 'amazon',
          item: 'marshalltown_float',
          external: true,
        },
        {
          kicker: 'Save Your Back',
          title: 'Portable Electric Drum Concrete Mixer (4–5 cu ft)',
          desc: 'Pays for itself on projects over 15–20 bags compared to hand-mixing in a wheelbarrow.',
          cta: 'Compare Mixers',
          href: amazonSearchUrl('portable electric concrete cement mixer', tag),
          partner: 'amazon',
          item: 'electric_concrete_mixer',
          external: true,
        },
        {
          kicker: 'Bags & Sonotubes',
          title: '60 lb & 80 lb Concrete Mix + Rebar',
          desc: 'Order pallet quantities of 4,000 PSI concrete mix, fiber mesh, and cardboard form tubes for jobsite delivery.',
          cta: 'Shop at Home Depot',
          href: homeDepotUrl('80 lb concrete mix', m.affiliateHomeDepotUrl),
          partner: 'homedepot',
          item: 'homedepot_concrete',
          external: true,
        },
      ],
    },
    ac: {
      title: 'High-Efficiency Cooling & Mini-Split Options',
      cards: [
        {
          kicker: 'Quiet Inverter Window AC',
          title: 'Midea U-Shaped Inverter Air Conditioner',
          desc: 'Variable-speed inverter compressor cuts summer electricity usage by up to 35% versus fixed-speed window units.',
          cta: 'Check Sizes on Amazon',
          href: amazonSearchUrl('Midea U Shaped Inverter Window Air Conditioner', tag),
          partner: 'amazon',
          item: 'midea_u_inverter_ac',
          external: true,
        },
        {
          kicker: 'DIY Ductless Cooling',
          title: 'MRCOOL DIY Mini-Split Heat Pump (12k–24k BTU)',
          desc: 'Pre-charged Quick Connect line sets allow high-SEER2 single-zone cooling and heating for garages or additions.',
          cta: 'Compare Mini-Splits',
          href: amazonSearchUrl('MRCOOL DIY mini split air conditioner heat pump', tag),
          partner: 'amazon',
          item: 'mrcool_minisplit',
          external: true,
        },
        {
          kicker: 'Smart Energy Savings',
          title: 'Ecobee Smart Thermostat Premium',
          desc: 'Room occupancy sensors balance hot bedrooms and cut central HVAC runtime during peak utility hours.',
          cta: 'Shop Smart Thermostats',
          href: homeDepotUrl('smart thermostat energy star', m.affiliateHomeDepotUrl),
          partner: 'homedepot',
          item: 'homedepot_thermostat',
          external: true,
        },
      ],
    },
    solar: {
      title: 'Solar Planning, Quotes & Energy Monitoring',
      cards: [
        {
          kicker: 'Compare Vetted Installers',
          title: 'Get Side-by-Side Local Solar Quotes',
          desc: 'Homeowners who compare at least 3 NABCEP-certified installer bids routinely save 10–20% per watt installed.',
          cta: 'Compare Solar Quotes',
          href: m.affiliateSolarUrl || 'https://www.energysage.com/',
          partner: 'solar_partner',
          item: 'solar_quotes_compare',
          external: true,
        },
        {
          kicker: 'Circuit-Level Tracking',
          title: 'Emporia Vue Gen 3 Home Energy Monitor',
          desc: 'Measures real-time solar generation vs. HVAC, EV charger, and dryer loads inside your main breaker panel.',
          cta: 'View on Amazon',
          href: amazonSearchUrl('Emporia Vue Gen 3 Smart Home Energy Monitor', tag),
          partner: 'amazon',
          item: 'emporia_vue_gen3',
          external: true,
        },
        {
          kicker: 'Maximize Self-Consumption',
          title: 'Pair Solar With an EV Cost Model',
          desc: 'Charging an electric vehicle from daytime rooftop solar can drop effective fuel costs under 3¢ per mile.',
          cta: 'Open 50-State EV Calculator',
          href: helpers.url('/'),
          partner: 'internal_ev',
          item: 'solar_to_ev_calc',
          external: false,
        },
      ],
    },
  };

  const block = sets[kind] || sets.ev;
  const cardsHtml = block.cards
    .map((c) => {
      const rel = c.external ? ' target="_blank" rel="noopener noreferrer sponsored"' : '';
      const secondary = c.secondaryHref
        ? ` <a class="btn btn-secondary btn-sm" href="${escapeHtml(c.secondaryHref)}" target="_blank" rel="noopener noreferrer sponsored" data-affiliate-partner="insurance_partner" data-affiliate-item="ev_auto_insurance">${escapeHtml(c.secondaryCta)}</a>`
        : '';
      return `<article class="affiliate-card">
        <div>
          <div class="affiliate-tag">${escapeHtml(c.kicker)}</div>
          <h4>${escapeHtml(c.title)}</h4>
          <p>${escapeHtml(c.desc)}</p>
        </div>
        <div>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(c.href)}"${rel} data-affiliate-partner="${escapeHtml(c.partner)}" data-affiliate-item="${escapeHtml(c.item)}">${escapeHtml(c.cta)}</a>${secondary}
        </div>
      </article>`;
    })
    .join('');

  return `<aside class="affiliate-section" aria-label="Recommended homeowner products">
    <div class="affiliate-header">
      <h3>${escapeHtml(block.title)}</h3>
      <span class="ftc-note">Affiliate disclosure: We may earn a commission on qualifying links. <a href="${helpers.url('/affiliate-disclosure/')}">Learn more</a></span>
    </div>
    <div class="affiliate-grid">${cardsHtml}</div>
  </aside>`;
}

export function renderEvWorkspace({ states, presets, defaultState, helpers }) {
  const defaultPreset = presets[0];
  const initialRes = calculateEvVsGas({
    annualMiles: 12000,
    evMiPerKwh: defaultPreset.evMiPerKwh,
    gasMpg: defaultPreset.gasMpg,
    elecCentsKwh: defaultState.elecCentsKwh,
    publicCentsKwh: 45,
    homeChargingPct: 85,
    gasDollarGal: defaultState.gasDollarGal,
    priceDelta: defaultPreset.priceDelta,
    chargerInstallCost: defaultPreset.chargerInstallCost,
    annualMaintSavings: defaultPreset.annualMaintSavings,
    gridCo2LbsPerKwh: defaultState.gridCo2LbsPerKwh,
  });

  const stateOptions = states
    .map(
      (s) =>
        `<option value="${s.abbr}" data-elec="${s.elecCentsKwh}" data-gas="${s.gasDollarGal}" data-sun="${s.peakSunHours}" data-co2="${s.gridCo2LbsPerKwh}" data-slug="${s.slug}" data-tip="${escapeHtml(s.evTip)}"${s.abbr === defaultState.abbr ? ' selected' : ''}>${escapeHtml(s.name)} (${s.elecCentsKwh}¢/kWh · $${s.gasDollarGal.toFixed(2)}/gal)</option>`
    )
    .join('\n');

  const presetButtons = presets
    .map(
      (p, idx) =>
        `<button type="button" class="preset-btn${idx === 0 ? ' active' : ''}" aria-pressed="${idx === 0 ? 'true' : 'false'}" data-preset-id="${p.id}" data-ev-eff="${p.evMiPerKwh}" data-gas-mpg="${p.gasMpg}" data-price-delta="${p.priceDelta}" data-maint="${p.annualMaintSavings}" data-charger="${p.chargerInstallCost}">${escapeHtml(p.label)}</button>`
    )
    .join('\n');

  const breakEvenLabel =
    initialRes.breakEvenYears === 0
      ? 'Day 1 (Immediate)'
      : initialRes.breakEvenYears !== null && initialRes.breakEvenYears <= 15
      ? `Year ${initialRes.breakEvenYears.toFixed(1)}`
      : 'Beyond 10 yrs';

  return `<section class="calc-workspace" data-calc="ev-vs-gas" data-default-state="${defaultState.abbr}" data-default-preset="${defaultPreset.id}">
    <div class="panel">
      <div class="panel-header">
        <h2>Vehicle &amp; Energy Inputs</h2>
        <span class="panel-meta">2026 EIA / AAA Baselines</span>
      </div>

      <div class="field field-full" style="margin-bottom: 1rem;">
        <label for="ev-state">US State / District <span class="field-hint">Auto-loads 2026 rates</span></label>
        <select id="ev-state" name="state">${stateOptions}</select>
      </div>

      <div style="margin-bottom: 0.45rem; font-size: 0.875rem; font-weight: 600;">Vehicle Matchup Preset</div>
      <div class="preset-group" role="group" aria-label="Vehicle presets">
        ${presetButtons}
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="ev-miles">Annual Miles Driven</label>
          <input id="ev-miles" type="number" value="12000" min="1000" max="100000" step="500" />
        </div>
        <div class="field">
          <label for="ev-home-pct">Home Charging Share <span class="field-hint" id="ev-home-pct-label">85% home</span></label>
          <input id="ev-home-pct" type="range" value="85" min="0" max="100" step="5" />
        </div>
        <div class="field">
          <label for="ev-elec">Home Electricity (¢/kWh)</label>
          <input id="ev-elec" type="number" value="${defaultState.elecCentsKwh}" min="4" max="75" step="0.1" />
        </div>
        <div class="field">
          <label for="ev-gas">Regular Gas ($/gal)</label>
          <input id="ev-gas" type="number" value="${defaultState.gasDollarGal.toFixed(2)}" min="1.5" max="9" step="0.01" />
        </div>
        <div class="field">
          <label for="ev-eff">EV Efficiency (mi/kWh)</label>
          <input id="ev-eff" type="number" value="${defaultPreset.evMiPerKwh}" min="1.2" max="6.5" step="0.1" />
        </div>
        <div class="field">
          <label for="ev-mpg">Gas Vehicle MPG</label>
          <input id="ev-mpg" type="number" value="${defaultPreset.gasMpg}" min="8" max="80" step="1" />
        </div>
        <div class="field">
          <label for="ev-price-delta">Purchase Price Delta ($ EV − Gas)</label>
          <input id="ev-price-delta" type="number" value="${defaultPreset.priceDelta}" min="-30000" max="60000" step="250" />
        </div>
        <div class="field">
          <label for="ev-charger">Level 2 Charger + Install ($)</label>
          <input id="ev-charger" type="number" value="${defaultPreset.chargerInstallCost}" min="0" max="10000" step="100" />
        </div>
        <div class="field">
          <label for="ev-maint">Annual Maintenance Savings ($/yr)</label>
          <input id="ev-maint" type="number" value="${defaultPreset.annualMaintSavings}" min="0" max="3000" step="25" />
        </div>
        <div class="field">
          <label for="ev-public">Public Fast Charging (¢/kWh)</label>
          <input id="ev-public" type="number" value="45" min="10" max="95" step="1" />
        </div>
      </div>

      <div class="callout-tip" id="ev-state-tip">
        <strong>${escapeHtml(defaultState.name)} Insight:</strong> ${escapeHtml(defaultState.evTip)}
      </div>

      <div class="btn-row">
        <button type="button" class="btn btn-primary" id="ev-share-btn">Copy Shareable Link</button>
        <button type="button" class="btn btn-secondary" id="ev-print-btn">Print Summary</button>
      </div>
      <div class="toast-status" id="ev-toast" role="status" aria-live="polite"></div>
    </div>

    <div class="panel panel-sticky">
      <div class="panel-header">
        <h2>True Cost &amp; Payback Results</h2>
        <span class="panel-meta">10-Year Horizon</span>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card highlight-sage">
          <div class="kpi-label">Annual Fuel Savings</div>
          <div class="kpi-value" id="out-fuel-savings-yr">${initialRes.annualFuelSavings >= 0 ? '+' : ''}${fmtCurrency(initialRes.annualFuelSavings)}/yr</div>
          <div class="kpi-sub">EV <span class="mono" id="out-ev-fuel-yr">${fmtCurrency(initialRes.annualEvFuelCost)}</span> vs Gas <span class="mono" id="out-gas-fuel-yr">${fmtCurrency(initialRes.annualGasFuelCost)}</span></div>
        </div>
        <div class="kpi-card highlight-sage">
          <div class="kpi-label">10-Year Net EV Savings</div>
          <div class="kpi-value" id="out-10yr-net">${initialRes.tenYearNetSavings >= 0 ? '+' : ''}${fmtCurrency(initialRes.tenYearNetSavings)}</div>
          <div class="kpi-sub">5-Year Net: <span class="mono" id="out-5yr-net">${initialRes.fiveYearNetSavings >= 0 ? '+' : ''}${fmtCurrency(initialRes.fiveYearNetSavings)}</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Break-Even Payback</div>
          <div class="kpi-value" id="out-breakeven">${breakEvenLabel}</div>
          <div class="kpi-sub">Upfront + Charger: <span class="mono" id="out-upfront-delta">${fmtCurrency(initialRes.upfrontDelta)}</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">10-Year CO₂ Avoided</div>
          <div class="kpi-value" id="out-co2-10yr">${initialRes.tenYearCo2SavedMetricTons.toFixed(1)} t</div>
          <div class="kpi-sub" id="out-co2-yr">${fmtNumber(initialRes.annualCo2SavedLbs)} lbs CO₂/yr saved</div>
        </div>
      </div>

      <div class="chart-box" id="ev-chart">
        ${renderEvCrossoverSvg(initialRes)}
      </div>

      <ul class="data-list">
        <li><span>EV Energy Cost per 100 Miles</span><strong id="out-cost-100-ev">${fmtCurrency(initialRes.costPer100MilesEv, 2)}</strong></li>
        <li><span>Gasoline Cost per 100 Miles</span><strong id="out-cost-100-gas">${fmtCurrency(initialRes.costPer100MilesGas, 2)}</strong></li>
        <li><span>Blended EV Charging Rate</span><strong id="out-blended-rate">${initialRes.blendedElecCentsKwh.toFixed(1)}¢/kWh</strong></li>
        <li><span>Annual Electricity Used</span><strong id="out-annual-kwh">${fmtNumber(initialRes.annualKwh)} kWh</strong></li>
        <li><span>Annual Gasoline Burned</span><strong id="out-annual-gal">${fmtNumber(initialRes.annualGallons)} gal</strong></li>
      </ul>
    </div>
  </section>`;
}

export function renderLayout({
  title,
  description,
  routePath,
  activeNav = '',
  robots = 'index, follow',
  schemas = [],
  bodyHtml,
  config,
  helpers,
  includeAppScript = true,
}) {
  const canonical = helpers.absUrl(routePath);
  const ogImage = helpers.absUrl('/assets/og-image.png');
  const gscMeta = config.tracking?.gscVerification
    ? `<meta name="google-site-verification" content="${escapeHtml(config.tracking.gscVerification)}" />`
    : '';

  const publicRuntimeConfig = {
    basePath: helpers.basePath,
    siteOrigin: helpers.origin,
    tracking: {
      ga4MeasurementId: config.tracking?.ga4MeasurementId || '',
      clarityProjectId: config.tracking?.clarityProjectId || '',
      goatcounterSite: config.tracking?.goatcounterSite || '',
      gscVerification: Boolean(config.tracking?.gscVerification),
    },
    monetization: {
      adsensePublisherId: config.monetization?.adsensePublisherId || '',
      amazonAffiliateTag: config.monetization?.amazonAffiliateTag || '',
      hasSolarUrl: Boolean(config.monetization?.affiliateSolarUrl),
      hasInsuranceUrl: Boolean(config.monetization?.affiliateInsuranceUrl),
      hasHomeDepotUrl: Boolean(config.monetization?.affiliateHomeDepotUrl),
      hasProCheckoutUrl: Boolean(config.monetization?.proCheckoutUrl),
    },
  };

  const schemaScripts = schemas
    .map(
      (s) =>
        `<script type="application/ld+json">${JSON.stringify(s).replace(/</g, '\\u003c')}</script>`
    )
    .join('\n  ');

  const navItems = [
    { key: 'ev', label: 'EV vs. Gas', path: '/' },
    { key: 'solar', label: 'Solar Payback', path: '/calculators/solar-payback-calculator/' },
    { key: 'paint', label: 'Paint', path: '/calculators/paint-calculator/' },
    { key: 'flooring', label: 'Flooring', path: '/calculators/flooring-tile-calculator/' },
    { key: 'concrete', label: 'Concrete', path: '/calculators/concrete-calculator/' },
    { key: 'ac', label: 'AC BTU', path: '/calculators/ac-btu-calculator/' },
  ];

  const navLinksHtml = navItems
    .map(
      (item) =>
        `<a href="${helpers.url(item.path)}"${activeNav === item.key ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="${escapeHtml(robots)}" />
  <meta name="theme-color" content="#1F2933" />
  ${gscMeta}
  ${config.monetization?.adsensePublisherId ? `<meta name="google-adsense-account" content="${escapeHtml(config.monetization.adsensePublisherId)}" />` : ''}
  <link rel="canonical" href="${escapeHtml(canonical)}" />
  <link rel="icon" type="image/svg+xml" href="${helpers.url('/assets/favicon.svg')}" />
  <link rel="manifest" href="${helpers.url('/manifest.webmanifest')}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${escapeHtml(config.siteName)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escapeHtml(title)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Source+Sans+3:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" />
  <link rel="stylesheet" href="${helpers.url('/assets/styles/main.css')}" />
  <script>window.__HOMEMATH_CONFIG__ = ${JSON.stringify(publicRuntimeConfig).replace(/</g, '\\u003c')};</script>
  <script src="${helpers.url('/assets/js/monetization.js')}"></script>
  ${schemaScripts}
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to calculator</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${helpers.url('/')}">
        <img class="brand-mark" src="${helpers.url('/assets/favicon.svg')}" alt="" width="28" height="28" />
        <span>HomeMathPro</span>
      </a>
      <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav class="site-nav" id="site-nav" aria-label="Primary navigation">
        ${navLinksHtml}
      </nav>
    </div>
  </header>

  <main id="main-content" class="container">
    ${bodyHtml}
    <div class="embed-attribution" role="contentinfo">
      <span>Powered by <a href="${escapeHtml(canonical)}" target="_blank" rel="noopener">HomeMathPro</a> · 2026 US Homeowner Calculators</span>
      <a href="${escapeHtml(canonical)}" target="_blank" rel="noopener">Open Full Calculator &amp; 50-State Data &rarr;</a>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col">
          <a class="brand" href="${helpers.url('/')}" style="margin-bottom: 0.65rem;">
            <img class="brand-mark" src="${helpers.url('/assets/favicon.svg')}" alt="" width="24" height="24" />
            <span>HomeMathPro</span>
          </a>
          <p style="font-size: 0.88rem; margin-bottom: 0.5rem;">Independent US homeowner calculators for EV ownership, rooftop solar payback, HVAC sizing, and residential DIY material takeoff.</p>
          <p style="font-size: 0.82rem; color: var(--ink-muted); margin-bottom: 0;">Calculations run 100% locally in your browser. Verify structural, electrical, and utility figures with licensed professionals.</p>
        </div>
        <div class="footer-col">
          <h3>Calculators</h3>
          <ul>
            <li><a href="${helpers.url('/')}">EV vs. Gas Payback (50 States)</a></li>
            <li><a href="${helpers.url('/calculators/solar-payback-calculator/')}">Solar Payback Calculator</a></li>
            <li><a href="${helpers.url('/calculators/paint-calculator/')}">Interior Paint Calculator</a></li>
            <li><a href="${helpers.url('/calculators/flooring-tile-calculator/')}">Flooring &amp; Tile Calculator</a></li>
            <li><a href="${helpers.url('/calculators/concrete-calculator/')}">Concrete Bag &amp; Yard Calculator</a></li>
            <li><a href="${helpers.url('/calculators/ac-btu-calculator/')}">AC BTU &amp; Tonnage Calculator</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3>Top State EV Guides</h3>
          <ul>
            <li><a href="${helpers.url('/ev-vs-gas/california/')}">California EV vs. Gas</a></li>
            <li><a href="${helpers.url('/ev-vs-gas/texas/')}">Texas EV vs. Gas</a></li>
            <li><a href="${helpers.url('/ev-vs-gas/florida/')}">Florida EV vs. Gas</a></li>
            <li><a href="${helpers.url('/ev-vs-gas/new-york/')}">New York EV vs. Gas</a></li>
            <li><a href="${helpers.url('/ev-vs-gas/washington/')}">Washington EV vs. Gas</a></li>
            <li><a href="${helpers.url('/ev-vs-gas/massachusetts/')}">Massachusetts EV vs. Gas</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3>Trust &amp; Legal</h3>
          <ul>
            <li><a href="${helpers.url('/about/')}">About &amp; Methodology</a></li>
            <li><a href="${helpers.url('/privacy-policy/')}">Privacy Policy</a></li>
            <li><a href="${helpers.url('/terms/')}">Terms of Use</a></li>
            <li><a href="${helpers.url('/affiliate-disclosure/')}">Affiliate Disclosure</a></li>
            <li><a href="${helpers.url('/contact/')}">Contact</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; ${config.dataYear || 2026} HomeMathPro. Built for US homeowners.</span>
        <span><a href="${helpers.url('/privacy-policy/')}" style="color: inherit;">Privacy &amp; Cookie Settings</a></span>
      </div>
    </div>
  </footer>

  <div class="consent-banner" id="hmp-consent-banner" role="dialog" aria-label="Privacy and analytics preferences" hidden>
    <p>HomeMathPro runs all calculations locally in your browser. With your permission, we use cookies for analytics and relevant ads to keep these tools free. <a href="${helpers.url('/privacy-policy/')}">Privacy Policy</a></p>
    <div class="consent-actions">
      <button type="button" class="btn btn-secondary btn-sm" id="hmp-consent-decline">Essential Only</button>
      <button type="button" class="btn btn-primary btn-sm" id="hmp-consent-accept">Accept Analytics &amp; Ads</button>
    </div>
  </div>

  ${includeAppScript ? `<script type="module" src="${helpers.url('/assets/js/app.js')}"></script>` : ''}
</body>
</html>`;
}
