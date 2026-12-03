import {
  calculateEvVsGas,
  renderEvCrossoverSvg,
  calculatePaint,
  calculateFlooring,
  calculateConcrete,
  calculateAcBtu,
  calculateSolarPayback,
  renderSolarCashflowSvg,
  fmtCurrency,
  fmtNumber,
} from './calculators.js';

function track(eventName, params) {
  if (window.HomeMathTrack && typeof window.HomeMathTrack.track === 'function') {
    window.HomeMathTrack.track(eventName, params);
  }
}

function debounce(fn, ms = 450) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function setText(root, selector, value) {
  const el = root.querySelector(selector);
  if (el) el.textContent = value;
}

function initNav() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
}

/* -------------------------------------------------------------------------- */
/* 1. EV vs. Gas True Cost & Payback Calculator                               */
/* -------------------------------------------------------------------------- */
function initEvCalculator(root) {
  const stateSelect = root.querySelector('#ev-state');
  const annualMilesEl = root.querySelector('#ev-miles');
  const homePctEl = root.querySelector('#ev-home-pct');
  const homePctLabel = root.querySelector('#ev-home-pct-label');
  const elecEl = root.querySelector('#ev-elec');
  const publicEl = root.querySelector('#ev-public');
  const gasEl = root.querySelector('#ev-gas');
  const evEffEl = root.querySelector('#ev-eff');
  const gasMpgEl = root.querySelector('#ev-mpg');
  const priceDeltaEl = root.querySelector('#ev-price-delta');
  const chargerEl = root.querySelector('#ev-charger');
  const maintEl = root.querySelector('#ev-maint');
  const presetBtns = Array.from(root.querySelectorAll('[data-preset-id]'));
  const chartBox = root.querySelector('#ev-chart');
  const stateTipBox = root.querySelector('#ev-state-tip');
  const shareBtn = root.querySelector('#ev-share-btn');
  const printBtn = root.querySelector('#ev-print-btn');
  const toastEl = root.querySelector('#ev-toast');

  let activePresetId = root.dataset.defaultPreset || 'model-y-vs-rav4';

  const trackCalcDebounced = debounce((res) => {
    track('tool_calculated', {
      tool: 'ev_vs_gas',
      state: stateSelect ? stateSelect.value : 'US',
      preset: activePresetId,
      annual_savings: Math.round(res.annualFuelSavings),
      ten_year_net: Math.round(res.tenYearNetSavings),
    });
  }, 600);

  function getSelectedOption() {
    if (!stateSelect) return null;
    return stateSelect.options[stateSelect.selectedIndex] || null;
  }

  function applyStateRates(silent = false) {
    const opt = getSelectedOption();
    if (!opt) return;
    if (opt.dataset.elec) elecEl.value = opt.dataset.elec;
    if (opt.dataset.gas) gasEl.value = opt.dataset.gas;
    if (stateTipBox && opt.dataset.tip) {
      stateTipBox.innerHTML = `<strong>${opt.textContent} Insight:</strong> ${opt.dataset.tip}`;
    }
    if (!silent) {
      track('state_selected', {
        tool: 'ev_vs_gas',
        state: opt.value,
        elec_cents: Number(opt.dataset.elec || 0),
        gas_price: Number(opt.dataset.gas || 0),
      });
    }
  }

  function setActivePreset(presetId, applyValues = true, silent = false) {
    activePresetId = presetId;
    presetBtns.forEach((btn) => {
      const match = btn.dataset.presetId === presetId;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-pressed', String(match));
      if (match && applyValues && presetId !== 'custom') {
        evEffEl.value = btn.dataset.evEff;
        gasMpgEl.value = btn.dataset.gasMpg;
        priceDeltaEl.value = btn.dataset.priceDelta;
        maintEl.value = btn.dataset.maint;
        chargerEl.value = btn.dataset.charger;
      }
    });
    if (!silent) {
      track('preset_selected', { tool: 'ev_vs_gas', preset: presetId });
    }
  }

  function readParams() {
    const opt = getSelectedOption();
    return {
      annualMiles: Number(annualMilesEl.value),
      homeChargingPct: Number(homePctEl.value),
      elecCentsKwh: Number(elecEl.value),
      publicCentsKwh: Number(publicEl.value),
      gasDollarGal: Number(gasEl.value),
      evMiPerKwh: Number(evEffEl.value),
      gasMpg: Number(gasMpgEl.value),
      priceDelta: Number(priceDeltaEl.value),
      chargerInstallCost: Number(chargerEl.value),
      annualMaintSavings: Number(maintEl.value),
      gridCo2LbsPerKwh: Number(opt?.dataset.co2 || 0.855),
    };
  }

  function render(fireTracking = true) {
    if (homePctLabel) homePctLabel.textContent = `${homePctEl.value}% home`;
    const res = calculateEvVsGas(readParams());

    setText(root, '#out-ev-fuel-yr', fmtCurrency(res.annualEvFuelCost));
    setText(root, '#out-gas-fuel-yr', fmtCurrency(res.annualGasFuelCost));
    setText(
      root,
      '#out-fuel-savings-yr',
      `${res.annualFuelSavings >= 0 ? '+' : ''}${fmtCurrency(res.annualFuelSavings)}/yr`
    );
    setText(
      root,
      '#out-5yr-net',
      `${res.fiveYearNetSavings >= 0 ? '+' : ''}${fmtCurrency(res.fiveYearNetSavings)}`
    );
    setText(
      root,
      '#out-10yr-net',
      `${res.tenYearNetSavings >= 0 ? '+' : ''}${fmtCurrency(res.tenYearNetSavings)}`
    );

    let breakEvenLabel = 'Beyond 10 yrs';
    if (res.breakEvenYears === 0) {
      breakEvenLabel = 'Day 1 (Immediate)';
    } else if (res.breakEvenYears !== null && res.breakEvenYears <= 15) {
      breakEvenLabel = `Year ${res.breakEvenYears.toFixed(1)}`;
    }
    setText(root, '#out-breakeven', breakEvenLabel);
    setText(root, '#out-co2-10yr', `${res.tenYearCo2SavedMetricTons.toFixed(1)} t`);
    setText(
      root,
      '#out-co2-yr',
      `${fmtNumber(res.annualCo2SavedLbs)} lbs CO₂/yr saved`
    );

    setText(root, '#out-cost-100-ev', fmtCurrency(res.costPer100MilesEv, 2));
    setText(root, '#out-cost-100-gas', fmtCurrency(res.costPer100MilesGas, 2));
    setText(root, '#out-blended-rate', `${res.blendedElecCentsKwh.toFixed(1)}¢/kWh`);
    setText(root, '#out-annual-kwh', `${fmtNumber(res.annualKwh)} kWh`);
    setText(root, '#out-annual-gal', `${fmtNumber(res.annualGallons)} gal`);
    setText(root, '#out-upfront-delta', fmtCurrency(res.upfrontDelta));

    if (chartBox) {
      chartBox.innerHTML = renderEvCrossoverSvg(res);
    }

    if (fireTracking) trackCalcDebounced(res);
  }

  // Restore shareable URL params if present
  const qs = new URLSearchParams(window.location.search);
  if (qs.has('state') && stateSelect) {
    const code = qs.get('state').toUpperCase();
    if (Array.from(stateSelect.options).some((o) => o.value === code)) {
      stateSelect.value = code;
      applyStateRates(true);
    }
  }
  if (qs.has('preset')) setActivePreset(qs.get('preset'), true, true);
  if (qs.has('miles')) annualMilesEl.value = qs.get('miles');
  if (qs.has('home')) homePctEl.value = qs.get('home');
  if (qs.has('elec')) elecEl.value = qs.get('elec');
  if (qs.has('pub')) publicEl.value = qs.get('pub');
  if (qs.has('gas')) gasEl.value = qs.get('gas');
  if (qs.has('evEff')) evEffEl.value = qs.get('evEff');
  if (qs.has('mpg')) gasMpgEl.value = qs.get('mpg');
  if (qs.has('delta')) priceDeltaEl.value = qs.get('delta');
  if (qs.has('charger')) chargerEl.value = qs.get('charger');
  if (qs.has('maint')) maintEl.value = qs.get('maint');

  if (stateSelect) {
    stateSelect.addEventListener('change', () => {
      applyStateRates(false);
      render(true);
    });
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setActivePreset(btn.dataset.presetId, true, false);
      render(true);
    });
  });

  [
    annualMilesEl,
    homePctEl,
    elecEl,
    publicEl,
    gasEl,
    evEffEl,
    gasMpgEl,
    priceDeltaEl,
    chargerEl,
    maintEl,
  ].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => {
      if ([evEffEl, gasMpgEl, priceDeltaEl, maintEl].includes(el)) {
        setActivePreset('custom', false, true);
      }
      render(true);
    });
  });

  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      const p = new URLSearchParams({
        state: stateSelect ? stateSelect.value : 'CA',
        preset: activePresetId,
        miles: annualMilesEl.value,
        home: homePctEl.value,
        elec: elecEl.value,
        pub: publicEl.value,
        gas: gasEl.value,
        evEff: evEffEl.value,
        mpg: gasMpgEl.value,
        delta: priceDeltaEl.value,
        charger: chargerEl.value,
        maint: maintEl.value,
      });
      const shareUrl = `${window.location.origin}${window.location.pathname}?${p.toString()}`;
      window.history.replaceState({}, '', `?${p.toString()}`);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(
          () => {
            if (toastEl) toastEl.textContent = 'Shareable URL copied to clipboard.';
          },
          () => {
            if (toastEl) toastEl.textContent = 'URL updated in address bar — copy to share.';
          }
        );
      } else if (toastEl) {
        toastEl.textContent = 'URL updated in address bar — copy to share.';
      }
      track('tool_calculated', { tool: 'ev_vs_gas', action: 'share_url' });
    });
  }

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      track('shopping_list_printed', {
        tool: 'ev_vs_gas',
        state: stateSelect ? stateSelect.value : 'US',
      });
      window.print();
    });
  }

  render(false);
}

/* -------------------------------------------------------------------------- */
/* 2. Paint Calculator                                                        */
/* -------------------------------------------------------------------------- */
function initPaintCalculator(root) {
  const fields = {
    lengthFt: root.querySelector('#paint-len'),
    widthFt: root.querySelector('#paint-wid'),
    wallHeightFt: root.querySelector('#paint-height'),
    coats: root.querySelector('#paint-coats'),
    doors: root.querySelector('#paint-doors'),
    windows: root.querySelector('#paint-windows'),
    includeCeiling: root.querySelector('#paint-ceiling'),
    includePrimer: root.querySelector('#paint-primer'),
    coverageSqFtPerGal: root.querySelector('#paint-coverage'),
    pricePerGal: root.querySelector('#paint-price'),
  };
  const printBtn = root.querySelector('#paint-print-btn');

  const trackDebounced = debounce((res) => {
    track('tool_calculated', {
      tool: 'paint',
      gallons: res.paintGallons,
      total_cost: Math.round(res.totalCost),
    });
  }, 600);

  function render(fireTracking = true) {
    const res = calculatePaint({
      lengthFt: Number(fields.lengthFt.value),
      widthFt: Number(fields.widthFt.value),
      wallHeightFt: Number(fields.wallHeightFt.value),
      coats: Number(fields.coats.value),
      doors: Number(fields.doors.value),
      windows: Number(fields.windows.value),
      includeCeiling: fields.includeCeiling.checked,
      includePrimer: fields.includePrimer.checked,
      coverageSqFtPerGal: Number(fields.coverageSqFtPerGal.value),
      pricePerGal: Number(fields.pricePerGal.value),
    });

    setText(root, '#out-paint-gal', `${res.paintGallons} gal`);
    setText(root, '#out-paint-exact', `${res.exactPaintGallons.toFixed(2)} exact gal`);
    setText(root, '#out-paint-area', `${fmtNumber(res.totalPaintSqFt)} sq ft`);
    setText(root, '#out-paint-cost', fmtCurrency(res.totalCost));
    setText(root, '#out-paint-primer', `${res.primerGallons} gal`);

    setText(root, '#out-wall-net', `${fmtNumber(res.netWallSqFt)} sq ft`);
    setText(root, '#out-ceiling-area', `${fmtNumber(res.ceilingSqFt)} sq ft`);
    setText(root, '#out-deductions', `-${fmtNumber(res.deductionsSqFt)} sq ft`);
    setText(root, '#out-paint-only-cost', fmtCurrency(res.paintCost));
    setText(root, '#out-primer-only-cost', fmtCurrency(res.primerCost));
    setText(root, '#out-supplies-cost', fmtCurrency(res.suppliesCost));

    // Update printable Home Depot / Lowe's supply checklist quantities
    setText(root, '#chk-paint-qty', `${res.paintGallons} gallon${res.paintGallons === 1 ? '' : 's'}`);
    setText(
      root,
      '#chk-primer-qty',
      res.primerGallons > 0
        ? `${res.primerGallons} gallon${res.primerGallons === 1 ? '' : 's'}`
        : 'Not selected (0)'
    );
    setText(root, '#chk-tape-qty', `${res.tapeRolls} roll${res.tapeRolls === 1 ? '' : 's'} (60 yd)`);
    setText(root, '#chk-roller-qty', `${res.rollerCovers} covers (9", 3/8" nap)`);
    setText(root, '#chk-cloth-qty', `${res.dropCloths} cloth${res.dropCloths === 1 ? '' : 's'} (9×12 ft)`);

    if (fireTracking) trackDebounced(res);
  }

  Object.values(fields).forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => render(true));
    el.addEventListener('change', () => render(true));
  });

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      track('shopping_list_printed', { tool: 'paint' });
      window.print();
    });
  }

  render(false);
}

/* -------------------------------------------------------------------------- */
/* 3. Flooring & Tile Calculator                                              */
/* -------------------------------------------------------------------------- */
function initFlooringCalculator(root) {
  const rowsContainer = root.querySelector('#floor-rooms');
  const addRoomBtn = root.querySelector('#floor-add-room');
  const boxSqFtEl = root.querySelector('#floor-box-sqft');
  const priceEl = root.querySelector('#floor-price');
  const underlaymentEl = root.querySelector('#floor-underlayment');
  const transitionsEl = root.querySelector('#floor-transitions');
  const wasteBtns = Array.from(root.querySelectorAll('[data-waste]'));
  const printBtn = root.querySelector('#floor-print-btn');

  let wastePct = 10;

  const trackDebounced = debounce((res) => {
    track('tool_calculated', {
      tool: 'flooring',
      boxes: res.boxesNeeded,
      waste_pct: wastePct,
      total_cost: Math.round(res.totalCost),
    });
  }, 600);

  function readRooms() {
    return Array.from(rowsContainer.querySelectorAll('.room-row')).map((row, idx) => ({
      name: row.querySelector('[data-room-name]')?.value || `Room ${idx + 1}`,
      lengthFt: Number(row.querySelector('[data-room-len]')?.value || 0),
      widthFt: Number(row.querySelector('[data-room-wid]')?.value || 0),
    }));
  }

  function bindRow(row) {
    row.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', () => render(true));
    });
    const rmBtn = row.querySelector('[data-remove-room]');
    if (rmBtn) {
      rmBtn.addEventListener('click', () => {
        if (rowsContainer.querySelectorAll('.room-row').length > 1) {
          row.remove();
          render(true);
        }
      });
    }
  }

  function render(fireTracking = true) {
    const res = calculateFlooring({
      rooms: readRooms(),
      sqFtPerBox: Number(boxSqFtEl.value),
      wastePct,
      pricePerSqFt: Number(priceEl.value),
      includeUnderlayment: underlaymentEl.checked,
      transitionCount: Number(transitionsEl.value),
    });

    setText(root, '#out-floor-boxes', `${res.boxesNeeded} boxes`);
    setText(root, '#out-floor-bought', `${fmtNumber(res.purchasedSqFt)} sq ft billed`);
    setText(root, '#out-floor-total-sqft', `${fmtNumber(res.totalSqFt, 1)} sq ft`);
    setText(root, '#out-floor-cost', fmtCurrency(res.totalCost));
    setText(root, '#out-floor-net', `${fmtNumber(res.netSqFt, 1)} sq ft`);
    setText(root, '#out-floor-waste', `${fmtNumber(res.wasteSqFt, 1)} sq ft (${wastePct}%)`);
    setText(root, '#out-floor-mat-cost', fmtCurrency(res.materialCost));
    setText(
      root,
      '#out-floor-under-cost',
      res.underlaymentRolls > 0
        ? `${fmtCurrency(res.underlaymentCost)} (${res.underlaymentRolls} rolls)`
        : '$0 (not included)'
    );
    setText(root, '#out-floor-trans-cost', fmtCurrency(res.transitionCost));

    if (fireTracking) trackDebounced(res);
  }

  rowsContainer.querySelectorAll('.room-row').forEach(bindRow);

  if (addRoomBtn) {
    addRoomBtn.addEventListener('click', () => {
      const count = rowsContainer.querySelectorAll('.room-row').length;
      if (count >= 6) return;
      const div = document.createElement('div');
      div.className = 'room-row';
      div.innerHTML = `
        <div class="field">
          <label>Room ${count + 1}</label>
          <input type="text" data-room-name value="Room ${count + 1}" />
        </div>
        <div class="field">
          <label>Length (ft)</label>
          <input type="number" data-room-len value="12" min="1" max="300" step="0.5" />
        </div>
        <div class="field">
          <label>Width (ft)</label>
          <input type="number" data-room-wid value="10" min="1" max="300" step="0.5" />
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-remove-room aria-label="Remove room">×</button>
      `;
      rowsContainer.appendChild(div);
      bindRow(div);
      render(true);
    });
  }

  wasteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      wastePct = Number(btn.dataset.waste);
      wasteBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      render(true);
    });
  });

  [boxSqFtEl, priceEl, underlaymentEl, transitionsEl].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => render(true));
    el.addEventListener('change', () => render(true));
  });

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      track('shopping_list_printed', { tool: 'flooring' });
      window.print();
    });
  }

  render(false);
}

/* -------------------------------------------------------------------------- */
/* 4. Concrete Calculator                                                     */
/* -------------------------------------------------------------------------- */
function initConcreteCalculator(root) {
  const modeBtns = Array.from(root.querySelectorAll('[data-concrete-mode]'));
  const rectFields = root.querySelector('#conc-rect-fields');
  const roundFields = root.querySelector('#conc-round-fields');
  const lenEl = root.querySelector('#conc-len');
  const widEl = root.querySelector('#conc-wid');
  const thickEl = root.querySelector('#conc-thick');
  const diaEl = root.querySelector('#conc-dia');
  const depthEl = root.querySelector('#conc-depth');
  const qtyEl = root.querySelector('#conc-qty');
  const overageEl = root.querySelector('#conc-overage');
  const bagPriceEl = root.querySelector('#conc-bag-price');
  const readyPriceEl = root.querySelector('#conc-ready-price');
  const printBtn = root.querySelector('#conc-print-btn');

  let mode = 'slab';

  const trackDebounced = debounce((res) => {
    track('tool_calculated', {
      tool: 'concrete',
      mode,
      cubic_yards: Number(res.cubicYards.toFixed(2)),
      bags_80lb: res.bags80,
    });
  }, 600);

  function updateModeVisibility() {
    const isRound = mode === 'column' || mode === 'posthole';
    if (rectFields) rectFields.hidden = isRound;
    if (roundFields) roundFields.hidden = !isRound;
  }

  function render(fireTracking = true) {
    const res = calculateConcrete({
      mode,
      lengthFt: Number(lenEl.value),
      widthFt: Number(widEl.value),
      thicknessIn: Number(thickEl.value),
      diameterIn: Number(diaEl.value),
      depthFt: Number(depthEl.value),
      quantity: Number(qtyEl.value),
      includeOverage: overageEl.checked,
      bag80Price: Number(bagPriceEl.value),
      readyMixPerYd: Number(readyPriceEl.value),
    });

    setText(root, '#out-conc-yd', `${res.cubicYards.toFixed(2)} yd³`);
    setText(root, '#out-conc-ft', `${res.totalCuFt.toFixed(1)} ft³`);
    setText(root, '#out-conc-80', `${fmtNumber(res.bags80)} bags`);
    setText(root, '#out-conc-60', `${fmtNumber(res.bags60)} bags`);
    setText(root, '#out-conc-40', `${fmtNumber(res.bags40)} bags`);
    setText(root, '#out-conc-weight', `${fmtNumber(res.totalWeightLbs80)} lbs`);
    setText(root, '#out-conc-bag-cost', fmtCurrency(res.diyBagCost));
    setText(root, '#out-conc-ready-cost', fmtCurrency(res.readyMixCost));
    setText(root, '#out-conc-rec', res.recommendation);

    if (fireTracking) trackDebounced(res);
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.concreteMode;
      modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (mode === 'posthole' && Number(qtyEl.value) === 1) qtyEl.value = '8';
      if (mode === 'slab' && Number(qtyEl.value) > 4) qtyEl.value = '1';
      updateModeVisibility();
      render(true);
    });
  });

  [lenEl, widEl, thickEl, diaEl, depthEl, qtyEl, overageEl, bagPriceEl, readyPriceEl].forEach(
    (el) => {
      if (!el) return;
      el.addEventListener('input', () => render(true));
      el.addEventListener('change', () => render(true));
    }
  );

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      track('shopping_list_printed', { tool: 'concrete', mode });
      window.print();
    });
  }

  updateModeVisibility();
  render(false);
}

/* -------------------------------------------------------------------------- */
/* 5. AC BTU & Mini-Split Calculator                                          */
/* -------------------------------------------------------------------------- */
function initAcBtuCalculator(root) {
  const fields = {
    sqFt: root.querySelector('#btu-sqft'),
    ceilingHeightFt: root.querySelector('#btu-ceiling'),
    climateZone: root.querySelector('#btu-climate'),
    sunExposure: root.querySelector('#btu-sun'),
    isKitchen: root.querySelector('#btu-kitchen'),
    occupants: root.querySelector('#btu-occupants'),
    elecCentsKwh: root.querySelector('#btu-elec'),
    hoursPerDay: root.querySelector('#btu-hours'),
    seer2: root.querySelector('#btu-seer'),
  };
  const printBtn = root.querySelector('#btu-print-btn');

  const trackDebounced = debounce((res) => {
    track('tool_calculated', {
      tool: 'ac_btu',
      recommended_btu: res.recommendedBtu,
      monthly_cost: Math.round(res.monthlyCost),
    });
  }, 600);

  function render(fireTracking = true) {
    const res = calculateAcBtu({
      sqFt: Number(fields.sqFt.value),
      ceilingHeightFt: Number(fields.ceilingHeightFt.value),
      climateZone: fields.climateZone.value,
      sunExposure: fields.sunExposure.value,
      isKitchen: fields.isKitchen.checked,
      occupants: Number(fields.occupants.value),
      elecCentsKwh: Number(fields.elecCentsKwh.value),
      hoursPerDay: Number(fields.hoursPerDay.value),
      seer2: Number(fields.seer2.value),
    });

    setText(root, '#out-btu-exact', `${fmtNumber(res.exactBtu)} BTU/hr`);
    setText(root, '#out-btu-rec', `${fmtNumber(res.recommendedBtu)} BTU`);
    setText(root, '#out-btu-tons', `${res.recommendedTonnage.toFixed(2)} Tons`);
    setText(root, '#out-btu-monthly', `${fmtCurrency(res.monthlyCost, 2)}/mo`);
    setText(root, '#out-btu-season', `${fmtCurrency(res.seasonalCost)} / 4-mo summer`);
    setText(root, '#out-btu-kwh', `${fmtNumber(res.monthlyKwh)} kWh/mo`);
    setText(root, '#out-btu-kw', `${res.peakKw.toFixed(2)} kW`);

    if (fireTracking) trackDebounced(res);
  }

  Object.values(fields).forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => render(true));
    el.addEventListener('change', () => render(true));
  });

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      track('shopping_list_printed', { tool: 'ac_btu' });
      window.print();
    });
  }

  render(false);
}

/* -------------------------------------------------------------------------- */
/* 6. Solar Payback Calculator                                                */
/* -------------------------------------------------------------------------- */
function initSolarCalculator(root) {
  const stateSelect = root.querySelector('#solar-state');
  const billEl = root.querySelector('#solar-bill');
  const elecEl = root.querySelector('#solar-elec');
  const sunEl = root.querySelector('#solar-sun');
  const shadeEl = root.querySelector('#solar-shade');
  const costWattEl = root.querySelector('#solar-cost-watt');
  const inflationEl = root.querySelector('#solar-inflation');
  const batteryEl = root.querySelector('#solar-battery');
  const incentivePctEl = root.querySelector('#solar-incentive-pct');
  const chartBox = root.querySelector('#solar-chart');
  const printBtn = root.querySelector('#solar-print-btn');

  const trackDebounced = debounce((res) => {
    track('tool_calculated', {
      tool: 'solar_payback',
      state: stateSelect ? stateSelect.value : 'US',
      kw: res.recommendedKw,
      net_25yr: Math.round(res.netSavings25Yr),
    });
  }, 600);

  function applyState(silent = false) {
    if (!stateSelect) return;
    const opt = stateSelect.options[stateSelect.selectedIndex];
    if (!opt) return;
    if (opt.dataset.elec) elecEl.value = opt.dataset.elec;
    if (opt.dataset.sun) sunEl.value = opt.dataset.sun;
    if (!silent) {
      track('state_selected', {
        tool: 'solar_payback',
        state: opt.value,
        peak_sun: Number(opt.dataset.sun || 0),
      });
    }
  }

  function render(fireTracking = true) {
    const opt = stateSelect ? stateSelect.options[stateSelect.selectedIndex] : null;
    const res = calculateSolarPayback({
      monthlyBill: Number(billEl.value),
      elecCentsKwh: Number(elecEl.value),
      peakSunHours: Number(sunEl.value),
      shadeFactor: Number(shadeEl.value),
      costPerWatt: Number(costWattEl.value),
      utilityInflationPct: Number(inflationEl.value),
      includeBattery: batteryEl.checked,
      incentivePct: Number(incentivePctEl.value),
      gridCo2LbsPerKwh: Number(opt?.dataset.co2 || 0.855),
    });

    setText(root, '#out-solar-kw', `${res.recommendedKw.toFixed(1)} kW`);
    setText(root, '#out-solar-payback', res.paybackYears !== null ? `${res.paybackYears.toFixed(1)} yrs` : '> 25 yrs');
    setText(root, '#out-solar-25yr', fmtCurrency(res.netSavings25Yr));
    setText(root, '#out-solar-yr1', `${fmtCurrency(res.year1Savings)}/yr`);
    setText(root, '#out-solar-gross', fmtCurrency(res.grossSystemCost));
    setText(root, '#out-solar-net-cost', fmtCurrency(res.netSystemCost));
    setText(root, '#out-solar-prod', `${fmtNumber(res.year1ProductionKwh)} kWh/yr (${Math.round(res.offsetPct)}% offset)`);
    setText(root, '#out-solar-co2', `${res.lifetimeCo2Tons.toFixed(1)} metric tons`);

    if (chartBox) {
      chartBox.innerHTML = renderSolarCashflowSvg(res);
    }

    if (fireTracking) trackDebounced(res);
  }

  // Allow preselecting state from ?state=CA links
  const qs = new URLSearchParams(window.location.search);
  if (qs.has('state') && stateSelect) {
    const code = qs.get('state').toUpperCase();
    if (Array.from(stateSelect.options).some((o) => o.value === code)) {
      stateSelect.value = code;
      applyState(true);
    }
  }

  if (stateSelect) {
    stateSelect.addEventListener('change', () => {
      applyState(false);
      render(true);
    });
  }

  [billEl, elecEl, sunEl, shadeEl, costWattEl, inflationEl, batteryEl, incentivePctEl].forEach(
    (el) => {
      if (!el) return;
      el.addEventListener('input', () => render(true));
      el.addEventListener('change', () => render(true));
    }
  );

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      track('shopping_list_printed', {
        tool: 'solar_payback',
        state: stateSelect ? stateSelect.value : 'US',
      });
      window.print();
    });
  }

  render(false);
}

/* -------------------------------------------------------------------------- */
/* 7. Owner Tracking Diagnostics Dashboard (/tracking-status/)                */
/* -------------------------------------------------------------------------- */
function initTrackingDiagnostics(root) {
  const api = window.HomeMathTrack;
  if (!api) return;

  const consentStateEl = root.querySelector('#diag-consent-state');
  const eventTableBody = root.querySelector('#diag-event-rows');
  const loadedBody = root.querySelector('#diag-loaded-scripts');

  function refresh() {
    if (consentStateEl) consentStateEl.textContent = api.getConsent();
    if (loadedBody) {
      const l = api.isLoaded();
      loadedBody.textContent = `GA4: ${l.ga4 ? 'Loaded' : 'Idle'} · Clarity: ${l.clarity ? 'Loaded' : 'Idle'} · GoatCounter: ${l.goatcounter ? 'Loaded' : 'Idle'} · AdSense: ${l.adsense ? 'Loaded' : 'Idle'}`;
    }
    if (eventTableBody) {
      const log = api.getEventLog();
      if (!log.length) {
        eventTableBody.innerHTML =
          '<tr><td colspan="5">No local events recorded yet. Click a test button above or use any calculator.</td></tr>';
      } else {
        eventTableBody.innerHTML = log
          .map(
            (item) => `
          <tr>
            <td class="mono">${item.ts.replace('T', ' ').slice(0, 19)}</td>
            <td class="mono">${item.event}</td>
            <td class="mono">${JSON.stringify(item.params)}</td>
            <td class="mono">${item.consent}</td>
            <td>${item.ga4Sent ? '<span class="status-ok">Sent</span>' : '<span class="status-off">Local Only</span>'}</td>
          </tr>
        `
          )
          .join('');
      }
    }
  }

  root.querySelectorAll('[data-test-event]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const evName = btn.dataset.testEvent;
      api.track(evName, { source: 'tracking_status_diagnostic', test: true });
      refresh();
    });
  });

  const grantBtn = root.querySelector('#diag-grant');
  const denyBtn = root.querySelector('#diag-deny');
  const resetBtn = root.querySelector('#diag-reset');
  const clearBtn = root.querySelector('#diag-clear-log');

  if (grantBtn) grantBtn.addEventListener('click', () => { api.setConsent('granted'); refresh(); });
  if (denyBtn) denyBtn.addEventListener('click', () => { api.setConsent('denied'); refresh(); });
  if (resetBtn) resetBtn.addEventListener('click', () => { api.resetConsent(); refresh(); });
  if (clearBtn) clearBtn.addEventListener('click', () => { api.clearEventLog(); refresh(); });

  window.addEventListener('hmp:eventlog', refresh);
  window.addEventListener('hmp:consent', refresh);
  refresh();
}

/* -------------------------------------------------------------------------- */
/* 8. Embed Mode (?embed=1) & Share / Iframe Embed Card                       */
/* -------------------------------------------------------------------------- */
function initEmbedMode() {
  const qs = new URLSearchParams(window.location.search);
  if (qs.get('embed') === '1') {
    document.documentElement.classList.add('embed-mode');
    document.body.classList.add('embed-mode');
  }
}

function buildCurrentShareUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete('embed');

  // If EV calculator is active on the page, capture live inputs into shareable URL
  const evRoot = document.querySelector('[data-calc="ev-vs-gas"]');
  if (evRoot) {
    const stateSelect = evRoot.querySelector('#ev-state');
    const activePreset = evRoot.querySelector('[data-preset-id].active');
    const map = [
      ['state', stateSelect?.value],
      ['preset', activePreset?.dataset.presetId],
      ['miles', evRoot.querySelector('#ev-miles')?.value],
      ['home', evRoot.querySelector('#ev-home-pct')?.value],
      ['elec', evRoot.querySelector('#ev-elec')?.value],
      ['pub', evRoot.querySelector('#ev-public')?.value],
      ['gas', evRoot.querySelector('#ev-gas')?.value],
      ['evEff', evRoot.querySelector('#ev-eff')?.value],
      ['mpg', evRoot.querySelector('#ev-mpg')?.value],
      ['delta', evRoot.querySelector('#ev-price-delta')?.value],
      ['charger', evRoot.querySelector('#ev-charger')?.value],
      ['maint', evRoot.querySelector('#ev-maint')?.value],
    ];
    for (const [k, v] of map) {
      if (v !== undefined && v !== null && String(v) !== '') {
        url.searchParams.set(k, String(v));
      }
    }
  }

  return url.toString();
}

function copyTextWithFallback(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => false
    );
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return Promise.resolve(ok);
  } catch (_) {
    return Promise.resolve(false);
  }
}

function initShareEmbed() {
  document.querySelectorAll('[data-share-embed]').forEach((card) => {
    const copyLinkBtn = card.querySelector('[data-copy-link]');
    const copyEmbedBtn = card.querySelector('[data-copy-embed]');
    const embedBox = card.querySelector('[data-embed-code]');
    const toast = card.querySelector('[data-share-toast]');

    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      clearTimeout(toast._timer);
      toast._timer = setTimeout(() => {
        toast.textContent = '';
      }, 4500);
    }

    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', () => {
        const shareUrl = buildCurrentShareUrl();
        copyTextWithFallback(shareUrl).then((ok) => {
          showToast(
            ok
              ? 'Result link copied to clipboard.'
              : 'Copy ready — use your browser address bar to share.'
          );
        });
        track('share_link_copied', { page: window.location.pathname });
      });
    }

    if (copyEmbedBtn && embedBox) {
      copyEmbedBtn.addEventListener('click', () => {
        embedBox.focus();
        embedBox.select();
        copyTextWithFallback(embedBox.value).then((ok) => {
          showToast(
            ok
              ? 'Iframe embed code copied — paste into WordPress, Ghost, or HTML.'
              : 'Embed code selected — press Ctrl+C / Cmd+C to copy.'
          );
        });
        track('embed_code_copied', { page: window.location.pathname });
      });
    }

    card.querySelectorAll('[data-share-network]').forEach((link) => {
      link.addEventListener('click', () => {
        track('share_social_click', {
          network: link.dataset.shareNetwork || 'unknown',
          page: window.location.pathname,
        });
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initEmbedMode();
  initNav();
  initShareEmbed();

  const evRoot = document.querySelector('[data-calc="ev-vs-gas"]');
  if (evRoot) initEvCalculator(evRoot);

  const paintRoot = document.querySelector('[data-calc="paint"]');
  if (paintRoot) initPaintCalculator(paintRoot);

  const floorRoot = document.querySelector('[data-calc="flooring"]');
  if (floorRoot) initFlooringCalculator(floorRoot);

  const concRoot = document.querySelector('[data-calc="concrete"]');
  if (concRoot) initConcreteCalculator(concRoot);

  const btuRoot = document.querySelector('[data-calc="ac-btu"]');
  if (btuRoot) initAcBtuCalculator(btuRoot);

  const solarRoot = document.querySelector('[data-calc="solar"]');
  if (solarRoot) initSolarCalculator(solarRoot);

  const diagRoot = document.querySelector('[data-calc="tracking-status"]');
  if (diagRoot) initTrackingDiagnostics(diagRoot);
});
