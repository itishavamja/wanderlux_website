/* ==========================================================================
   WanderLux Travel Agency – Trip Cost Calculator
   Formula:
     daily costs    = daily rate × travellers × days
     accommodation  = nightly room rate × rooms (2 travellers per room) × days
     package total  = (daily costs + accommodation) × travel style multiplier
     grand total    = package total + optional extras
   Example: 2 travellers to Bali for 5 days, Standard
     (150 × 2 × 5) + (190 × 1 × 5) = 1,500 + 950 = $2,450 × 1.0 = $2,450
   ========================================================================== */
'use strict';

/* Preset rates in AUD.
   daily         – meals, activities and local transport per traveller per day
   accommodation – one twin-share room per night
   flight        – return economy airfare per traveller from Melbourne */
const DESTINATIONS = {
  'sydney':      { name: 'Sydney', location: 'NSW, Australia', region: 'Domestic', daily: 160, accommodation: 220, flight: 180 },
  'uluru':       { name: 'Uluru', location: 'NT, Australia', region: 'Domestic', daily: 190, accommodation: 280, flight: 420 },
  'tropical-nq': { name: 'Tropical North Queensland', location: 'QLD, Australia', region: 'Domestic', daily: 170, accommodation: 240, flight: 350 },
  'bali':        { name: 'Bali', location: 'Indonesia', region: 'International', daily: 150, accommodation: 190, flight: 650 },
  'fiji':        { name: 'Fiji', location: 'South Pacific', region: 'International', daily: 170, accommodation: 260, flight: 600 },
  'auckland':    { name: 'Auckland', location: 'New Zealand', region: 'International', daily: 180, accommodation: 230, flight: 450 },
  'tokyo':       { name: 'Tokyo', location: 'Japan', region: 'International', daily: 230, accommodation: 280, flight: 1100 },
  'santorini':   { name: 'Santorini', location: 'Greece', region: 'International', daily: 240, accommodation: 340, flight: 1750 },
  'paris':       { name: 'Paris', location: 'France', region: 'International', daily: 260, accommodation: 320, flight: 1650 },
  'swiss-alps':  { name: 'the Swiss Alps', location: 'Switzerland', region: 'International', daily: 290, accommodation: 380, flight: 1700 },
  'maldives':    { name: 'the Maldives', location: 'Indian Ocean', region: 'International', daily: 280, accommodation: 520, flight: 1400 },
  'dubai':       { name: 'Dubai', location: 'United Arab Emirates', region: 'International', daily: 220, accommodation: 300, flight: 1200 },
  'new-york':    { name: 'New York', location: 'USA', region: 'International', daily: 270, accommodation: 360, flight: 1800 }
};

const TRAVEL_STYLES = {
  budget:   { label: 'Budget', multiplier: 0.75 },
  standard: { label: 'Standard', multiplier: 1 },
  luxury:   { label: 'Luxury', multiplier: 1.6 }
};

const EXTRAS = {
  flights:   { label: 'Return economy flights', price: null, perTraveller: true }, // price comes from the destination
  insurance: { label: 'Comprehensive travel insurance', price: 65, perTraveller: true },
  transfers: { label: 'Private airport transfers', price: 80, perTraveller: false },
  tours:     { label: 'Two guided day tours', price: 120, perTraveller: true }
};

const TRAVELLERS_PER_ROOM = 2;

const currency = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  maximumFractionDigits: 0
});

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/* ---------- Core calculation (pure function – no DOM access) ---------- */
function calculateTripCost({ destinationKey, travellers, days, styleKey, extras }) {
  const destination = DESTINATIONS[destinationKey];
  const style = TRAVEL_STYLES[styleKey];

  const rooms = Math.ceil(travellers / TRAVELLERS_PER_ROOM);
  const dailyCosts = destination.daily * travellers * days;
  const accommodation = destination.accommodation * rooms * days;
  const baseCost = dailyCosts + accommodation;
  const styleAdjustment = baseCost * style.multiplier - baseCost;

  const extraLines = extras.map((key) => {
    const extra = EXTRAS[key];
    const unitPrice = key === 'flights' ? destination.flight : extra.price;
    return {
      label: extra.perTraveller ? `${extra.label} (${currency.format(unitPrice)} × ${travellers})` : extra.label,
      amount: extra.perTraveller ? unitPrice * travellers : unitPrice
    };
  });

  const extrasTotal = extraLines.reduce((sum, line) => sum + line.amount, 0);
  const total = Math.round(baseCost + styleAdjustment + extrasTotal);

  return {
    destination,
    style,
    travellers,
    days,
    rooms,
    dailyCosts,
    accommodation,
    styleAdjustment: Math.round(styleAdjustment),
    extraLines,
    total,
    perPerson: Math.round(total / travellers)
  };
}

/* ---------- Page wiring ---------- */
const calculatorForm = document.getElementById('trip-calculator');

if (calculatorForm) {
  const destinationSelect = document.getElementById('destination');
  const budgetInput = document.getElementById('budget');
  const placeholder = document.getElementById('result-placeholder');
  const resultContent = document.getElementById('result-content');
  const totalOutput = document.getElementById('result-total');
  const perPersonOutput = document.getElementById('result-per-person');
  const noteOutput = document.getElementById('result-note');
  const breakdownBody = document.getElementById('breakdown-body');
  const breakdownTotal = document.getElementById('breakdown-total');
  const budgetMessage = document.getElementById('budget-msg');
  const bookLink = document.getElementById('book-trip-link');
  const announcer = document.getElementById('calc-announce');
  const resultCard = document.querySelector('.result-card');

  let hasCalculated = false;
  let displayedTotal = 0;

  populateDestinations();
  renderRatesTable();
  Validator.attachLiveValidation(calculatorForm);
  initSteppers();
  prefillFromUrl();

  document.getElementById('print-estimate').addEventListener('click', () => window.print());

  calculatorForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!Validator.validateForm(calculatorForm)) return;

    showResult(calculateTripCost(readForm()));
    hasCalculated = true;

    // On small screens the result sits below the form, so bring it into view
    if (window.matchMedia('(max-width: 959px)').matches) {
      resultCard.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  });

  // After the first calculation, update the estimate live as options change
  calculatorForm.addEventListener('input', recalculateIfReady);
  calculatorForm.addEventListener('change', recalculateIfReady);

  calculatorForm.addEventListener('reset', () => {
    // Wait for the browser to finish resetting the field values
    window.setTimeout(() => {
      Validator.clearValidation(calculatorForm);
      hasCalculated = false;
      displayedTotal = 0;
      resultContent.hidden = true;
      placeholder.hidden = false;
      announcer.textContent = 'The calculator has been reset.';
    });
  });

  function recalculateIfReady() {
    if (hasCalculated && Validator.isFormValid(calculatorForm)) {
      showResult(calculateTripCost(readForm()));
    }
  }

  function readForm() {
    return {
      destinationKey: destinationSelect.value,
      travellers: Number(document.getElementById('travellers').value),
      days: Number(document.getElementById('days').value),
      styleKey: calculatorForm.querySelector('input[name="style"]:checked').value,
      extras: Array.from(calculatorForm.querySelectorAll('input[name="extras"]:checked'), (box) => box.value)
    };
  }

  // Destination options are generated from DESTINATIONS so rates live in one place
  function populateDestinations() {
    const groups = {};
    Object.entries(DESTINATIONS).forEach(([key, destination]) => {
      if (!groups[destination.region]) {
        groups[destination.region] = document.createElement('optgroup');
        groups[destination.region].label = destination.region === 'Domestic' ? 'Australia (Domestic)' : 'International';
      }
      groups[destination.region].append(new Option(`${capitalise(destination.name)}, ${destination.location}`, key));
    });
    destinationSelect.append(...Object.values(groups));
  }

  function renderRatesTable() {
    const ratesBody = document.getElementById('rates-body');
    if (!ratesBody) return;

    Object.values(DESTINATIONS).forEach((destination) => {
      const row = ratesBody.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = `${capitalise(destination.name)}, ${destination.location}`;
      row.append(heading);
      [destination.region, destination.daily, destination.accommodation, destination.flight].forEach((value) => {
        row.insertCell().textContent = typeof value === 'number' ? currency.format(value) : value;
      });
    });
  }

  // The − / + buttons beside the number inputs
  function initSteppers() {
    calculatorForm.querySelectorAll('[data-step]').forEach((button) => {
      button.addEventListener('click', () => {
        const input = document.getElementById(button.dataset.target);
        const min = Number(input.min) || 1;
        const max = Number(input.max) || 99;
        const current = Number(input.value) || 0;
        input.value = Math.min(max, Math.max(min, current + Number(button.dataset.step)));
        input.dispatchEvent(new Event('input', { bubbles: true }));
        Validator.validateField(input);
      });
    });
  }

  // Package links (e.g. calculator.html?destination=bali&days=7) pre-fill the form
  function prefillFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const destination = params.get('destination');
    if (!destination || !DESTINATIONS[destination]) return;

    destinationSelect.value = destination;
    ['travellers', 'days'].forEach((name) => {
      const value = Number(params.get(name));
      const input = document.getElementById(name);
      if (Number.isInteger(value) && value >= Number(input.min) && value <= Number(input.max)) input.value = value;
    });
    const style = params.get('style');
    if (TRAVEL_STYLES[style]) calculatorForm.querySelector(`input[name="style"][value="${style}"]`).checked = true;

    if (Validator.isFormValid(calculatorForm)) {
      showResult(calculateTripCost(readForm()));
      hasCalculated = true;
    }
  }

  function addBreakdownRow(label, amount) {
    const row = breakdownBody.insertRow();
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = label;
    row.append(heading);
    row.insertCell().textContent = amount < 0 ? `−${currency.format(Math.abs(amount))}` : currency.format(amount);
  }

  function showResult(result) {
    const { destination, style, travellers, days, rooms } = result;
    const summary = `Estimated cost for ${plural(travellers, 'traveller')} to ${destination.name} for ${plural(days, 'day')}: ` +
      `${currency.format(result.total)} – ${style.label} Travel Package.`;

    placeholder.hidden = true;
    resultContent.hidden = false;

    animateTotal(result.total);
    perPersonOutput.textContent = `${currency.format(result.perPerson)} per person`;
    noteOutput.textContent = summary;

    breakdownBody.replaceChildren();
    addBreakdownRow(`Daily costs (${currency.format(destination.daily)} × ${plural(travellers, 'traveller')} × ${plural(days, 'day')})`, result.dailyCosts);
    addBreakdownRow(`Accommodation (${plural(rooms, 'room')} × ${plural(days, 'night')})`, result.accommodation);
    if (result.styleAdjustment !== 0) {
      addBreakdownRow(`${style.label} style adjustment (×${style.multiplier})`, result.styleAdjustment);
    }
    result.extraLines.forEach((line) => addBreakdownRow(line.label, line.amount));
    breakdownTotal.textContent = currency.format(result.total);

    showBudgetComparison(result.total);

    // Carries the estimate to the appointment form so the consultant sees it
    bookLink.href = `appointment.html?estimate=${encodeURIComponent(summary)}`;

    announcer.textContent = summary;
  }

  function showBudgetComparison(total) {
    const budget = Number(budgetInput.value);
    if (!budgetInput.value || budget <= 0) {
      budgetMessage.hidden = true;
      return;
    }

    const difference = Math.abs(budget - total);
    const within = total <= budget;
    budgetMessage.hidden = false;
    budgetMessage.className = `budget-msg ${within ? 'is-within' : 'is-over'}`;
    budgetMessage.replaceChildren();

    const icon = document.createElement('i');
    icon.className = `fa-solid ${within ? 'fa-circle-check' : 'fa-triangle-exclamation'}`;
    icon.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.textContent = within
      ? `Great news – this trip is ${currency.format(difference)} under your ${currency.format(budget)} budget.`
      : `This trip is ${currency.format(difference)} over your ${currency.format(budget)} budget. Try the Budget style or fewer days.`;

    budgetMessage.append(icon, text);
  }

  // Counts the total up (or down) from the previously displayed value
  function animateTotal(target) {
    const start = displayedTotal;
    displayedTotal = target;

    if (prefersReducedMotion || start === target) {
      totalOutput.textContent = currency.format(target);
      return;
    }

    const duration = 700;
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      totalOutput.textContent = currency.format(start + (target - start) * eased);
      if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }
}
