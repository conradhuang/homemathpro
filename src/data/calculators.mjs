// Pure, deterministic calculation engine and SVG chart builders for HomeMathPro.
// Shared identically between static site generation (build.mjs), client interactivity (app.js), and verification (verify.mjs).

export function clamp(val, min, max) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function fmtCurrency(value, decimals = 0) {
  const n = Number(value) || 0;
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function fmtNumber(value, decimals = 0) {
  const n = Number(value) || 0;
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * 1. US 50-State EV vs. Gas True Cost & Payback Calculator
 */
export function calculateEvVsGas(raw = {}) {
  const annualMiles = clamp(raw.annualMiles ?? 12000, 1000, 100000);
  const evMiPerKwh = clamp(raw.evMiPerKwh ?? 3.7, 1.2, 6.5);
  const gasMpg = clamp(raw.gasMpg ?? 30, 8, 80);
  const elecCentsKwh = clamp(raw.elecCentsKwh ?? 16.5, 4, 75);
  const publicCentsKwh = clamp(raw.publicCentsKwh ?? 45, 10, 95);
  const homeChargingPct = clamp(raw.homeChargingPct ?? 85, 0, 100);
  const gasDollarGal = clamp(raw.gasDollarGal ?? 3.35, 1.5, 9.0);
  const priceDelta = clamp(raw.priceDelta ?? 5500, -30000, 60000);
  const chargerInstallCost = clamp(raw.chargerInstallCost ?? 1200, 0, 10000);
  const annualMaintSavings = clamp(raw.annualMaintSavings ?? 480, 0, 3000);
  const gridCo2LbsPerKwh = clamp(raw.gridCo2LbsPerKwh ?? 0.855, 0.05, 2.5);

  const homeShare = homeChargingPct / 100;
  const blendedElecDollarKwh =
    homeShare * (elecCentsKwh / 100) + (1 - homeShare) * (publicCentsKwh / 100);

  const annualKwh = annualMiles / evMiPerKwh;
  const annualEvFuelCost = annualKwh * blendedElecDollarKwh;

  const annualGallons = annualMiles / gasMpg;
  const annualGasFuelCost = annualGallons * gasDollarGal;

  const annualFuelSavings = annualGasFuelCost - annualEvFuelCost;
  const annualOperatingSavings = annualFuelSavings + annualMaintSavings;
  const upfrontDelta = priceDelta + chargerInstallCost;

  const evStart = Math.max(0, priceDelta) + chargerInstallCost;
  const gasStart = Math.max(0, -priceDelta);

  const yearly = [];
  for (let y = 0; y <= 10; y += 1) {
    const evCum = evStart + y * annualEvFuelCost;
    const gasCum = gasStart + y * (annualGasFuelCost + annualMaintSavings);
    yearly.push({
      year: y,
      evCum,
      gasCum,
      netSavings: gasCum - evCum,
    });
  }

  const fiveYearNetSavings = yearly[5].netSavings;
  const tenYearNetSavings = yearly[10].netSavings;

  let breakEvenYears = null;
  if (upfrontDelta <= 0) {
    breakEvenYears = 0;
  } else if (annualOperatingSavings > 0) {
    breakEvenYears = upfrontDelta / annualOperatingSavings;
  }

  const costPer100MilesEv = (100 / evMiPerKwh) * blendedElecDollarKwh;
  const costPer100MilesGas = (100 / gasMpg) * gasDollarGal;

  // EPA standard: 19.59 lbs CO2 per gallon of regular gasoline burned
  const gasCo2LbsYr = annualGallons * 19.59;
  const evCo2LbsYr = annualKwh * gridCo2LbsPerKwh;
  const annualCo2SavedLbs = Math.max(0, gasCo2LbsYr - evCo2LbsYr);
  const tenYearCo2SavedMetricTons = (annualCo2SavedLbs * 10) / 2204.62;

  return {
    inputs: {
      annualMiles,
      evMiPerKwh,
      gasMpg,
      elecCentsKwh,
      publicCentsKwh,
      homeChargingPct,
      gasDollarGal,
      priceDelta,
      chargerInstallCost,
      annualMaintSavings,
      gridCo2LbsPerKwh,
    },
    blendedElecCentsKwh: blendedElecDollarKwh * 100,
    annualKwh,
    annualGallons,
    annualEvFuelCost,
    annualGasFuelCost,
    annualFuelSavings,
    annualOperatingSavings,
    upfrontDelta,
    fiveYearNetSavings,
    tenYearNetSavings,
    breakEvenYears,
    costPer100MilesEv,
    costPer100MilesGas,
    annualCo2SavedLbs,
    tenYearCo2SavedMetricTons,
    yearly,
  };
}

/**
 * Pure SVG 10-Year Cumulative Cost Crossover Chart (EV vs Gas)
 */
export function renderEvCrossoverSvg(result) {
  const width = 640;
  const height = 290;
  const pad = { top: 26, right: 24, bottom: 42, left: 68 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxValRaw = Math.max(
    1000,
    ...result.yearly.map((d) => Math.max(d.evCum, d.gasCum))
  );
  // Nice rounded upper bound
  const step = Math.pow(10, Math.floor(Math.log10(maxValRaw / 4)));
  const niceStep = Math.ceil(maxValRaw / 4 / step) * step;
  const maxVal = niceStep * 4;

  const x = (yr) => pad.left + (yr / 10) * innerW;
  const y = (val) => pad.top + innerH - (val / maxVal) * innerH;

  const evPoints = result.yearly
    .map((d) => `${x(d.year).toFixed(1)},${y(d.evCum).toFixed(1)}`)
    .join(' ');
  const gasPoints = result.yearly
    .map((d) => `${x(d.year).toFixed(1)},${y(d.gasCum).toFixed(1)}`)
    .join(' ');

  let gridLines = '';
  for (let i = 0; i <= 4; i += 1) {
    const v = niceStep * i;
    const py = y(v).toFixed(1);
    gridLines += `<line x1="${pad.left}" y1="${py}" x2="${width - pad.right}" y2="${py}" stroke="#DFDAD0" stroke-width="1" />`;
    gridLines += `<text x="${pad.left - 10}" y="${Number(py) + 4}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#697480">$${Math.round(v / 1000)}k</text>`;
  }

  let xTicks = '';
  for (let yr = 0; yr <= 10; yr += 2) {
    const px = x(yr).toFixed(1);
    xTicks += `<text x="${px}" y="${height - 14}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#697480">Yr ${yr}</text>`;
  }

  let crossoverMarkup = '';
  if (
    result.breakEvenYears !== null &&
    result.breakEvenYears > 0 &&
    result.breakEvenYears <= 10
  ) {
    const bx = x(result.breakEvenYears);
    const byVal =
      result.yearly[0].evCum + result.breakEvenYears * result.annualEvFuelCost;
    const by = y(byVal);
    const labelAnchor = result.breakEvenYears > 7.2 ? 'end' : 'start';
    const labelDx = result.breakEvenYears > 7.2 ? -10 : 10;
    crossoverMarkup = `
      <line x1="${bx.toFixed(1)}" y1="${pad.top}" x2="${bx.toFixed(1)}" y2="${pad.top + innerH}" stroke="#2E6B5E" stroke-width="1.25" stroke-dasharray="4 4" />
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5" fill="#FFFFFF" stroke="#2E6B5E" stroke-width="2.5" />
      <text x="${(bx + labelDx).toFixed(1)}" y="${Math.max(pad.top + 14, by - 10).toFixed(1)}" text-anchor="${labelAnchor}" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#2E6B5E">Break-even: Yr ${result.breakEvenYears.toFixed(1)}</text>
    `;
  }

  const endEv = result.yearly[10];
  const endGas = result.yearly[10];

  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="10-Year Cumulative EV versus Gas Cost Comparison Chart">
    <title>10-Year Cumulative Cost: EV vs. Gas</title>
    <desc>Cumulative upfront delta, charger install, fuel, and maintenance costs from Year 0 to Year 10.</desc>
    <rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF" />
    ${gridLines}
    <line x1="${pad.left}" y1="${pad.top + innerH}" x2="${width - pad.right}" y2="${pad.top + innerH}" stroke="#1F2933" stroke-width="1.25" />
    ${xTicks}
    ${crossoverMarkup}
    <polyline fill="none" stroke="#C25934" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" points="${gasPoints}" />
    <polyline fill="none" stroke="#2E6B5E" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" points="${evPoints}" />
    <circle cx="${x(10).toFixed(1)}" cy="${y(endGas.gasCum).toFixed(1)}" r="4" fill="#C25934" />
    <circle cx="${x(10).toFixed(1)}" cy="${y(endEv.evCum).toFixed(1)}" r="4" fill="#2E6B5E" />
    <g transform="translate(${pad.left}, 12)">
      <line x1="0" y1="0" x2="18" y2="0" stroke="#2E6B5E" stroke-width="3" />
      <text x="24" y="4" font-family="Source Sans 3, sans-serif" font-size="12" font-weight="600" fill="#1F2933">EV Cumulative (${fmtCurrency(endEv.evCum)})</text>
      <line x1="210" y1="0" x2="228" y2="0" stroke="#C25934" stroke-width="3" />
      <text x="234" y="4" font-family="Source Sans 3, sans-serif" font-size="12" font-weight="600" fill="#1F2933">Gas Cumulative (${fmtCurrency(endGas.gasCum)})</text>
    </g>
  </svg>`;
}

/**
 * 2. Paint Calculator
 */
export function calculatePaint(raw = {}) {
  const lengthFt = clamp(raw.lengthFt ?? 14, 1, 200);
  const widthFt = clamp(raw.widthFt ?? 12, 1, 200);
  const wallHeightFt = clamp(raw.wallHeightFt ?? 9, 5, 30);
  const coats = Math.round(clamp(raw.coats ?? 2, 1, 4));
  const doors = Math.round(clamp(raw.doors ?? 2, 0, 20));
  const windows = Math.round(clamp(raw.windows ?? 2, 0, 30));
  const includeCeiling = Boolean(raw.includeCeiling);
  const includePrimer = Boolean(raw.includePrimer);
  const coverageSqFtPerGal = clamp(raw.coverageSqFtPerGal ?? 350, 150, 500);
  const pricePerGal = clamp(raw.pricePerGal ?? 42, 10, 150);
  const primerPricePerGal = clamp(raw.primerPricePerGal ?? 28, 10, 100);

  const perimeterFt = 2 * (lengthFt + widthFt);
  const grossWallSqFt = perimeterFt * wallHeightFt;
  const deductionsSqFt = doors * 21 + windows * 15;
  const netWallSqFt = Math.max(0, grossWallSqFt - deductionsSqFt);
  const ceilingSqFt = includeCeiling ? lengthFt * widthFt : 0;
  const paintableSqFtPerCoat = netWallSqFt + ceilingSqFt;
  const totalPaintSqFt = paintableSqFtPerCoat * coats;

  const exactPaintGallons = totalPaintSqFt / coverageSqFtPerGal;
  const paintGallons = totalPaintSqFt > 0 ? Math.ceil(exactPaintGallons) : 0;
  const primerGallons =
    includePrimer && paintableSqFtPerCoat > 0
      ? Math.ceil(paintableSqFtPerCoat / 300)
      : 0;

  const tapeFeet = perimeterFt * 2 + doors * 17 + windows * 14;
  const tapeRolls = Math.max(1, Math.ceil(tapeFeet / 180));
  const rollerCovers = Math.max(
    2,
    Math.ceil(paintGallons / 2) + (includePrimer ? 1 : 0)
  );
  const dropCloths = Math.max(1, Math.ceil((lengthFt * widthFt) / 108));

  const paintCost = paintGallons * pricePerGal;
  const primerCost = primerGallons * primerPricePerGal;
  const suppliesCost = tapeRolls * 8 + rollerCovers * 6 + dropCloths * 14 + 26;
  const totalCost = paintCost + primerCost + suppliesCost;

  return {
    inputs: {
      lengthFt,
      widthFt,
      wallHeightFt,
      coats,
      doors,
      windows,
      includeCeiling,
      includePrimer,
      coverageSqFtPerGal,
      pricePerGal,
    },
    perimeterFt,
    grossWallSqFt,
    deductionsSqFt,
    netWallSqFt,
    ceilingSqFt,
    paintableSqFtPerCoat,
    totalPaintSqFt,
    exactPaintGallons,
    paintGallons,
    primerGallons,
    tapeRolls,
    rollerCovers,
    dropCloths,
    paintCost,
    primerCost,
    suppliesCost,
    totalCost,
  };
}

/**
 * 3. Flooring & Tile Calculator
 */
export function calculateFlooring(raw = {}) {
  const rooms =
    Array.isArray(raw.rooms) && raw.rooms.length > 0
      ? raw.rooms.map((r, i) => ({
          name: r.name || `Room ${i + 1}`,
          lengthFt: clamp(r.lengthFt ?? 15, 0, 500),
          widthFt: clamp(r.widthFt ?? 12, 0, 500),
        }))
      : [{ name: 'Main Room', lengthFt: 15, widthFt: 12 }];

  const sqFtPerBox = clamp(raw.sqFtPerBox ?? 20, 4, 100);
  const wastePct = clamp(raw.wastePct ?? 10, 0, 35);
  const pricePerSqFt = clamp(raw.pricePerSqFt ?? 3.75, 0.5, 50);
  const includeUnderlayment = raw.includeUnderlayment !== false;
  const underlaymentPricePerSqFt = clamp(raw.underlaymentPricePerSqFt ?? 0.65, 0, 5);
  const transitionCount = Math.round(clamp(raw.transitionCount ?? 2, 0, 30));
  const transitionPrice = clamp(raw.transitionPrice ?? 28, 0, 150);

  const netSqFt = rooms.reduce((sum, r) => sum + r.lengthFt * r.widthFt, 0);
  const wasteSqFt = netSqFt * (wastePct / 100);
  const totalSqFt = netSqFt + wasteSqFt;
  const boxesNeeded = totalSqFt > 0 ? Math.ceil(totalSqFt / sqFtPerBox) : 0;
  const purchasedSqFt = boxesNeeded * sqFtPerBox;
  const materialCost = purchasedSqFt * pricePerSqFt;

  const underlaymentRolls =
    includeUnderlayment && netSqFt > 0
      ? Math.ceil((netSqFt * 1.05) / 100)
      : 0;
  const underlaymentCost = includeUnderlayment
    ? underlaymentRolls * 100 * underlaymentPricePerSqFt
    : 0;
  const transitionCost = transitionCount * transitionPrice;
  const totalCost = materialCost + underlaymentCost + transitionCost;

  return {
    inputs: {
      rooms,
      sqFtPerBox,
      wastePct,
      pricePerSqFt,
      includeUnderlayment,
      transitionCount,
    },
    netSqFt,
    wasteSqFt,
    totalSqFt,
    boxesNeeded,
    purchasedSqFt,
    materialCost,
    underlaymentRolls,
    underlaymentCost,
    transitionCost,
    totalCost,
  };
}

/**
 * 4. Concrete Calculator (Slab, Footing, Column/Sonotube, Post Holes)
 */
export function calculateConcrete(raw = {}) {
  const mode = ['slab', 'footing', 'column', 'posthole'].includes(raw.mode)
    ? raw.mode
    : 'slab';
  const lengthFt = clamp(raw.lengthFt ?? 12, 0.5, 500);
  const widthFt = clamp(raw.widthFt ?? 10, 0.5, 500);
  const thicknessIn = clamp(raw.thicknessIn ?? 4, 1, 48);
  const diameterIn = clamp(raw.diameterIn ?? 10, 4, 48);
  const depthFt = clamp(raw.depthFt ?? 3, 0.5, 20);
  const quantity = Math.round(clamp(raw.quantity ?? 1, 1, 200));
  const includeOverage = raw.includeOverage !== false;
  const bag80Price = clamp(raw.bag80Price ?? 6.75, 2, 25);
  const readyMixPerYd = clamp(raw.readyMixPerYd ?? 165, 80, 400);

  let unitCuFt = 0;
  if (mode === 'slab' || mode === 'footing') {
    unitCuFt = lengthFt * widthFt * (thicknessIn / 12);
  } else {
    const radiusFt = diameterIn / 2 / 12;
    unitCuFt = Math.PI * radiusFt * radiusFt * depthFt;
  }

  const baseCuFt = unitCuFt * quantity;
  const totalCuFt = includeOverage ? baseCuFt * 1.1 : baseCuFt;
  const cubicYards = totalCuFt / 27;

  // Standard dry-mix concrete yields: 40lb = 0.30 cu ft, 60lb = 0.45 cu ft, 80lb = 0.60 cu ft
  const bags40 = totalCuFt > 0 ? Math.ceil(totalCuFt / 0.3) : 0;
  const bags60 = totalCuFt > 0 ? Math.ceil(totalCuFt / 0.45) : 0;
  const bags80 = totalCuFt > 0 ? Math.ceil(totalCuFt / 0.6) : 0;

  const totalWeightLbs80 = bags80 * 80;
  const diyBagCost = bags80 * bag80Price;
  const readyMixCost = Math.max(1, cubicYards) * readyMixPerYd;
  const recommendation =
    cubicYards >= 1.25
      ? 'Ready-Mix Truck Recommended'
      : 'DIY Bagged Mix Recommended';

  return {
    inputs: {
      mode,
      lengthFt,
      widthFt,
      thicknessIn,
      diameterIn,
      depthFt,
      quantity,
      includeOverage,
      bag80Price,
      readyMixPerYd,
    },
    baseCuFt,
    totalCuFt,
    cubicYards,
    bags40,
    bags60,
    bags80,
    totalWeightLbs80,
    diyBagCost,
    readyMixCost,
    recommendation,
  };
}

/**
 * 5. AC BTU & Mini-Split Sizing Calculator
 */
export function calculateAcBtu(raw = {}) {
  const sqFt = clamp(raw.sqFt ?? 450, 50, 6000);
  const ceilingHeightFt = clamp(raw.ceilingHeightFt ?? 9, 7, 24);
  const climateZone = ['hot', 'mixed', 'cold'].includes(raw.climateZone)
    ? raw.climateZone
    : 'mixed';
  const sunExposure = ['shaded', 'average', 'sunny'].includes(raw.sunExposure)
    ? raw.sunExposure
    : 'average';
  const isKitchen = Boolean(raw.isKitchen);
  const occupants = Math.round(clamp(raw.occupants ?? 2, 1, 20));
  const elecCentsKwh = clamp(raw.elecCentsKwh ?? 16.5, 5, 75);
  const hoursPerDay = clamp(raw.hoursPerDay ?? 8, 1, 24);
  const daysPerMonth = clamp(raw.daysPerMonth ?? 30, 1, 31);
  const seer2 = clamp(raw.seer2 ?? 15, 8, 30);

  const baseBtu = Math.max(5000, sqFt * 20);
  const ceilingMultiplier =
    ceilingHeightFt > 8 ? 1 + (ceilingHeightFt - 8) * 0.1 : 1.0;
  const climateMultiplier =
    climateZone === 'hot' ? 1.15 : climateZone === 'cold' ? 0.9 : 1.0;
  const sunMultiplier =
    sunExposure === 'sunny' ? 1.1 : sunExposure === 'shaded' ? 0.9 : 1.0;
  const kitchenAddon = isKitchen ? 4000 : 0;
  const occupantAddon = Math.max(0, occupants - 2) * 600;

  const exactBtu = Math.round(
    baseBtu * ceilingMultiplier * climateMultiplier * sunMultiplier +
      kitchenAddon +
      occupantAddon
  );

  const standardSizes = [
    5000, 6000, 8000, 10000, 12000, 14000, 18000, 24000, 30000, 36000, 42000,
    48000, 60000,
  ];
  const recommendedBtu =
    standardSizes.find((s) => s >= exactBtu) ??
    Math.ceil(exactBtu / 6000) * 6000;

  const exactTonnage = exactBtu / 12000;
  const recommendedTonnage = recommendedBtu / 12000;

  // Power draw in kW = BTU/hr / (SEER2 * 1000), multiplied by 0.72 average compressor duty cycle
  const peakKw = exactBtu / (seer2 * 1000);
  const monthlyKwh = peakKw * hoursPerDay * daysPerMonth * 0.72;
  const monthlyCost = monthlyKwh * (elecCentsKwh / 100);
  const seasonalCost = monthlyCost * 4;

  return {
    inputs: {
      sqFt,
      ceilingHeightFt,
      climateZone,
      sunExposure,
      isKitchen,
      occupants,
      elecCentsKwh,
      hoursPerDay,
      daysPerMonth,
      seer2,
    },
    baseBtu,
    exactBtu,
    recommendedBtu,
    exactTonnage,
    recommendedTonnage,
    peakKw,
    monthlyKwh,
    monthlyCost,
    seasonalCost,
  };
}

/**
 * 6. Solar Payback & 25-Year Cashflow Calculator
 */
export function calculateSolarPayback(raw = {}) {
  const monthlyBill = clamp(raw.monthlyBill ?? 185, 30, 2500);
  const elecCentsKwh = clamp(raw.elecCentsKwh ?? 16.5, 6, 75);
  const peakSunHours = clamp(raw.peakSunHours ?? 5.0, 2.5, 7.5);
  const shadeFactor = clamp(raw.shadeFactor ?? 1.0, 0.5, 1.0);
  const costPerWatt = clamp(raw.costPerWatt ?? 2.95, 1.5, 6.0);
  const utilityInflationPct = clamp(raw.utilityInflationPct ?? 3.5, 0, 12);
  const includeBattery = Boolean(raw.includeBattery);
  const batteryCost = clamp(raw.batteryCost ?? 12500, 0, 35000);
  const incentivePct = clamp(raw.incentivePct ?? 0, 0, 60);
  const fixedRebate = clamp(raw.fixedRebate ?? 0, 0, 25000);
  const gridCo2LbsPerKwh = clamp(raw.gridCo2LbsPerKwh ?? 0.855, 0.05, 2.5);

  const elecDollarKwh = elecCentsKwh / 100;
  const annualKwhUsage = (monthlyBill / elecDollarKwh) * 12;

  // Standard 0.82 NREL PVWatts derate factor for inverter, wiring, and heat loss
  const annualKwhPerKw = peakSunHours * 365 * 0.82 * shadeFactor;
  const rawKw = (annualKwhUsage * 0.95) / annualKwhPerKw;
  const recommendedKw = Math.max(2.0, Math.round(rawKw * 2) / 2);

  const year1ProductionKwh = recommendedKw * annualKwhPerKw;
  const offsetPct = Math.min(100, (year1ProductionKwh / annualKwhUsage) * 100);

  const solarGrossCost = recommendedKw * 1000 * costPerWatt;
  const grossSystemCost = solarGrossCost + (includeBattery ? batteryCost : 0);
  const incentiveAmount = grossSystemCost * (incentivePct / 100) + fixedRebate;
  const netSystemCost = Math.max(0, grossSystemCost - incentiveAmount);

  const year1Savings = year1ProductionKwh * elecDollarKwh;

  let cumulative = -netSystemCost;
  let paybackYears = null;
  let total25YrKwh = 0;
  const cashflow = [{ year: 0, annualSavings: 0, cumulative }];

  for (let y = 1; y <= 25; y += 1) {
    // 0.5% annual solar panel degradation
    const prodY = year1ProductionKwh * Math.pow(0.995, y - 1);
    const rateY = elecDollarKwh * Math.pow(1 + utilityInflationPct / 100, y - 1);
    const annualSavings = prodY * rateY;
    const prev = cumulative;
    cumulative += annualSavings;
    total25YrKwh += prodY;

    if (paybackYears === null && prev < 0 && cumulative >= 0 && annualSavings > 0) {
      paybackYears = y - 1 + -prev / annualSavings;
    }

    cashflow.push({ year: y, annualSavings, cumulative });
  }

  if (netSystemCost === 0) paybackYears = 0;

  const netSavings25Yr = cumulative;
  const lifetimeCo2Tons = (total25YrKwh * gridCo2LbsPerKwh) / 2204.62;

  return {
    inputs: {
      monthlyBill,
      elecCentsKwh,
      peakSunHours,
      shadeFactor,
      costPerWatt,
      utilityInflationPct,
      includeBattery,
      batteryCost,
      incentivePct,
      fixedRebate,
    },
    annualKwhUsage,
    recommendedKw,
    year1ProductionKwh,
    offsetPct,
    grossSystemCost,
    incentiveAmount,
    netSystemCost,
    year1Savings,
    paybackYears,
    netSavings25Yr,
    lifetimeCo2Tons,
    cashflow,
  };
}

/**
 * Pure SVG 25-Year Cumulative Solar Cashflow & Payback Bar Chart
 */
export function renderSolarCashflowSvg(result) {
  const width = 640;
  const height = 290;
  const pad = { top: 26, right: 20, bottom: 42, left: 68 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const minVal = Math.min(-5000, ...result.cashflow.map((d) => d.cumulative));
  const maxVal = Math.max(10000, ...result.cashflow.map((d) => d.cumulative));
  const range = maxVal - minVal || 1;

  const y = (val) => pad.top + ((maxVal - val) / range) * innerH;
  const zeroY = y(0);

  const barStep = innerW / result.cashflow.length;
  const barW = Math.max(8, barStep * 0.68);

  const bars = result.cashflow
    .map((d, i) => {
      const bx = pad.left + i * barStep + (barStep - barW) / 2;
      const by = d.cumulative >= 0 ? y(d.cumulative) : zeroY;
      const bh = Math.max(1, Math.abs(y(d.cumulative) - zeroY));
      const fill = d.cumulative >= 0 ? '#2E6B5E' : '#C25934';
      return `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="${fill}" rx="1.5" />`;
    })
    .join('');

  let xTicks = '';
  for (let yr = 0; yr <= 25; yr += 5) {
    const px = pad.left + yr * barStep + barStep / 2;
    xTicks += `<text x="${px.toFixed(1)}" y="${height - 14}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#697480">Yr ${yr}</text>`;
  }

  const yLabels = [minVal, 0, maxVal / 2, maxVal];
  const gridLines = yLabels
    .map((v) => {
      const py = y(v);
      const label = v === 0 ? '$0' : `${v < 0 ? '-' : ''}$${Math.round(Math.abs(v) / 1000)}k`;
      return `
        <line x1="${pad.left}" y1="${py.toFixed(1)}" x2="${width - pad.right}" y2="${py.toFixed(1)}" stroke="${v === 0 ? '#1F2933' : '#DFDAD0'}" stroke-width="${v === 0 ? '1.35' : '1'}" />
        <text x="${pad.left - 10}" y="${(py + 4).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#697480">${label}</text>
      `;
    })
    .join('');

  const paybackText =
    result.paybackYears !== null
      ? `Payback: Year ${result.paybackYears.toFixed(1)}`
      : 'Payback > 25 yrs';

  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="25-Year Cumulative Solar Cashflow and Payback Bar Chart">
    <title>25-Year Cumulative Solar Net Cashflow</title>
    <desc>Yearly cumulative net cashflow from initial installation cost through 25 years of utility bill savings.</desc>
    <rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF" />
    ${gridLines}
    ${bars}
    ${xTicks}
    <g transform="translate(${pad.left}, 12)">
      <rect x="0" y="-6" width="12" height="10" fill="#C25934" rx="1.5" />
      <text x="18" y="3" font-family="Source Sans 3, sans-serif" font-size="12" font-weight="600" fill="#1F2933">Net Investment</text>
      <rect x="130" y="-6" width="12" height="10" fill="#2E6B5E" rx="1.5" />
      <text x="148" y="3" font-family="Source Sans 3, sans-serif" font-size="12" font-weight="600" fill="#1F2933">Net Profit (${paybackText})</text>
    </g>
  </svg>`;
}
