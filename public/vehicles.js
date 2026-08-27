// Animated construction vehicles that drift across the two vehicle lanes.
// Pure inline SVG + Web Animations API — no image assets needed.

const Vehicles = (() => {
  // Each SVG is drawn facing RIGHT by default (front of vehicle on the right).
  // When a vehicle travels right-to-left it gets flipped (scaleX(-1)) so it
  // still faces the direction it's driving.
  const SVGS = {
    dumpTruck: `
      <svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="15" y="35" width="120" height="34" rx="3" fill="#ffc400"/>
        <polygon points="135,30 175,30 190,50 190,68 135,68" fill="#e0a800"/>
        <rect x="140" y="40" width="24" height="16" fill="#2a2a2a"/>
        <rect x="10" y="55" width="130" height="6" fill="#1a1a1a"/>
        <circle cx="45" cy="78" r="14" fill="#161616"/>
        <circle cx="45" cy="78" r="6" fill="#555"/>
        <circle cx="115" cy="78" r="14" fill="#161616"/>
        <circle cx="115" cy="78" r="6" fill="#555"/>
        <circle cx="168" cy="78" r="14" fill="#161616"/>
        <circle cx="168" cy="78" r="6" fill="#555"/>
      </svg>`,
    excavator: `
      <svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="20" y="70" width="120" height="12" rx="4" fill="#1a1a1a"/>
        <rect x="30" y="45" width="80" height="28" rx="4" fill="#ffc400"/>
        <rect x="40" y="52" width="26" height="16" fill="#2a2a2a"/>
        <polygon points="95,50 150,30 158,38 108,58" fill="#e0a800"/>
        <polygon points="150,30 175,45 168,52 145,40" fill="#e0a800"/>
        <polygon points="172,42 190,48 186,62 170,58" fill="#c98f00"/>
        <circle cx="45" cy="82" r="9" fill="#2f2f2f"/>
        <circle cx="65" cy="82" r="9" fill="#2f2f2f"/>
        <circle cx="85" cy="82" r="9" fill="#2f2f2f"/>
        <circle cx="105" cy="82" r="9" fill="#2f2f2f"/>
      </svg>`,
    bulldozer: `
      <svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="25" y="72" width="110" height="10" rx="4" fill="#1a1a1a"/>
        <rect x="45" y="42" width="70" height="30" rx="3" fill="#ffc400"/>
        <rect x="55" y="48" width="22" height="16" fill="#2a2a2a"/>
        <polygon points="140,35 158,40 158,80 140,80" fill="#8a8a8a"/>
        <rect x="150" y="30" width="8" height="52" fill="#5a5a5a"/>
        <rect x="20" y="80" width="120" height="8" rx="3" fill="#333"/>
        <circle cx="45" cy="86" r="6" fill="#111"/>
        <circle cx="70" cy="86" r="6" fill="#111"/>
        <circle cx="95" cy="86" r="6" fill="#111"/>
        <circle cx="120" cy="86" r="6" fill="#111"/>
      </svg>`,
    craneTruck: `
      <svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="15" y="50" width="90" height="20" rx="3" fill="#ffc400"/>
        <rect x="105" y="38" width="30" height="32" rx="3" fill="#e0a800"/>
        <rect x="112" y="44" width="16" height="14" fill="#2a2a2a"/>
        <rect x="55" y="20" width="8" height="35" fill="#5a5a5a"/>
        <line x1="59" y1="24" x2="150" y2="46" stroke="#5a5a5a" stroke-width="6" stroke-linecap="round"/>
        <line x1="150" y1="46" x2="150" y2="66" stroke="#333" stroke-width="2"/>
        <circle cx="45" cy="80" r="13" fill="#161616"/>
        <circle cx="45" cy="80" r="5" fill="#555"/>
        <circle cx="120" cy="80" r="13" fill="#161616"/>
        <circle cx="120" cy="80" r="5" fill="#555"/>
      </svg>`,
    forklift: `
      <svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="40" y="45" width="60" height="28" rx="3" fill="#ffc400"/>
        <rect x="48" y="50" width="20" height="16" fill="#2a2a2a"/>
        <rect x="95" y="20" width="6" height="60" fill="#4a4a4a"/>
        <rect x="108" y="20" width="6" height="60" fill="#4a4a4a"/>
        <rect x="100" y="62" width="45" height="6" fill="#8a8a8a"/>
        <rect x="100" y="70" width="45" height="6" fill="#8a8a8a"/>
        <circle cx="55" cy="82" r="10" fill="#161616"/>
        <circle cx="55" cy="82" r="4" fill="#555"/>
        <circle cx="88" cy="82" r="10" fill="#161616"/>
        <circle cx="88" cy="82" r="4" fill="#555"/>
      </svg>`,
  };

  const KEYS = Object.keys(SVGS);

  function spawn(lane) {
    if (!lane || lane.dataset.paused === 'true') return;
    const key = KEYS[Math.floor(Math.random() * KEYS.length)];
    const rtl = Math.random() < 0.5;

    const el = document.createElement('div');
    el.className = 'vehicle';
    el.innerHTML = SVGS[key];

    const size = 70 + Math.random() * 30; // px height, width scales via viewBox
    el.style.height = `${size}px`;
    if (rtl) el.style.transform = 'scaleX(-1)';

    lane.appendChild(el);

    const laneWidth = lane.clientWidth || window.innerWidth;
    const vehicleWidth = size * 2; // viewBox is 200x100, so width ~= 2x height
    const startX = rtl ? laneWidth + vehicleWidth : -vehicleWidth;
    const endX = rtl ? -vehicleWidth : laneWidth + vehicleWidth;
    const duration = 14000 + Math.random() * 10000; // 14-24s crossing

    el.style.left = `${startX}px`;

    const anim = el.animate(
      [{ left: `${startX}px` }, { left: `${endX}px` }],
      { duration, easing: 'linear', fill: 'forwards' }
    );
    anim.onfinish = () => el.remove();
  }

  function scheduleLoop(lane, minGap, maxGap) {
    const tick = () => {
      spawn(lane);
      const gap = minGap + Math.random() * (maxGap - minGap);
      setTimeout(tick, gap);
    };
    // Stagger the very first spawn so both lanes don't start in sync.
    setTimeout(tick, 500 + Math.random() * 3000);
  }

  function init() {
    const top = document.getElementById('vehicleLaneTop');
    const bottom = document.getElementById('vehicleLaneBottom');
    if (top) scheduleLoop(top, 5000, 11000);
    if (bottom) scheduleLoop(bottom, 6000, 13000);
  }

  return { init };
})();

// Script tag sits at the end of <body>, so the lane elements above it are
// already in the DOM — no need to wait for DOMContentLoaded.
Vehicles.init();
