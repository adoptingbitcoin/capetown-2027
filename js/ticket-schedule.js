/* ------------------------------------------------------------------
 * Ticket schedule: countdown + prices in one place.
 *
 * Each phase runs until its deadline. The countdown ticks down to the
 * deadline of the phase that is currently live, and the ticket cards
 * (title + sats price) show that same phase's values.
 * When a deadline passes, the next phase takes over automatically --
 * no deploy needed.
 *
 * Deadlines are anchored to South African Standard Time (SAST, UTC+2,
 * no DST) so the countdown is identical regardless of the visitor's
 * local timezone.
 *
 * >>> EDIT PRICES AND TITLES HERE AND NOWHERE ELSE. <<<
 * Prices are denominated in sats and mirror the Pretix product list
 * (https://pretix.twentyone.ist/abct/2027/). The markup is rewritten
 * from these numbers, so the values hard-coded in the HTML are only a
 * first paint.
 * ------------------------------------------------------------------ */

const TICKET_PHASES = [
  {
    deadline: '2026-07-31T23:59:59+02:00',
    tiers: {
      local: { title: 'Earlybird Local',              price: 103000 },
      intl:  { title: 'Earlybird International',      price: 279000 },
      vip:   { title: 'Earlybird VIP',                price: 827000 }
    }
  },
  {
    deadline: '2026-08-31T23:59:59+02:00',
    tiers: {
      local: { title: 'Local',                        price: 155000 },
      intl:  { title: 'International (Lank Early)',   price: 300000 },
      vip:   { title: 'VIP',                          price: 1033000 }
    }
  },
  {
    deadline: '2026-09-30T23:59:59+02:00',
    tiers: {
      local: { title: 'Local',                        price: 155000 },
      intl:  { title: 'International (Kak Early)',    price: 341000 },
      vip:   { title: 'VIP',                          price: 1033000 }
    }
  },
  {
    deadline: '2026-10-31T23:59:59+02:00',
    tiers: {
      local: { title: 'Local',                        price: 155000 },
      intl:  { title: 'International (Lekker Early)', price: 403000 },
      vip:   { title: 'VIP',                          price: 1033000 }
    }
  },
  {
    deadline: '2026-11-30T23:59:59+02:00',
    tiers: {
      local: { title: 'Local',                        price: 155000 },
      intl:  { title: 'International (Kief Early)',   price: 486000 },
      vip:   { title: 'VIP',                          price: 1033000 }
    }
  },
  {
    deadline: '2026-12-31T23:59:59+02:00',
    tiers: {
      local: { title: 'Local Ticket',                 price: 155000 },
      intl:  { title: 'International (Now Now)',      price: 589000 },
      vip:   { title: 'VIP',                          price: 1033000 }
    }
  },
  {
    deadline: '2027-01-31T23:59:59+02:00',
    tiers: {
      local: { title: 'Local Ticket',                 price: 155000 },
      intl:  { title: 'International (Just Now)',     price: 692000 },
      vip:   { title: 'VIP',                          price: 1033000 }
    }
  },
  {
    deadline: '2027-02-27T23:59:59+02:00',
    tiers: {
      local: { title: 'Local Ticket',                 price: 155000 },
      intl:  { title: 'International (Ag Man)',       price: 796000 },
      vip:   { title: 'VIP',                          price: 1033000 }
    }
  }
];

/* Fallback tier order, used only for ticket cards that predate the
   data-tier attribute (first card = local, second = intl, third = vip). */
const TIER_ORDER = ['local', 'intl', 'vip'];

(function () {
  'use strict';

  const phases = TICKET_PHASES.map(p => ({
    time: new Date(p.deadline).getTime(),
    tiers: p.tiers
  })).sort((a, b) => a.time - b.time);

  let phaseIndex = -1;      // index of the phase currently on sale

  function currentPhase() {
    const now = Date.now();
    const i = phases.findIndex(p => p.time > now);
    return i === -1 ? phases.length - 1 : i;   // past the last deadline: hold the final prices
  }

  /* ---------------- prices ---------------- */

  // 155000 -> '155,000<span class="price-decimal"> sats</span>'
  function formatSats(sats) {
    return sats.toLocaleString('en-US') + '<span class="price-decimal"> sats</span>';
  }

  function tierOf(card, index) {
    return card.getAttribute('data-tier') || TIER_ORDER[index] || null;
  }

  function renderPrices() {
    const tiers = phases[phaseIndex].tiers;

    document.querySelectorAll('.ticket-price').forEach((priceEl, index) => {
      const key = tierOf(priceEl, index);
      const tier = key && tiers[key];
      if (!tier) return;

      priceEl.innerHTML = formatSats(tier.price);

      // The title lives in the same .tickets-texts block as the price.
      const card = priceEl.closest('.tickets-texts') || priceEl.parentNode;
      const titleEl = card && card.querySelector('.ticket-title');
      if (titleEl && tier.title) titleEl.innerText = tier.title;
    });
  }

  /* ---------------- countdown ---------------- */

  function startCountdown() {
    const daysEl = document.querySelector('#js-timer-days');
    const hoursEl = document.querySelector('#js-timer-hours');
    const minutesEl = document.querySelector('#js-timer-minutes');
    const secondsEl = document.querySelector('#js-timer-seconds');
    if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

    const pad = n => n.toString().padStart(2, '0');

    function tick() {
      const now = Date.now();
      const deadline = phases[phaseIndex].time;
      const distance = deadline - now;

      if (distance <= 0) {
        // Phase is over: roll onto the next one (prices and titles included).
        const next = currentPhase();
        if (next !== phaseIndex) {
          phaseIndex = next;
          renderPrices();
        }
        if (phases[phaseIndex].time <= now) {
          // Nothing left on the calendar -- stop at zero.
          daysEl.innerText = hoursEl.innerText = '00';
          minutesEl.innerText = secondsEl.innerText = '00';
        }
        return;
      }

      daysEl.innerText = pad(Math.floor(distance / (1000 * 60 * 60 * 24)));
      hoursEl.innerText = pad(Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)));
      minutesEl.innerText = pad(Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)));
      secondsEl.innerText = pad(Math.floor((distance % (1000 * 60)) / 1000));
    }

    tick();                  // paint immediately, don't wait a second
    setInterval(tick, 1000);
  }

  /* ---------------- boot ---------------- */

  function init() {
    phaseIndex = currentPhase();
    renderPrices();
    startCountdown();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
