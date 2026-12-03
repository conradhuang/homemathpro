import {
  calculatePaint,
  calculateFlooring,
  calculateConcrete,
  calculateAcBtu,
  calculateSolarPayback,
  renderSolarCashflowSvg,
  fmtCurrency,
  fmtNumber,
} from '../src/data/calculators.mjs';
import {
  escapeHtml,
  renderAdSlot,
  renderAffiliateSection,
  renderBreadcrumbs,
  renderFaqSection,
  renderQuickFacts,
  renderShareEmbedCard,
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildHowToSchema,
  buildSoftwareAppSchema,
  renderLayout,
} from './templates.mjs';

export function buildPaintPage({ config, helpers }) {
  const routePath = '/calculators/paint-calculator/';
  const initial = calculatePaint({
    lengthFt: 14,
    widthFt: 12,
    wallHeightFt: 9,
    coats: 2,
    doors: 2,
    windows: 2,
    includeCeiling: false,
    includePrimer: true,
    coverageSqFtPerGal: 350,
    pricePerGal: 42,
  });

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Paint Calculator', path: routePath },
  ];

  const faqs = [
    {
      q: 'How many square feet does 1 gallon of interior paint cover?',
      a: 'Most quality latex interior wall paints cover 350 to 400 square feet per gallon on smooth, primed drywall. Textured walls (orange peel or knockdown), raw drywall, or stark color changes typically drop real-world coverage to 250–300 sq ft per gallon.',
    },
    {
      q: 'Do I really need two coats of paint if the can says Paint + Primer in One?',
      a: 'Yes. "Paint and primer in one" simply means higher-solids paint, not a true stain-blocking primer. Two full coats are almost always required for uniform sheen, washability, and true color depth—especially when covering dark walls or patches.',
    },
    {
      q: 'How much area should I subtract for standard interior doors and windows?',
      a: 'Standard residential estimating deducts 21 square feet per interior door (3 ft × 7 ft) and 15 square feet per typical window (3 ft × 5 ft). If you are painting accent trims or deep casements, keep a quart of semi-gloss trim enamel separate.',
    },
    {
      q: 'When is a separate coat of primer necessary before painting?',
      a: 'Use a dedicated primer when painting new drywall mud, glossy oil-based surfaces, dark-to-light color transitions, or rooms with smoke, grease, or water stains. Dedicated primer costs roughly $25–$30 per gallon—less than premium topcoat paint.',
    },
    {
      q: 'Should I round up or buy quarts for leftover fractional gallons?',
      a: 'If your exact need is 1.1 to 1.25 gallons, buying 1 gallon plus 1 quart saves money and prevents waste. Above 1.35 gallons, buying 2 full gallons is usually cheaper per ounce and gives you matching touch-up paint for scuffs.',
    },
  ];

  const howTo = buildHowToSchema({
    name: 'How to Calculate Interior Paint Gallons & Primer Needed',
    description:
      'Calculate exact interior wall paint gallons, primer, painter tape, and hardware store supplies from room dimensions.',
    steps: [
      {
        name: 'Measure room length, width, and wall height',
        text: 'Enter room length, width, and ceiling height in feet to calculate gross wall perimeter area.',
      },
      {
        name: 'Count doors, windows, and finish coats',
        text: 'Enter standard interior doors (21 sq ft deduction each), windows (15 sq ft deduction each), and choose 1, 2, or 3 finish coats.',
      },
      {
        name: 'Select ceiling paint and dedicated primer options',
        text: 'Toggle ceiling coverage and dedicated drywall primer (300 sq ft/gal) plus your paint price per gallon.',
      },
      {
        name: 'Print your hardware store shopping checklist',
        text: 'Review exact rounded gallons, tape rolls, microfiber rollers, and drop cloths, then print the checklist.',
      },
    ],
  });

  const quickFacts = renderQuickFacts({
    heading: '2026 Quick Facts: Interior Paint Estimating',
    badge: 'Standard DIY Paint Rules',
    facts: [
      {
        label: 'Standard Coverage',
        text: '1 gallon of interior latex paint covers 350–400 sq ft on smooth primed drywall (250–300 sq ft on textured walls).',
      },
      {
        label: 'Opening Deductions',
        text: 'Subtract 21 sq ft per standard interior door (3×7 ft) and 15 sq ft per standard window (3×5 ft).',
      },
      {
        label: 'Typical 14×12 Bedroom (9 ft Walls)',
        text: 'Needs 396 net sq ft per coat → 792 sq ft for 2 coats → buy 3 gallons of wall paint + 2 gallons of primer.',
      },
      {
        label: '2026 Material Cost',
        text: 'Quality interior wall paint averages $38–$55/gal; dedicated drywall primer averages $25–$32/gal.',
      },
    ],
  });

  const title = 'Interior Paint Calculator & Supply Checklist | HomeMathPro';
  const description =
    'Calculate exact paint gallons, primer needed, wall and ceiling square footage, and estimated project cost—plus a printable Home Depot & Lowe’s supply checklist.';

  const bodyHtml = `
    ${renderBreadcrumbs(breadcrumbs, helpers)}
    <header class="page-hero compact">
      <div class="eyebrow">Homeowner DIY Material Takeoff</div>
      <h1>Interior Paint Calculator &amp; Supply Checklist</h1>
      <p class="lead">Enter your room dimensions, ceiling height, and openings to calculate exact gallons of wall paint, primer, painter’s tape, and a printable hardware store shopping list.</p>
    </header>

    ${quickFacts}

    <section class="calc-workspace" data-calc="paint">
      <div class="panel">
        <div class="panel-header">
          <h2>Room Dimensions &amp; Coats</h2>
          <span class="panel-meta">350 sq ft/gal standard</span>
        </div>
        <div class="form-grid">
          <div class="field">
            <label for="paint-len">Room Length (ft)</label>
            <input id="paint-len" type="number" value="14" min="1" max="200" step="0.5" />
          </div>
          <div class="field">
            <label for="paint-wid">Room Width (ft)</label>
            <input id="paint-wid" type="number" value="12" min="1" max="200" step="0.5" />
          </div>
          <div class="field">
            <label for="paint-height">Wall Height (ft)</label>
            <input id="paint-height" type="number" value="9" min="5" max="30" step="0.5" />
          </div>
          <div class="field">
            <label for="paint-coats">Number of Coats</label>
            <select id="paint-coats">
              <option value="1">1 Coat (Same-Color Refresh)</option>
              <option value="2" selected>2 Coats (Recommended Standard)</option>
              <option value="3">3 Coats (Drastic Color Change)</option>
            </select>
          </div>
          <div class="field">
            <label for="paint-doors">Doors (−21 sq ft each)</label>
            <input id="paint-doors" type="number" value="2" min="0" max="20" step="1" />
          </div>
          <div class="field">
            <label for="paint-windows">Windows (−15 sq ft each)</label>
            <input id="paint-windows" type="number" value="2" min="0" max="30" step="1" />
          </div>
          <div class="field">
            <label for="paint-coverage">Coverage (sq ft / gal)</label>
            <input id="paint-coverage" type="number" value="350" min="150" max="500" step="10" />
          </div>
          <div class="field">
            <label for="paint-price">Paint Price ($ / gal)</label>
            <input id="paint-price" type="number" value="42" min="10" max="150" step="1" />
          </div>
          <div class="field field-full">
            <div class="toggle-row">
              <label class="checkbox-label">
                <input id="paint-ceiling" type="checkbox" />
                Include Ceiling Area
              </label>
              <label class="checkbox-label">
                <input id="paint-primer" type="checkbox" checked />
                Add Dedicated Primer Coat
              </label>
            </div>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="paint-print-btn">Print Paint Shopping Checklist</button>
        </div>
      </div>

      <div class="panel panel-sticky">
        <div class="panel-header">
          <h2>Paint &amp; Budget Estimate</h2>
          <span class="panel-meta">Rounded to purchase units</span>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight-sage">
            <div class="kpi-label">Wall Paint Needed</div>
            <div class="kpi-value" id="out-paint-gal">${initial.paintGallons} gal</div>
            <div class="kpi-sub"><span class="mono" id="out-paint-exact">${initial.exactPaintGallons.toFixed(2)} exact gal</span></div>
          </div>
          <div class="kpi-card highlight-accent">
            <div class="kpi-label">Est. Total Project Cost</div>
            <div class="kpi-value" id="out-paint-cost">${fmtCurrency(initial.totalCost)}</div>
            <div class="kpi-sub">Paint + Primer + Supplies</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Coverage Area</div>
            <div class="kpi-value" id="out-paint-area">${fmtNumber(initial.totalPaintSqFt)} sq ft</div>
            <div class="kpi-sub">Across all coats</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Primer Needed</div>
            <div class="kpi-value" id="out-paint-primer">${initial.primerGallons} gal</div>
            <div class="kpi-sub">300 sq ft/gal primer yield</div>
          </div>
        </div>

        <ul class="data-list">
          <li><span>Net Wall Area (1 Coat)</span><strong id="out-wall-net">${fmtNumber(initial.netWallSqFt)} sq ft</strong></li>
          <li><span>Door &amp; Window Deductions</span><strong id="out-deductions">-${fmtNumber(initial.deductionsSqFt)} sq ft</strong></li>
          <li><span>Ceiling Area Included</span><strong id="out-ceiling-area">${fmtNumber(initial.ceilingSqFt)} sq ft</strong></li>
          <li><span>Paint Cost</span><strong id="out-paint-only-cost">${fmtCurrency(initial.paintCost)}</strong></li>
          <li><span>Primer Cost ($28/gal est.)</span><strong id="out-primer-only-cost">${fmtCurrency(initial.primerCost)}</strong></li>
          <li><span>Rollers, Tape &amp; Drop Cloths</span><strong id="out-supplies-cost">${fmtCurrency(initial.suppliesCost)}</strong></li>
        </ul>

        <h3 style="margin-top: 1.35rem;">Home Depot / Lowe’s Supply Checklist</h3>
        <ul class="checklist">
          <li><label class="checkbox-label"><input type="checkbox" /> Interior Wall Paint (Eggshell / Satin)</label><strong class="mono" id="chk-paint-qty">${initial.paintGallons} gallons</strong></li>
          <li><label class="checkbox-label"><input type="checkbox" /> Dedicated Drywall / Stain Primer</label><strong class="mono" id="chk-primer-qty">${initial.primerGallons} gallons</strong></li>
          <li><label class="checkbox-label"><input type="checkbox" /> Painter’s Tape (1.5"–1.88" width)</label><strong class="mono" id="chk-tape-qty">${initial.tapeRolls} rolls (60 yd)</strong></li>
          <li><label class="checkbox-label"><input type="checkbox" /> 9" Microfiber Roller Covers</label><strong class="mono" id="chk-roller-qty">${initial.rollerCovers} covers (9", 3/8" nap)</strong></li>
          <li><label class="checkbox-label"><input type="checkbox" /> Canvas Drop Cloths</label><strong class="mono" id="chk-cloth-qty">${initial.dropCloths} cloths (9×12 ft)</strong></li>
          <li><label class="checkbox-label"><input type="checkbox" /> 2.5" Angled Sash Brush + Paint Tray &amp; Liners</label><strong class="mono">1 kit</strong></li>
        </ul>
      </div>
    </section>

    ${renderShareEmbedCard({
      calcTitle: 'Interior Paint Calculator & Supply Checklist',
      routePath,
      shareText: 'Free Interior Paint Calculator & printable supply checklist on HomeMathPro:',
      helpers,
      height: 780,
    })}

    ${renderAdSlot('paint-mid')}
    ${renderAffiliateSection('paint', config, helpers)}

    <section class="section">
      <div class="editorial-grid">
        <div class="prose">
          <h2>Paint Coverage Formula &amp; Worked Bedroom Example</h2>
          <p>Professional painters estimate interior wall paint by calculating room perimeter, multiplying by wall height, subtracting doors and windows, and multiplying by the number of finish coats:</p>
          <div class="formula-box">
            Net Wall Area = 2 × (Length + Width) × Height − (Doors × 21) − (Windows × 15)<br />
            Paint Gallons = ceil( (Net Wall Area + Ceiling Area) × Coats ÷ Coverage )
          </div>
          <h3>Worked Example: 14 ft × 12 ft Primary Bedroom (9 ft Ceilings)</h3>
          <ul>
            <li><strong>Gross wall area:</strong> 2 × (14 + 12) × 9 = <strong>468 sq ft</strong></li>
            <li><strong>Openings deducted:</strong> 2 doors (42 sq ft) + 2 windows (30 sq ft) = <strong>−72 sq ft</strong></li>
            <li><strong>Net wall area per coat:</strong> 468 − 72 = <strong>396 sq ft</strong></li>
            <li><strong>Two finish coats:</strong> 396 × 2 = <strong>792 sq ft</strong> ÷ 350 sq ft/gal = <strong>2.26 gallons → Buy 3 gallons</strong> (or 2 gallons + 1 quart if your walls are already smooth and lightly tinted).</li>
          </ul>
        </div>
        <div class="panel">
          <h3>Pro Buying Tips</h3>
          <ul class="data-list">
            <li><span>Flat / Matte Sheen</span><strong>Ceilings &amp; low-traffic bedrooms</strong></li>
            <li><span>Eggshell Sheen</span><strong>Living rooms &amp; hallways</strong></li>
            <li><span>Satin / Semi-Gloss</span><strong>Kitchens, baths &amp; baseboards</strong></li>
            <li><span>5-Gallon Bucket Savings</span><strong>Saves 15–20% over 4+ gallons</strong></li>
            <li><span>Box Your Paint</span><strong>Mix multiple cans in 1 bucket for color uniformity</strong></li>
          </ul>
        </div>
      </div>
    </section>

    ${renderFaqSection(faqs, 'Paint Calculator FAQs')}
  `;

  return {
    routePath,
    html: renderLayout({
      title,
      description,
      routePath,
      activeNav: 'paint',
      schemas: [
        buildBreadcrumbSchema(breadcrumbs, helpers),
        buildSoftwareAppSchema({ name: 'HomeMathPro Interior Paint Calculator', description, routePath }, helpers),
        howTo,
        buildFaqSchema(faqs),
      ],
      bodyHtml,
      config,
      helpers,
    }),
  };
}

export function buildFlooringPage({ config, helpers }) {
  const routePath = '/calculators/flooring-tile-calculator/';
  const initial = calculateFlooring({
    rooms: [
      { name: 'Living Room', lengthFt: 18, widthFt: 14 },
      { name: 'Hallway', lengthFt: 12, widthFt: 4 },
    ],
    sqFtPerBox: 20,
    wastePct: 10,
    pricePerSqFt: 3.75,
    includeUnderlayment: true,
    transitionCount: 2,
  });

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Flooring & Tile Calculator', path: routePath },
  ];

  const faqs = [
    {
      q: 'What waste factor should I add when ordering flooring or tile?',
      a: 'Use 10% for standard straight-lay LVP, laminate, or square tile in rectangular rooms. Step up to 15% for diagonal tile layouts, closets, or rooms with angles and islands, and 20% for herringbone or chevron patterns.',
    },
    {
      q: 'Why do flooring stores charge more than my exact room square footage?',
      a: 'Flooring and tile are sold strictly by full carton or box (commonly 15 to 24 sq ft per box). You must round your waste-adjusted square footage UP to the next full box so all planks come from the same dye lot.',
    },
    {
      q: 'Do I need separate underlayment under Luxury Vinyl Plank (LVP)?',
      a: 'Check the manufacturer’s spec sheet. Most rigid-core SPC/WPC vinyl planks include a pre-attached IXPE foam pad, so adding a second soft underlayment can void the warranty by stressing click-lock joints. Over concrete slabs, a 6-mil polyethylene vapor barrier is still recommended.',
    },
    {
      q: 'How many extra planks or tiles should I keep after installation?',
      a: 'Keep at least half to one full unopened carton in a climate-controlled closet. Flooring lines and ceramic dye lots are discontinued frequently, making future spot repairs impossible without matching attic stock.',
    },
    {
      q: 'How do I measure L-shaped or multi-room open floor plans?',
      a: 'Divide open spaces into clean rectangles (for example, Living Room + Dining Nook + Hallway) and enter each rectangle as its own row in this multi-room calculator.',
    },
  ];

  const howTo = buildHowToSchema({
    name: 'How to Calculate Flooring & Tile Boxes With Waste Factor',
    description:
      'Measure multiple rooms, apply a 10%–20% cut waste allowance, and calculate exact full cartons, underlayment rolls, and total material cost.',
    steps: [
      {
        name: 'Measure each room rectangle in feet',
        text: 'Enter length and width for every room or open-plan rectangle (use + Add Room for multi-room installs).',
      },
      {
        name: 'Select your layout waste percentage',
        text: 'Choose 10% for straight-lay planks or square tile, 15% for diagonal layouts and closets, or 20% for herringbone patterns.',
      },
      {
        name: 'Enter carton coverage and material price',
        text: 'Input square feet per box from the product spec sheet (typically 18–24 sq ft for LVP, 14–16 sq ft for porcelain tile), price per sq ft, underlayment, and transition strips.',
      },
      {
        name: 'Order full rounded cartons from the same dye lot',
        text: 'Review the rounded carton count and billed square footage, and keep one unopened box for future repairs.',
      },
    ],
  });

  const quickFacts = renderQuickFacts({
    heading: '2026 Quick Facts: Flooring & Tile Ordering',
    badge: 'LVP · Hardwood · Porcelain Rules',
    facts: [
      {
        label: 'Recommended Cut Waste Factor',
        text: 'Add 10% for straight-lay rooms, 15% for diagonal layouts or closets, and 20% for herringbone/chevron patterns.',
      },
      {
        label: 'Typical Carton Coverage',
        text: 'LVP runs 18–24 sq ft/box, engineered hardwood 20–25 sq ft/box, and 12"×24" porcelain tile 14–16 sq ft/box.',
      },
      {
        label: 'Full-Box Rounding Rule',
        text: 'A 300 sq ft multi-room layout with 10% waste (330 sq ft) requires 17 full 20-sq-ft boxes (340 sq ft billed).',
      },
      {
        label: 'Underlayment & Expansion Gap',
        text: 'Leave a 1/4-inch perimeter expansion gap for floating floors; use 100 sq ft rolls (+5% overlap) when underlayment is not pre-attached.',
      },
    ],
  });

  const title = 'Flooring & Tile Box Calculator (LVP, Hardwood, Ceramic) | HomeMathPro';
  const description =
    'Multi-room flooring and tile calculator for vinyl plank, hardwood, laminate, and porcelain tile. Compute exact boxes, 10%–20% waste factor, underlayment rolls, and total budget.';

  const bodyHtml = `
    ${renderBreadcrumbs(breadcrumbs, helpers)}
    <header class="page-hero compact">
      <div class="eyebrow">Homeowner DIY Material Takeoff</div>
      <h1>Flooring &amp; Tile Box Calculator</h1>
      <p class="lead">Measure one or multiple rooms, select your layout waste percentage (10% straight, 15% diagonal, 20% herringbone), and get exact full cartons, underlayment rolls, and installed material cost.</p>
    </header>

    ${quickFacts}

    <section class="calc-workspace" data-calc="flooring">
      <div class="panel">
        <div class="panel-header">
          <h2>Rooms &amp; Material Specs</h2>
          <button type="button" class="btn btn-secondary btn-sm" id="floor-add-room">+ Add Room</button>
        </div>

        <div class="room-rows" id="floor-rooms">
          <div class="room-row">
            <div class="field">
              <label>Room 1</label>
              <input type="text" data-room-name value="Living Room" />
            </div>
            <div class="field">
              <label>Length (ft)</label>
              <input type="number" data-room-len value="18" min="1" max="300" step="0.5" />
            </div>
            <div class="field">
              <label>Width (ft)</label>
              <input type="number" data-room-wid value="14" min="1" max="300" step="0.5" />
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-remove-room aria-label="Remove room">×</button>
          </div>
          <div class="room-row">
            <div class="field">
              <label>Room 2</label>
              <input type="text" data-room-name value="Hallway" />
            </div>
            <div class="field">
              <label>Length (ft)</label>
              <input type="number" data-room-len value="12" min="1" max="300" step="0.5" />
            </div>
            <div class="field">
              <label>Width (ft)</label>
              <input type="number" data-room-wid value="4" min="1" max="300" step="0.5" />
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-remove-room aria-label="Remove room">×</button>
          </div>
        </div>

        <div style="margin-bottom: 0.45rem; font-size: 0.875rem; font-weight: 600;">Cut &amp; Pattern Waste Factor</div>
        <div class="preset-group" role="group" aria-label="Waste percentage">
          <button type="button" class="preset-btn active" aria-pressed="true" data-waste="10">10% Standard Straight</button>
          <button type="button" class="preset-btn" aria-pressed="false" data-waste="15">15% Diagonal / Angled</button>
          <button type="button" class="preset-btn" aria-pressed="false" data-waste="20">20% Herringbone / Complex</button>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="floor-box-sqft">Sq Ft per Box / Carton</label>
            <input id="floor-box-sqft" type="number" value="20" min="4" max="100" step="0.5" />
          </div>
          <div class="field">
            <label for="floor-price">Flooring Cost ($ / sq ft)</label>
            <input id="floor-price" type="number" value="3.75" min="0.5" max="50" step="0.1" />
          </div>
          <div class="field">
            <label for="floor-transitions">Transition Strips / Thresholds ($28 ea)</label>
            <input id="floor-transitions" type="number" value="2" min="0" max="30" step="1" />
          </div>
          <div class="field" style="justify-content: flex-end;">
            <label class="checkbox-label" style="height: 42px;">
              <input id="floor-underlayment" type="checkbox" checked />
              Include Underlayment ($0.65/sq ft)
            </label>
          </div>
        </div>

        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="floor-print-btn">Print Material Takeoff</button>
        </div>
      </div>

      <div class="panel panel-sticky">
        <div class="panel-header">
          <h2>Flooring Order Summary</h2>
          <span class="panel-meta">Full carton rounding</span>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight-sage">
            <div class="kpi-label">Boxes / Cartons to Order</div>
            <div class="kpi-value" id="out-floor-boxes">${initial.boxesNeeded} boxes</div>
            <div class="kpi-sub"><span class="mono" id="out-floor-bought">${fmtNumber(initial.purchasedSqFt)} sq ft billed</span></div>
          </div>
          <div class="kpi-card highlight-accent">
            <div class="kpi-label">Total Material Budget</div>
            <div class="kpi-value" id="out-floor-cost">${fmtCurrency(initial.totalCost)}</div>
            <div class="kpi-sub">Flooring + Trim + Underlayment</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Total Area w/ Waste</div>
            <div class="kpi-value" id="out-floor-total-sqft">${fmtNumber(initial.totalSqFt, 1)} sq ft</div>
            <div class="kpi-sub">Includes cut overage</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Net Room Area</div>
            <div class="kpi-value" id="out-floor-net">${fmtNumber(initial.netSqFt, 1)} sq ft</div>
            <div class="kpi-sub">Measured floor footprint</div>
          </div>
        </div>

        <ul class="data-list">
          <li><span>Waste Allowance</span><strong id="out-floor-waste">${fmtNumber(initial.wasteSqFt, 1)} sq ft (10%)</strong></li>
          <li><span>Flooring Material Cost</span><strong id="out-floor-mat-cost">${fmtCurrency(initial.materialCost)}</strong></li>
          <li><span>Underlayment (100 sq ft rolls)</span><strong id="out-floor-under-cost">${fmtCurrency(initial.underlaymentCost)} (${initial.underlaymentRolls} rolls)</strong></li>
          <li><span>Transition Strips &amp; T-Moldings</span><strong id="out-floor-trans-cost">${fmtCurrency(initial.transitionCost)}</strong></li>
        </ul>
      </div>
    </section>

    ${renderShareEmbedCard({
      calcTitle: 'Flooring & Tile Box Calculator',
      routePath,
      shareText: 'Free Multi-Room Flooring & Tile Box Calculator (10%–20% waste factor) on HomeMathPro:',
      helpers,
      height: 780,
    })}

    ${renderAdSlot('flooring-mid')}
    ${renderAffiliateSection('flooring', config, helpers)}

    <section class="section">
      <div class="editorial-grid">
        <div class="prose">
          <h2>Flooring Calculation Formula &amp; Worked Multi-Room Example</h2>
          <div class="formula-box">
            Net Sq Ft = Σ (Room Length × Room Width)<br />
            Order Sq Ft = Net Sq Ft × (1 + Waste %)<br />
            Boxes Needed = ceil( Order Sq Ft ÷ Sq Ft per Box )
          </div>
          <h3>Worked Example: 18×14 Living Room + 12×4 Hallway (10% Waste)</h3>
          <ul>
            <li><strong>Net room area:</strong> (18 × 14) + (12 × 4) = 252 + 48 = <strong>300 sq ft</strong></li>
            <li><strong>10% straight-lay waste:</strong> 300 × 0.10 = <strong>30 sq ft</strong> → <strong>330 sq ft total</strong></li>
            <li><strong>Cartons needed (20 sq ft/box):</strong> 330 ÷ 20 = 16.5 → <strong>Order 17 boxes</strong> (340 sq ft billed).</li>
          </ul>
        </div>
        <div class="panel">
          <h3>Typical Carton Sizes</h3>
          <ul class="data-list">
            <li><span>Luxury Vinyl Plank (LVP)</span><strong>18–24 sq ft / box</strong></li>
            <li><span>Engineered Hardwood</span><strong>20–25 sq ft / box</strong></li>
            <li><span>12"×24" Porcelain Tile</span><strong>14–16 sq ft / box</strong></li>
            <li><span>Subway Wall Tile</span><strong>10–12.5 sq ft / box</strong></li>
            <li><span>Acclimation Window</span><strong>48–72 hrs before install</strong></li>
          </ul>
        </div>
      </div>
    </section>

    ${renderFaqSection(faqs, 'Flooring & Tile Calculator FAQs')}
  `;

  return {
    routePath,
    html: renderLayout({
      title,
      description,
      routePath,
      activeNav: 'flooring',
      schemas: [
        buildBreadcrumbSchema(breadcrumbs, helpers),
        buildSoftwareAppSchema({ name: 'HomeMathPro Flooring & Tile Calculator', description, routePath }, helpers),
        howTo,
        buildFaqSchema(faqs),
      ],
      bodyHtml,
      config,
      helpers,
    }),
  };
}

export function buildConcretePage({ config, helpers }) {
  const routePath = '/calculators/concrete-calculator/';
  const initial = calculateConcrete({
    mode: 'slab',
    lengthFt: 12,
    widthFt: 10,
    thicknessIn: 4,
    diameterIn: 10,
    depthFt: 3,
    quantity: 1,
    includeOverage: true,
    bag80Price: 6.75,
    readyMixPerYd: 165,
  });

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Concrete Calculator', path: routePath },
  ];

  const faqs = [
    {
      q: 'How many 80 lb, 60 lb, and 40 lb bags of concrete make 1 cubic yard?',
      a: 'One cubic yard equals 27 cubic feet. Using standard dry-mix yields, 1 cubic yard requires 45 bags of 80 lb concrete (0.60 cu ft/bag), 60 bags of 60 lb concrete (0.45 cu ft/bag), or 90 bags of 40 lb concrete (0.30 cu ft/bag).',
    },
    {
      q: 'When should I order a ready-mix truck instead of mixing bags?',
      a: 'For most homeowners, anything above 1.25 to 1.5 cubic yards (more than 55–70 eighty-pound bags, or over 2.5 tons of lifting) is faster, stronger, and more uniform when poured from a ready-mix truck or metered volumetric trailer.',
    },
    {
      q: 'How thick should a residential patio or shed concrete slab be?',
      a: 'Standard foot-traffic patios, walkways, and light shed pads are poured 4 inches thick over 4 inches of compacted gravel base. Driveway aprons, hot tub pads, and heavy vehicle slabs should be 5 to 6 inches thick with rebar reinforcement.',
    },
    {
      q: 'Why does the calculator include a 10% overage option?',
      a: 'Excavated subgrades and post holes are rarely perfectly square or level. Adding 10% prevents running short mid-pour, which causes weak cold joints.',
    },
    {
      q: 'How many bags of concrete do I need per fence post hole?',
      a: 'A standard 10-inch diameter hole dug 3 feet deep holds roughly 1.64 cubic feet (about 1.3 cu ft after accounting for a 4×4 post), which takes two 80 lb bags or three 60 lb bags per post.',
    },
  ];

  const howTo = buildHowToSchema({
    name: 'How to Calculate Concrete Cubic Yards & 40/60/80 lb Bags',
    description:
      'Compute exact cubic yards, dry-mix concrete bags, total weight, and DIY-vs-ready-mix truck cost for slabs, footings, columns, and post holes.',
    steps: [
      {
        name: 'Choose your pour shape',
        text: 'Select Slab/Patio, Footing/Curb, Round Column/Sonotube, or Fence Post Holes.',
      },
      {
        name: 'Enter dimensions and quantity',
        text: 'Input length, width, and thickness in inches (or tube diameter and depth in feet) plus the number of identical pours.',
      },
      {
        name: 'Include 10% subgrade waste overage',
        text: 'Keep the 10% waste toggle enabled to guard against uneven gravel bases and avoid cold joints mid-pour.',
      },
      {
        name: 'Compare 80 lb bag counts against ready-mix delivery',
        text: 'Review cubic yards, 40/60/80 lb bag counts, total weight, and switch to ready-mix delivery for pours above 1.25 cubic yards.',
      },
    ],
  });

  const quickFacts = renderQuickFacts({
    heading: '2026 Quick Facts: Concrete Bag & Yard Yields',
    badge: '27 ft³ = 1 Cubic Yard',
    facts: [
      {
        label: 'Exact Bags per Cubic Yard (27 ft³)',
        text: '1 cubic yard requires 45 bags of 80 lb mix (0.60 ft³/bag), 60 bags of 60 lb mix (0.45 ft³/bag), or 90 bags of 40 lb mix (0.30 ft³/bag).',
      },
      {
        label: 'DIY vs. Ready-Mix Break-Even',
        text: 'Above 1.25–1.5 cubic yards (55–70 eighty-pound bags, >2.5 tons), a ready-mix truck is faster and produces a more uniform monolithic pour.',
      },
      {
        label: '12×10 Patio Slab (4" Thick + 10% Overage)',
        text: 'Requires 44.0 ft³ (1.63 yd³), equal to 74 bags of 80 lb concrete (5,920 lbs dry weight) or 98 bags of 60 lb mix.',
      },
      {
        label: 'Fence Post Rule of Thumb',
        text: 'A standard 10-inch diameter, 3-foot deep fence post hole uses roughly two 80 lb bags or three 60 lb bags per 4×4 post.',
      },
    ],
  });

  const title = 'Concrete Calculator — Cubic Yards & 40/60/80 lb Bags | HomeMathPro';
  const description =
    'Calculate cubic yards, cubic feet, and exact 40 lb, 60 lb, and 80 lb concrete bag counts for slabs, patios, footings, round Sonotube columns, and fence post holes.';

  const bodyHtml = `
    ${renderBreadcrumbs(breadcrumbs, helpers)}
    <header class="page-hero compact">
      <div class="eyebrow">Homeowner DIY Material Takeoff</div>
      <h1>Concrete Calculator (Yards &amp; 40/60/80 lb Bags)</h1>
      <p class="lead">Switch between slab, footing, round column/Sonotube, and fence post hole modes to get exact cubic yards, bag counts, total dry weight, and DIY-vs-truck cost guidance.</p>
    </header>

    ${quickFacts}

    <section class="calc-workspace" data-calc="concrete">
      <div class="panel">
        <div class="panel-header">
          <h2>Pour Shape &amp; Dimensions</h2>
          <span class="panel-meta">27 ft³ = 1 cubic yard</span>
        </div>

        <div class="preset-group" role="group" aria-label="Concrete pour type">
          <button type="button" class="preset-btn active" aria-pressed="true" data-concrete-mode="slab">Slab / Patio</button>
          <button type="button" class="preset-btn" aria-pressed="false" data-concrete-mode="footing">Footing / Curb</button>
          <button type="button" class="preset-btn" aria-pressed="false" data-concrete-mode="column">Round Column / Sonotube</button>
          <button type="button" class="preset-btn" aria-pressed="false" data-concrete-mode="posthole">Fence Post Holes</button>
        </div>

        <div id="conc-rect-fields" class="form-grid" style="margin-bottom: 0.95rem;">
          <div class="field">
            <label for="conc-len">Length (ft)</label>
            <input id="conc-len" type="number" value="12" min="0.5" max="500" step="0.5" />
          </div>
          <div class="field">
            <label for="conc-wid">Width (ft)</label>
            <input id="conc-wid" type="number" value="10" min="0.5" max="500" step="0.5" />
          </div>
          <div class="field field-full">
            <label for="conc-thick">Slab Thickness / Depth (inches)</label>
            <input id="conc-thick" type="number" value="4" min="1" max="48" step="0.5" />
          </div>
        </div>

        <div id="conc-round-fields" class="form-grid" style="margin-bottom: 0.95rem;" hidden>
          <div class="field">
            <label for="conc-dia">Tube / Hole Diameter (inches)</label>
            <input id="conc-dia" type="number" value="10" min="4" max="48" step="1" />
          </div>
          <div class="field">
            <label for="conc-depth">Height / Hole Depth (ft)</label>
            <input id="conc-depth" type="number" value="3" min="0.5" max="20" step="0.25" />
          </div>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="conc-qty">Quantity (Slabs / Holes)</label>
            <input id="conc-qty" type="number" value="1" min="1" max="200" step="1" />
          </div>
          <div class="field">
            <label for="conc-bag-price">80 lb Bag Price ($)</label>
            <input id="conc-bag-price" type="number" value="6.75" min="2" max="25" step="0.25" />
          </div>
          <div class="field">
            <label for="conc-ready-price">Ready-Mix Truck ($ / yd³)</label>
            <input id="conc-ready-price" type="number" value="165" min="80" max="400" step="5" />
          </div>
          <div class="field" style="justify-content: flex-end;">
            <label class="checkbox-label" style="height: 42px;">
              <input id="conc-overage" type="checkbox" checked />
              Add 10% Waste / Spill Overage
            </label>
          </div>
        </div>

        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="conc-print-btn">Print Concrete Sheet</button>
        </div>
      </div>

      <div class="panel panel-sticky">
        <div class="panel-header">
          <h2>Volume &amp; Exact Bag Counts</h2>
          <span class="panel-meta" id="out-conc-rec">${escapeHtml(initial.recommendation)}</span>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight-sage">
            <div class="kpi-label">Concrete Volume</div>
            <div class="kpi-value" id="out-conc-yd">${initial.cubicYards.toFixed(2)} yd³</div>
            <div class="kpi-sub"><span class="mono" id="out-conc-ft">${initial.totalCuFt.toFixed(1)} ft³</span> total</div>
          </div>
          <div class="kpi-card highlight-accent">
            <div class="kpi-label">80 lb Bags Needed</div>
            <div class="kpi-value" id="out-conc-80">${fmtNumber(initial.bags80)} bags</div>
            <div class="kpi-sub">Dry weight: <span class="mono" id="out-conc-weight">${fmtNumber(initial.totalWeightLbs80)} lbs</span></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">60 lb Bags Needed</div>
            <div class="kpi-value" id="out-conc-60">${fmtNumber(initial.bags60)} bags</div>
            <div class="kpi-sub">0.45 ft³ yield / bag</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">40 lb Bags Needed</div>
            <div class="kpi-value" id="out-conc-40">${fmtNumber(initial.bags40)} bags</div>
            <div class="kpi-sub">0.30 ft³ yield / bag</div>
          </div>
        </div>

        <ul class="data-list">
          <li><span>Estimated DIY 80 lb Bag Cost</span><strong id="out-conc-bag-cost">${fmtCurrency(initial.diyBagCost)}</strong></li>
          <li><span>Ready-Mix Concrete Est. (excl. short-load fee)</span><strong id="out-conc-ready-cost">${fmtCurrency(initial.readyMixCost)}</strong></li>
        </ul>
      </div>
    </section>

    ${renderShareEmbedCard({
      calcTitle: 'Concrete Bag & Cubic Yard Calculator',
      routePath,
      shareText: 'Free Concrete Calculator (cubic yards + 40/60/80 lb bags for slabs, footings & posts) on HomeMathPro:',
      helpers,
      height: 760,
    })}

    ${renderAdSlot('concrete-mid')}
    ${renderAffiliateSection('concrete', config, helpers)}

    <section class="section">
      <div class="editorial-grid">
        <div class="prose">
          <h2>Concrete Volume Formulas &amp; Worked Patio Example</h2>
          <div class="formula-box">
            Slab Volume (ft³) = Length (ft) × Width (ft) × (Thickness in ÷ 12)<br />
            Column Volume (ft³) = π × (Diameter in ÷ 24)² × Depth (ft)<br />
            Cubic Yards = Total ft³ ÷ 27 &nbsp;|&nbsp; 80 lb Bags = ceil( Total ft³ ÷ 0.60 )
          </div>
          <h3>Worked Example: 12 ft × 10 ft Backyard Patio (4" Thick)</h3>
          <ul>
            <li><strong>Base volume:</strong> 12 × 10 × (4 ÷ 12) = <strong>40.0 cubic feet</strong></li>
            <li><strong>With 10% subgrade overage:</strong> 40.0 × 1.10 = <strong>44.0 cubic feet</strong> = <strong>1.63 cubic yards</strong></li>
            <li><strong>Bag counts:</strong> <strong>74 bags</strong> of 80 lb mix (5,920 lbs total) or <strong>98 bags</strong> of 60 lb mix. At 1.63 yd³, ordering a ready-mix delivery truck usually saves a full day of heavy labor.</li>
          </ul>
        </div>
        <div class="panel">
          <h3>Bag Yield Reference</h3>
          <ul class="data-list">
            <li><span>40 lb Concrete Bag</span><strong>0.30 ft³ (90 bags/yd³)</strong></li>
            <li><span>60 lb Concrete Bag</span><strong>0.45 ft³ (60 bags/yd³)</strong></li>
            <li><span>80 lb Concrete Bag</span><strong>0.60 ft³ (45 bags/yd³)</strong></li>
            <li><span>Control Joint Spacing</span><strong>2–3× slab thickness (ft)</strong></li>
            <li><span>Full 28-Day Cure</span><strong>Keep damp 7 days min.</strong></li>
          </ul>
        </div>
      </div>
    </section>

    ${renderFaqSection(faqs, 'Concrete Calculator FAQs')}
  `;

  return {
    routePath,
    html: renderLayout({
      title,
      description,
      routePath,
      activeNav: 'concrete',
      schemas: [
        buildBreadcrumbSchema(breadcrumbs, helpers),
        buildSoftwareAppSchema({ name: 'HomeMathPro Concrete Calculator', description, routePath }, helpers),
        howTo,
        buildFaqSchema(faqs),
      ],
      bodyHtml,
      config,
      helpers,
    }),
  };
}

export function buildAcBtuPage({ config, helpers }) {
  const routePath = '/calculators/ac-btu-calculator/';
  const initial = calculateAcBtu({
    sqFt: 450,
    ceilingHeightFt: 9,
    climateZone: 'mixed',
    sunExposure: 'average',
    isKitchen: false,
    occupants: 2,
    elecCentsKwh: 16.5,
    hoursPerDay: 8,
    seer2: 15,
  });

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'AC BTU Calculator', path: routePath },
  ];

  const faqs = [
    {
      q: 'How many BTUs per square foot do I need for air conditioning?',
      a: 'The baseline residential rule of thumb is 20 BTU per square foot for an 8-foot ceiling in a moderate climate. Hot Southern climates (+15%), sunny west-facing rooms (+10%), high ceilings (+10% per foot over 8 ft), and kitchens (+4,000 BTU) all increase cooling load.',
    },
    {
      q: 'Why is buying an oversized air conditioner a mistake?',
      a: 'An oversized AC cools the air too rapidly and shuts off before removing indoor humidity ("short-cycling"), leaving your room feeling cold and clammy while raising electricity peaks and wearing out the compressor prematurely.',
    },
    {
      q: 'How do BTUs convert to AC tonnage?',
      a: 'One ton of cooling equals exactly 12,000 BTU per hour. Therefore, an 18,000 BTU mini-split is a 1.5-ton system, and a 36,000 BTU central AC is a 3-ton system.',
    },
    {
      q: 'How much does it cost to run a 12,000 BTU air conditioner per month?',
      a: 'A 12,000 BTU unit rated at 15 SEER2 draws about 0.80 kW at peak load. Running 8 hours a day at a 72% compressor duty cycle uses roughly 138 kWh per month—about $22.80/month at the US average rate of 16.5¢/kWh.',
    },
    {
      q: 'When should I choose a ductless mini-split over a window AC?',
      a: 'Mini-splits cost more upfront ($1,200–$3,500+) but achieve 18–25 SEER2 efficiency, run whisper-quiet outdoors, provide winter heat pump heating, and work cleanly in rooms without suitable sash windows.',
    },
  ];

  const howTo = buildHowToSchema({
    name: 'How to Size an Air Conditioner or Mini-Split in BTUs & Tons',
    description:
      'Determine exact residential cooling capacity in BTU/hr, tonnage, and monthly SEER2 electricity cost based on room area, ceiling height, US climate zone, and sun exposure.',
    steps: [
      {
        name: 'Enter room square footage and ceiling height',
        text: 'Start with 20 BTU per square foot for an 8-foot ceiling and add 10% for each additional foot of ceiling height.',
      },
      {
        name: 'Apply US climate zone and sun exposure factors',
        text: 'Select Hot South (+15%), Mixed (base), or Cool North (−10%) and adjust for heavily shaded (−10%) or sunny west-facing (+10%) rooms.',
      },
      {
        name: 'Add kitchen appliances and occupant heat loads',
        text: 'Add 4,000 BTU for kitchens and 600 BTU per extra occupant beyond two people.',
      },
      {
        name: 'Estimate monthly SEER2 cooling cost',
        text: 'Enter your local electricity rate (¢/kWh), daily runtime hours, and SEER2 rating to project monthly and 4-month summer cooling bills.',
      },
    ],
  });

  const quickFacts = renderQuickFacts({
    heading: '2026 Quick Facts: AC BTU & Mini-Split Sizing',
    badge: 'ENERGY STAR · 12,000 BTU = 1 Ton',
    facts: [
      {
        label: 'Baseline Rule of Thumb',
        text: '20 BTU per sq ft for 8-ft ceilings; add +10% per extra ceiling foot, +15% in Hot South climates, and +4,000 BTU for kitchens.',
      },
      {
        label: 'BTU to Tonnage Conversion',
        text: '1 ton of cooling = 12,000 BTU/hr (18,000 BTU = 1.5 tons; 24,000 BTU = 2.0 tons; 36,000 BTU = 3.0 tons).',
      },
      {
        label: '2026 Monthly Operating Cost (12,000 BTU, 15 SEER2)',
        text: 'Uses ~138 kWh/month running 8 hrs/day (72% duty cycle), costing ~$22.80/month at the US average of 16.5¢/kWh.',
      },
      {
        label: 'Avoid Oversizing (Short-Cycling)',
        text: 'An oversized AC cools air too quickly without removing humidity, raising peak power draw and shortening compressor life.',
      },
    ],
  });

  const title = 'AC BTU & Mini-Split Size Calculator + Monthly Cost | HomeMathPro';
  const description =
    'Calculate exact cooling BTUs, recommended AC or mini-split tonnage, and monthly electricity cost adjusted for ceiling height, US climate zone, sun exposure, and SEER2 rating.';

  const bodyHtml = `
    ${renderBreadcrumbs(breadcrumbs, helpers)}
    <header class="page-hero compact">
      <div class="eyebrow">Homeowner HVAC &amp; Energy Sizing</div>
      <h1>AC BTU &amp; Mini-Split Sizing Calculator</h1>
      <p class="lead">Size window ACs, portable units, and ductless mini-splits accurately for your room square footage, ceiling height, US climate zone, and sun exposure—and estimate your monthly cooling bill.</p>
    </header>

    ${quickFacts}

    <section class="calc-workspace" data-calc="ac-btu">
      <div class="panel">
        <div class="panel-header">
          <h2>Room &amp; Cooling Load Inputs</h2>
          <span class="panel-meta">12,000 BTU = 1 Ton</span>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="btu-sqft">Room Area (sq ft)</label>
            <input id="btu-sqft" type="number" value="450" min="50" max="6000" step="25" />
          </div>
          <div class="field">
            <label for="btu-ceiling">Ceiling Height (ft)</label>
            <input id="btu-ceiling" type="number" value="9" min="7" max="24" step="0.5" />
          </div>
          <div class="field">
            <label for="btu-climate">US Climate Zone</label>
            <select id="btu-climate">
              <option value="hot">Hot / Humid South (Zones 1–2, +15%)</option>
              <option value="mixed" selected>Mixed / Moderate (Zones 3–4, Base)</option>
              <option value="cold">Cool North (Zones 5–7, −10%)</option>
            </select>
          </div>
          <div class="field">
            <label for="btu-sun">Sun Exposure</label>
            <select id="btu-sun">
              <option value="shaded">Heavily Shaded / North (−10%)</option>
              <option value="average" selected>Average Exposure (0%)</option>
              <option value="sunny">Very Sunny / West-Facing (+10%)</option>
            </select>
          </div>
          <div class="field">
            <label for="btu-occupants">Regular Occupants</label>
            <input id="btu-occupants" type="number" value="2" min="1" max="20" step="1" />
          </div>
          <div class="field">
            <label for="btu-seer">Unit Efficiency (SEER2 / CEER)</label>
            <input id="btu-seer" type="number" value="15" min="8" max="30" step="0.5" />
          </div>
          <div class="field">
            <label for="btu-elec">Electricity Rate (¢/kWh)</label>
            <input id="btu-elec" type="number" value="16.5" min="5" max="75" step="0.5" />
          </div>
          <div class="field">
            <label for="btu-hours">Cooling Hours / Day</label>
            <input id="btu-hours" type="number" value="8" min="1" max="24" step="1" />
          </div>
          <div class="field field-full">
            <label class="checkbox-label">
              <input id="btu-kitchen" type="checkbox" />
              Room is a Kitchen or Open to Kitchen Appliances (+4,000 BTU)
            </label>
          </div>
        </div>

        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btu-print-btn">Print HVAC Sizing Sheet</button>
        </div>
      </div>

      <div class="panel panel-sticky">
        <div class="panel-header">
          <h2>Recommended Cooling Capacity</h2>
          <span class="panel-meta">ENERGY STAR aligned</span>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight-sage">
            <div class="kpi-label">Recommended Unit Size</div>
            <div class="kpi-value" id="out-btu-rec">${fmtNumber(initial.recommendedBtu)} BTU</div>
            <div class="kpi-sub">Exact load: <span class="mono" id="out-btu-exact">${fmtNumber(initial.exactBtu)} BTU/hr</span></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Cooling Tonnage</div>
            <div class="kpi-value" id="out-btu-tons">${initial.recommendedTonnage.toFixed(2)} Tons</div>
            <div class="kpi-sub">Standard residential step</div>
          </div>
          <div class="kpi-card highlight-accent">
            <div class="kpi-label">Est. Monthly Cooling Bill</div>
            <div class="kpi-value" id="out-btu-monthly">${fmtCurrency(initial.monthlyCost, 2)}/mo</div>
            <div class="kpi-sub" id="out-btu-season">${fmtCurrency(initial.seasonalCost)} / 4-mo summer</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Monthly Power Use</div>
            <div class="kpi-value" id="out-btu-kwh">${fmtNumber(initial.monthlyKwh)} kWh/mo</div>
            <div class="kpi-sub">Peak draw: <span class="mono" id="out-btu-kw">${initial.peakKw.toFixed(2)} kW</span></div>
          </div>
        </div>

        <div class="callout-tip">
          <strong>Sizing Check:</strong> For whole-home central HVAC replacements, always ask your contractor for an ACCA Manual J heat-load calculation that accounts for window R-values, duct leakage, and attic insulation.
        </div>
      </div>
    </section>

    ${renderShareEmbedCard({
      calcTitle: 'AC BTU & Mini-Split Sizing Calculator',
      routePath,
      shareText: 'Free AC BTU & Mini-Split Sizing + Monthly SEER2 Cost Calculator on HomeMathPro:',
      helpers,
      height: 760,
    })}

    ${renderAdSlot('ac-mid')}
    ${renderAffiliateSection('ac', config, helpers)}

    <section class="section">
      <div class="editorial-grid">
        <div class="prose">
          <h2>AC BTU Sizing Formula &amp; Worked Room Example</h2>
          <div class="formula-box">
            Cooling Load (BTU/hr) = (Sq Ft × 20) × Ceiling Factor × Climate Factor × Sun Factor + Kitchen (+4,000) + Extra Occupants (+600 ea)<br />
            Monthly Cost = (BTU ÷ (SEER2 × 1000)) × Hours/Day × 30 × 0.72 Duty Cycle × $/kWh
          </div>
          <h3>Worked Example: 450 sq ft Living Room with 9 ft Ceilings</h3>
          <ul>
            <li><strong>Base load:</strong> 450 sq ft × 20 BTU = <strong>9,000 BTU</strong></li>
            <li><strong>9-foot ceiling adjustment (+10%):</strong> 9,000 × 1.10 = <strong>9,900 BTU</strong></li>
            <li><strong>Standard unit match:</strong> <strong>10,000 BTU</strong> (0.83 Ton) inverter window AC or 9,000–12,000 BTU variable-speed mini-split.</li>
          </ul>
        </div>
        <div class="panel">
          <h3>Quick Room-to-BTU Reference</h3>
          <ul class="data-list">
            <li><span>150 – 250 sq ft Bedroom</span><strong>5,000 – 6,000 BTU</strong></li>
            <li><span>300 – 450 sq ft Office/Den</span><strong>8,000 – 10,000 BTU</strong></li>
            <li><span>450 – 600 sq ft Living Room</span><strong>12,000 BTU (1.0 Ton)</strong></li>
            <li><span>700 – 1,000 sq ft Open Suite</span><strong>18,000 BTU (1.5 Ton)</strong></li>
            <li><span>1,000 – 1,500 sq ft Great Room</span><strong>24,000 BTU (2.0 Ton)</strong></li>
          </ul>
        </div>
      </div>
    </section>

    ${renderFaqSection(faqs, 'AC BTU Calculator FAQs')}
  `;

  return {
    routePath,
    html: renderLayout({
      title,
      description,
      routePath,
      activeNav: 'ac',
      schemas: [
        buildBreadcrumbSchema(breadcrumbs, helpers),
        buildSoftwareAppSchema({ name: 'HomeMathPro AC BTU Calculator', description, routePath }, helpers),
        howTo,
        buildFaqSchema(faqs),
      ],
      bodyHtml,
      config,
      helpers,
    }),
  };
}

export function buildSolarPage({ states, config, helpers }) {
  const routePath = '/calculators/solar-payback-calculator/';
  const defaultState = states.find((s) => s.abbr === 'CA') || states[0];
  const initial = calculateSolarPayback({
    monthlyBill: 210,
    elecCentsKwh: defaultState.elecCentsKwh,
    peakSunHours: defaultState.peakSunHours,
    shadeFactor: 1.0,
    costPerWatt: 2.95,
    utilityInflationPct: 3.5,
    includeBattery: false,
    incentivePct: 0,
    gridCo2LbsPerKwh: defaultState.gridCo2LbsPerKwh,
  });

  const stateOptions = states
    .map(
      (s) =>
        `<option value="${s.abbr}" data-elec="${s.elecCentsKwh}" data-sun="${s.peakSunHours}" data-co2="${s.gridCo2LbsPerKwh}"${s.abbr === defaultState.abbr ? ' selected' : ''}>${escapeHtml(s.name)} (${s.elecCentsKwh}¢/kWh · ${s.peakSunHours} sun hrs)</option>`
    )
    .join('\n');

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Solar Payback Calculator', path: routePath },
  ];

  const faqs = [
    {
      q: 'What is a good solar payback period for a US homeowner?',
      a: 'In high-rate states like California, Massachusetts, Connecticut, and Hawaii, cash-purchased rooftop solar systems often pay back in 5 to 8 years. In moderate-rate states ($0.14–$0.17/kWh), payback typically runs 8 to 12 years, leaving 13–17 years of net-profit electricity production under a 25-year panel warranty.',
    },
    {
      q: 'How are peak sun hours different from total daylight hours?',
      a: 'Peak sun hours measure equivalent hours per day of standard 1,000 W/m² solar irradiance. Phoenix averages ~6.5 peak sun hours/day while Seattle averages ~4.0, even though both receive similar summer daylight length.',
    },
    {
      q: 'Does adding home battery storage improve or lengthen solar payback?',
      a: 'A 13.5 kWh home battery adds roughly $11,000–$14,000 to upfront project cost. In states with full 1-to-1 retail net metering, a battery lengthens simple payback but adds outage resilience. Under time-of-use or net-billing tariffs (such as California NEM 3.0), batteries dramatically increase self-consumption savings.',
    },
    {
      q: 'Why does the calculator include 0.5% annual panel degradation and utility inflation?',
      a: 'Tier-1 monocrystalline solar panels lose roughly 0.4% to 0.5% output per year over 25 years, while US residential electricity rates have historically escalated ~3%–4% annually. Modeling both gives an honest long-term cashflow projection.',
    },
    {
      q: 'Should I enter state, utility, or SREC incentives into the Incentive (%) field?',
      a: 'Yes. Because state tax credits, utility battery rebates, and federal residential clean-energy incentives vary by jurisdiction and tax year, we let you enter your verified combined incentive percentage directly so your payback math reflects your real net quote.',
    },
  ];

  const howTo = buildHowToSchema({
    name: 'How to Calculate Residential Solar Panel Payback & 25-Year ROI',
    description:
      'Estimate recommended rooftop solar kW array size, net installed cost, break-even year, and 25-year cumulative savings using state utility rates and NREL peak sun hours.',
    steps: [
      {
        name: 'Select your US state or district',
        text: 'Choose your state to auto-fill 2026 EIA residential electricity rates, NREL peak sun hours, and EPA grid carbon intensity.',
      },
      {
        name: 'Enter your average monthly electric bill and roof shade',
        text: 'Input your typical monthly utility bill and select roof orientation/shade (100% unshaded south, 88% east/west, or 75% moderate shade).',
      },
      {
        name: 'Customize installed $/Watt, battery storage, and incentives',
        text: 'Set local installer cash quotes ($2.60–$3.30/W), utility inflation rate (default 3.5%/yr), optional 13.5 kWh battery storage, and applicable state/utility incentives.',
      },
      {
        name: 'Inspect payback year and 25-year net cashflow chart',
        text: 'Review recommended system kW, Year-1 savings, break-even year, 25-year cumulative cashflow curve, and lifetime CO2 offset.',
      },
    ],
  });

  const quickFacts = renderQuickFacts({
    heading: '2026 Quick Facts: US Residential Solar Economics',
    badge: 'NREL PVWatts · 2026 Utility Rates',
    facts: [
      {
        label: 'Typical Cash Installed Price (2026)',
        text: 'US residential rooftop solar cash quotes average $2.60 to $3.30 per watt before state or utility incentives.',
      },
      {
        label: 'Standard Engineering Assumptions',
        text: 'Uses NREL state peak sun hours (3.2–6.5 hrs/day), 0.82 DC-to-AC system derate, 0.5%/yr panel degradation, and 3.5%/yr utility inflation.',
      },
      {
        label: 'Typical Payback Window',
        text: '5–8 years in high-rate states (CA, HI, MA, CT, NY) and 8–12 years in moderate-rate states, leaving 13–20 years of net savings.',
      },
      {
        label: 'Battery Storage Trade-Off',
        text: 'A 13.5 kWh home battery adds ~$12,500 upfront, improving self-consumption under time-of-use/NEM 3.0 tariffs and providing backup power.',
      },
    ],
  });

  const title = 'US 50-State Solar Payback Calculator & 25-Year Cashflow | HomeMathPro';
  const description =
    'Calculate recommended solar kW size, break-even payback year, and 25-year net savings using real 2026 state electricity rates and NREL peak sun hours for all 50 US states + DC.';

  const bodyHtml = `
    ${renderBreadcrumbs(breadcrumbs, helpers)}
    <header class="page-hero compact">
      <div class="eyebrow">US 50-State Residential Solar Economics</div>
      <h1>Solar Payback &amp; 25-Year Cashflow Calculator</h1>
      <p class="lead">Pick your US state to auto-fill 2026 residential utility rates and average daily peak sun hours, then model system size, roof shade, battery storage, and 25-year cumulative cashflow.</p>
    </header>

    ${quickFacts}

    <section class="calc-workspace" data-calc="solar">
      <div class="panel">
        <div class="panel-header">
          <h2>Home Usage &amp; System Inputs</h2>
          <span class="panel-meta">NREL Peak Sun Hours</span>
        </div>

        <div class="form-grid">
          <div class="field field-full">
            <label for="solar-state">US State / District <span class="field-hint">Auto-fills rate &amp; sun hours</span></label>
            <select id="solar-state">${stateOptions}</select>
          </div>
          <div class="field">
            <label for="solar-bill">Average Monthly Electric Bill ($)</label>
            <input id="solar-bill" type="number" value="210" min="30" max="2500" step="10" />
          </div>
          <div class="field">
            <label for="solar-elec">Utility Electricity Rate (¢/kWh)</label>
            <input id="solar-elec" type="number" value="${defaultState.elecCentsKwh}" min="6" max="75" step="0.1" />
          </div>
          <div class="field">
            <label for="solar-sun">Avg. Peak Sun Hours / Day</label>
            <input id="solar-sun" type="number" value="${defaultState.peakSunHours}" min="2.5" max="7.5" step="0.1" />
          </div>
          <div class="field">
            <label for="solar-shade">Roof Orientation &amp; Shade</label>
            <select id="solar-shade">
              <option value="1.0" selected>Unshaded South Roof (100%)</option>
              <option value="0.88">Slight Shade / East-West (88%)</option>
              <option value="0.75">Moderate Tree Shade (75%)</option>
            </select>
          </div>
          <div class="field">
            <label for="solar-cost-watt">Installed Cost ($ / Watt)</label>
            <input id="solar-cost-watt" type="number" value="2.95" min="1.5" max="6" step="0.05" />
          </div>
          <div class="field">
            <label for="solar-inflation">Annual Utility Inflation (%)</label>
            <input id="solar-inflation" type="number" value="3.5" min="0" max="12" step="0.5" />
          </div>
          <div class="field">
            <label for="solar-incentive-pct">Local / State / Tax Incentives (%)</label>
            <input id="solar-incentive-pct" type="number" value="0" min="0" max="60" step="1" />
          </div>
          <div class="field" style="justify-content: flex-end;">
            <label class="checkbox-label" style="height: 42px;">
              <input id="solar-battery" type="checkbox" />
              Add 13.5 kWh Home Battery (+$12,500)
            </label>
          </div>
        </div>

        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="solar-print-btn">Print Solar Proposal Summary</button>
        </div>
      </div>

      <div class="panel panel-sticky">
        <div class="panel-header">
          <h2>System Size &amp; 25-Year Returns</h2>
          <span class="panel-meta">0.5%/yr panel degradation</span>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card highlight-sage">
            <div class="kpi-label">25-Year Net Savings</div>
            <div class="kpi-value" id="out-solar-25yr">${fmtCurrency(initial.netSavings25Yr)}</div>
            <div class="kpi-sub">Year-1 savings: <span class="mono" id="out-solar-yr1">${fmtCurrency(initial.year1Savings)}/yr</span></div>
          </div>
          <div class="kpi-card highlight-sage">
            <div class="kpi-label">Estimated Payback</div>
            <div class="kpi-value" id="out-solar-payback">${initial.paybackYears !== null ? `${initial.paybackYears.toFixed(1)} yrs` : '> 25 yrs'}</div>
            <div class="kpi-sub">Net upfront: <span class="mono" id="out-solar-net-cost">${fmtCurrency(initial.netSystemCost)}</span></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Recommended Array Size</div>
            <div class="kpi-value" id="out-solar-kw">${initial.recommendedKw.toFixed(1)} kW</div>
            <div class="kpi-sub">Gross cost: <span class="mono" id="out-solar-gross">${fmtCurrency(initial.grossSystemCost)}</span></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">25-Year CO₂ Offset</div>
            <div class="kpi-value" id="out-solar-co2">${initial.lifetimeCo2Tons.toFixed(1)} metric tons</div>
            <div class="kpi-sub" id="out-solar-prod">${fmtNumber(initial.year1ProductionKwh)} kWh/yr (${Math.round(initial.offsetPct)}% offset)</div>
          </div>
        </div>

        <div class="chart-box" id="solar-chart">
          ${renderSolarCashflowSvg(initial)}
        </div>
      </div>
    </section>

    ${renderShareEmbedCard({
      calcTitle: 'US 50-State Solar Payback Calculator',
      routePath,
      shareText: 'Free 50-State Solar Payback & 25-Year Cashflow Calculator (2026 utility rates + NREL sun hours) on HomeMathPro:',
      helpers,
      height: 820,
    })}

    ${renderAdSlot('solar-mid')}
    ${renderAffiliateSection('solar', config, helpers)}

    <section class="section">
      <div class="editorial-grid">
        <div class="prose">
          <h2>Solar Production Formula &amp; Worked Homeowner Example</h2>
          <div class="formula-box">
            Annual Usage (kWh) = (Monthly Bill ÷ $/kWh) × 12<br />
            Annual Yield per kW = Peak Sun Hours × 365 × 0.82 (System Derate) × Shade Factor<br />
            System Size (kW) = (Annual Usage × 0.95) ÷ Annual Yield per kW
          </div>
          <h3>Worked Example: California Home With $210/mo Electric Bill</h3>
          <ul>
            <li><strong>Annual electricity demand:</strong> ($210 ÷ $0.318) × 12 ≈ <strong>7,925 kWh/yr</strong></li>
            <li><strong>Yield per kW DC:</strong> 5.9 sun hrs × 365 × 0.82 = <strong>1,766 kWh/kW/yr</strong></li>
            <li><strong>Recommended system:</strong> ~<strong>4.5 kW</strong> (≈ 11 modern 410W panels), costing ~$13,275 gross at $2.95/W and producing ~$2,526/yr in Year-1 utility offset.</li>
          </ul>
        </div>
        <div class="panel">
          <h3>Quote Comparison Checklist</h3>
          <ul class="data-list">
            <li><span>Compare Cash $/Watt</span><strong>Target $2.60–$3.30/W</strong></li>
            <li><span>Watch Loan Dealer Fees</span><strong>Low-APR loans add 15–30%</strong></li>
            <li><span>Net Metering Rules</span><strong>Verify export credit rate</strong></li>
            <li><span>Roof Age Check</span><strong>Replace roofs &gt;15 yrs old first</strong></li>
            <li><span>Warranty Baseline</span><strong>25-yr panel + 10–25 yr inverter</strong></li>
          </ul>
        </div>
      </div>
    </section>

    ${renderFaqSection(faqs, 'Solar Payback Calculator FAQs')}
  `;

  return {
    routePath,
    html: renderLayout({
      title,
      description,
      routePath,
      activeNav: 'solar',
      schemas: [
        buildBreadcrumbSchema(breadcrumbs, helpers),
        buildSoftwareAppSchema({ name: 'HomeMathPro US Solar Payback Calculator', description, routePath }, helpers),
        howTo,
        buildFaqSchema(faqs),
      ],
      bodyHtml,
      config,
      helpers,
    }),
  };
}
