// ---------------------------------------------------------------------------
// Illustration
// ---------------------------------------------------------------------------

// Night picture: forced by illustration_theme, else Home Assistant's dark mode alone (a light theme keeps the day
// picture after sunset).
export const isNight = (hass, config) => {
  const theme = config?.illustration_theme;
  if (theme === "night") return true;
  if (theme === "day") return false;
  return !!hass?.themes?.darkMode;
};

// State of the next hour → picture: the sun and white clouds when dry, the walker's umbrella closed; grey clouds coming in
// from the right, the umbrella open, when rain is near; rain all over the street, with puddles, when it rains; plain
// clouds when the forecast is unknown.
export const SCENE_KIND = { dry: "dry", soon: "soon", raining: "rain", stopping: "rain", stale: "idle", unknown: "idle", unavailable: "idle" };
export const STARS = [[212, 10], [228, 34], [270, 8], [296, 20], [318, 8], [356, 12], [378, 26], [424, 12]];

// The banner picture, 230 × 90 (x 200 to 430), drawn at the right of the banner over its pavement (y 80 to 90) and fading
// in after the text: a street with its lamp, a row of houses and a walker. `level` (1–3) sets how many drops fall. No
// ids, so that two cards on a page never share one.
export const rainSceneSvg = (kind, level, night) => {
  const k = (day, dark) => (night ? dark : day);
  const wet = kind === "soon" || kind === "rain";
  // The houses, coloured on a dry day, grey behind the rain.
  const houses = [[300, 46, 16], [318, 38, 18], [338, 50, 14], [354, 42, 20], [376, 48, 16], [394, 40, 20], [414, 50, 16]]
    .map(([x, y, w], i) => {
      const wall = wet ? k("#8fa5b8", "#2a3a50") : [k("#f0c9a0", "#2a3a50"), k("#e8b48c", "#2f4058"), k("#cfdde8", "#26354a")][i % 3];
      const roof = wet ? k("#7a91a6", "#24334a") : k("#c9704b", "#24334a");
      const window = wet && !night ? "" : `<rect x="${x + w / 2 - 2.5}" y="${y + 6}" width="5" height="6" rx=".6" fill="${k("#bfe2f7", "#ffd86b")}"${wet ? "" : ' stroke="#fff" stroke-width="1.6"'}/>`;
      return `<g${wet ? ' opacity=".75"' : ""}><rect x="${x}" y="${y}" width="${w}" height="${80 - y}" fill="${wall}"/><path d="M${x - 1} ${y}l${w / 2 + 1} -7l${w / 2 + 1} 7Z" fill="${roof}"/>${window}</g>`;
    })
    .join("");
  const count = [10, 10, 16, 24][Math.max(0, Math.min(3, level || 3))];
  const drops = Array.from({ length: count }, (_, i) => {
    const x = 212 + (i * 218) / count;
    return `<path class="rc-drop r${i % 4}" d="M${x.toFixed(1)} 30l-2.5 8"/>`;
  }).join("");
  const puddle = (x, y, r) => `<ellipse class="rc-puddle" cx="${x}" cy="${y}" rx="${r}" ry="2" fill="${k("#c4dcef", "#6f93b8")}"/>`;
  const clouds = {
    dry: `<g class="rc-cloud drift"><g transform="translate(236 18) scale(0.6)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><g transform="translate(334 14) scale(0.7)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g></g>`,
    idle: `<g class="rc-cloud drift"><g transform="translate(236 18) scale(0.6)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><g transform="translate(334 14) scale(0.7)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g></g>`,
    soon: `<g transform="translate(236 18) scale(0.6)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><g class="rc-cloud approach"><path d="M340 30L330 76M352 34L342 78M364 30L354 76M376 34L366 78M388 30L378 76M400 34L390 78M412 30L402 76M424 34L414 78" stroke="${k("#2f7fc4", "#8fb8e6")}" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 7" opacity=".85"/><g transform="translate(420 16) scale(1.5)"><g fill="${k("#8090a2", "#3d4c63")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.22"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#55657a", "#263247")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><g transform="translate(364 19) scale(1.35)"><g fill="${k("#8090a2", "#3d4c63")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.22"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#55657a", "#263247")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g></g>`,
    rain: `<g class="rc-cloud"><g transform="translate(420 16) scale(1.5)"><g fill="${k("#8090a2", "#3d4c63")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.22"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#55657a", "#263247")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><g transform="translate(364 19) scale(1.35)"><g fill="${k("#8090a2", "#3d4c63")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.22"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#55657a", "#263247")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><g transform="translate(246 18) scale(1.35)"><g fill="${k("#8090a2", "#3d4c63")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.22"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#55657a", "#263247")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><g transform="translate(304 15) scale(1.25)"><g fill="${k("#8090a2", "#3d4c63")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.22"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#55657a", "#263247")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g></g>`,
  }[kind];
  const walker = wet
    ? `<g transform="translate(296 80) scale(1.15)"><ellipse cx="0" cy="0" rx="8" ry="1.5" fill="#000" opacity=".2"/><path d="M-2.2 -10L-3 -1.5M2.2 -10L3.2 -1.5" stroke="#2b3950" stroke-width="2.6" stroke-linecap="round"/><path d="M-5 -1h3.5M1.8 -1h3.6" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/><path d="M-4 -23h8l2.2 13.5h-12.4Z" fill="#ffc531"/><path d="M0 -23v13" stroke="#d99a00" stroke-width=".7"/><circle cx="0" cy="-27.5" r="3.7" fill="#f0c09a"/><path d="M-3.9 -27a3.9 3.9 0 0 1 7.8 -1.5q-3 -1 -5 .3q-1 2.5 -2.3 3.2Z" fill="#6b4027"/><path d="M3 -20L7 -24V-42" stroke="#7b8794" stroke-width="1.3" fill="none"/><path d="M-11 -37a18 14 0 0 1 36 0q-3 -2.5 -6 0q-3 -2.5 -6 0q-3 -2.5 -6 0q-3 -2.5 -6 0q-3 -2.5 -6 0q-3 -2.5 -6 0Z" fill="#ef4444"/><path d="M7 -51Q0 -46 1 -37M7 -51Q14 -46 13 -37" stroke="#b91c1c" stroke-width=".8" fill="none"/></g>`
    : `<g transform="translate(286 80) scale(1.15)"><ellipse cx="0" cy="0" rx="9" ry="1.5" fill="#000" opacity=".18"/><path d="M-2.5 -13V-2M2.5 -13V-2" stroke="#33476b" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-2.5 -.8h-2.5M2.5 -.8h2.5" stroke="#24384f" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-5.5 -27q0 -3 3 -3h5q3 0 3 3l1 14h-13Z" fill="#ffc531"/><path d="M-6 -26l-2 9M6 -26l3 8" stroke="#ffc531" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="-35" r="4.6" fill="#f0c09a"/><path d="M-4.9 -34.5a4.9 4.9 0 0 1 9.8 -1q-4 .3 -6 -1.3q-1.5 2 -3.8 2.3Z" fill="#5b3a26"/></g><path d="M297 80L302 52" stroke="#e5383b" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M302 52q0 -5 4 -4" stroke="#7b8794" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="rc-scene ${kind}" viewBox="200 0 230 90" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    ${night ? STARS.map(([x, y], i) => `<circle class="rc-star${i % 3 ? "" : " tw"}" cx="${x}" cy="${y}" r=".7"/>`).join("") : ""}
    ${kind === "dry" ? `${night ? `<circle cx="400" cy="17" r="19.5" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k("0.26", "0.14")}"/><circle cx="400" cy="17" r="6.5" fill="#f1ecd2"/><g fill="#d6cfae" opacity=".8"><circle cx="398" cy="15.5" r="1.56"/><circle cx="402.2" cy="18.4" r="1.95"/><circle cx="399.4" cy="20.4" r="0.97"/></g>` : `<circle cx="400" cy="17" r="22.5" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k("0.26", "0.14")}"/><circle cx="400" cy="17" r="7.5" fill="#ffb400"/>`}` : ""}
    ${kind === "rain" ? "" : clouds}
    ${houses}
    <path d="M250 80V30M246 80h8" stroke="${k("#46525f", "#7b8794")}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M250 32q0 -6 8 -6" stroke="${k("#46525f", "#7b8794")}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M253 26h10l-2 6h-6Z" fill="${k("#46525f", "#7b8794")}"/>${night ? `<circle cx="258" cy="33" r="10" fill="#ffe27a" opacity=".3"/>` : `<circle cx="258" cy="33" r="6" fill="#ffe27a" opacity=".3"/>`}<circle cx="258" cy="33" r="2.4" fill="#ffe27a"/>
    ${kind === "rain" ? `${clouds}<g class="rc-drops" stroke="${k("#2f7fc4", "#8fb8e6")}" stroke-width="1.6" stroke-linecap="round">${drops}</g>${puddle(258, 85, 16)}${puddle(350, 84, 16)}${puddle(392, 86, 20)}` : ""}
    <g class="rc-walker">${walker}</g>
  </svg>`;
};


// The picture fades in right of the header's text, whatever its length and the card's width: --sf0 and --sf1 are where
// the fade starts and ends in the picture. `limit`: the share of the picture the text may cover at most.
export const fitScene = (root, text, limit) => {
  const banner = root?.querySelector?.(".banner");
  const box = banner?.querySelector?.(".rc-scene")?.getBoundingClientRect?.();
  if (!box?.width || !banner.style?.setProperty) return;
  let end = 0;
  for (const n of banner.querySelectorAll(text)) {
    const range = document.createRange();
    range.selectNodeContents(n);
    end = Math.max(end, Math.min(n.getBoundingClientRect().right, range.getBoundingClientRect().right));
  }
  const from = Math.round(Math.min(Math.max(end - box.left - 4, 0), box.width * limit));
  banner.style.setProperty("--sf0", `${from}px`);
  banner.style.setProperty("--sf1", `${from + Math.round(box.width * 0.15)}px`);
};

// The banner: sky gradient (greyer when rain is near), the picture at the right on a 10 px pavement, the title and subtitle on the sky at the
// left. Colours day and night; the animations stop with prefers-reduced-motion (BASE_STYLE).
export const BANNER_STYLE = `
  .banner { position: relative; overflow: hidden; height: 90px; --rc-g: 10px; --rc-scene-w: min(200px, 54%);
            --rc-sky-text: #0d2a45; --rc-sky-muted: #3b5b78; color: var(--rc-sky-text);
            background: linear-gradient(#e3f2fd, #9fd0f5); }
  .banner:has(.idle) { background: linear-gradient(#e6edf4, #c3d0dd); }
  .banner:has(.soon) { background: linear-gradient(#e3ebf3, #b9cadb); }
  .banner:has(.rain) { background: linear-gradient(#d3dde7, #a9bacb); }
  .banner.night { --rc-sky-text: #fff; --rc-sky-muted: rgba(255,255,255,.78);
                  background: linear-gradient(#14233f, #294468); }
  .banner.night:has(.soon, .rain) { background: linear-gradient(#111b2f, #243650); }
  /* --rc-scene-w is the width the text leaves the picture, which fades in after it; --k its scale. */
  .rc-scene { position: absolute; right: 0; bottom: 0; width: calc(230px * var(--k, 1)); height: calc(90px * var(--k, 1)); overflow: hidden;
              -webkit-mask-image: linear-gradient(90deg, transparent var(--sf0, 0px), #000 var(--sf1, 34px)); mask-image: linear-gradient(90deg, transparent var(--sf0, 0px), #000 var(--sf1, 34px)); }
  .rc-ground { position: absolute; left: 0; right: 0; bottom: 0; height: var(--rc-g);
               background: linear-gradient(#a3afb9, #a3afb9) 0 0 / 100% 1px no-repeat, repeating-linear-gradient(90deg, #a9b4be 0 1px, #bcc6ce 1px 24px); }
  .night .rc-ground { background: linear-gradient(#2b323c, #2b323c) 0 0 / 100% 1px no-repeat, repeating-linear-gradient(90deg, #2f3742 0 1px, #434d5a 1px 24px); }
  .htext { position: absolute; z-index: 1; left: 0; top: 0; bottom: var(--rc-g); right: calc(var(--rc-scene-w) + 4px);
           display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 14px; min-width: 0; }
  .htext .titles { min-width: 0; }
  .banner .name { font-size: 16px; font-weight: 500; }
  .banner .sub { font-size: 13px; color: var(--rc-sky-muted); }
  .banner .type-icon { background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(47,128,237,.18); }
  .banner .type-icon svg { fill: color-mix(in srgb, var(--rc-tint) 85%, #0d2a45); }
  .banner.night .type-icon { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
  .banner.night .type-icon svg { fill: color-mix(in srgb, var(--rc-tint) 70%, #fff); }
  /* The mini card's detail button: 24 px frosted round in the banner's top right corner. */
  .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; margin: 0; border: 0; color: #33506b;
                  background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
  .banner .zoom .icon { width: 16px; height: 16px; }
  .banner .zoom:hover { background: rgba(255,255,255,.75); color: #33506b; }
  .banner.night .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
  .banner.night .zoom:hover { background: rgba(255,255,255,.22); color: #fff; }
  /* The status pill on the title's row or under the subtitle: see .trow in BASE_STYLE and _fitPill. */
  .htext .titles { flex: 1 1 auto; }
  .banner .chip { line-height: 16px;
                  background: color-mix(in srgb, var(--c, var(--rc-accent)) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c, var(--rc-accent)) 45%, #0d2a45); }
  .banner.night .chip { background: color-mix(in srgb, var(--c, var(--rc-accent)) 30%, rgba(8,18,38,.55)); color: color-mix(in srgb, var(--c, var(--rc-accent)) 35%, #ffffff); }
  .banner .sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .rc-star { fill: #fff; opacity: .8; } .rc-star.tw { animation: rc-twinkle 3.2s ease-in-out infinite alternate; }
  .rc-cloud.drift { animation: rc-drift 7s ease-in-out infinite alternate; }
  .rc-cloud.approach { animation: rc-approach 6s ease-in-out infinite alternate; }
  .rc-drop { opacity: 0; animation: rc-rain .8s linear infinite; }
  .rc-drop.r1 { animation-delay: -.2s; } .rc-drop.r2 { animation-delay: -.4s; } .rc-drop.r3 { animation-delay: -.6s; }
  .rc-puddle { opacity: .8; transform-box: fill-box; transform-origin: center; animation: rc-puddle 2.4s ease-in-out infinite; }
  @keyframes rc-rain { from { transform: translate(3px, -8px); opacity: 0; } 30% { opacity: .9; } to { transform: translate(-13px, 42px); opacity: 0; } }
  @keyframes rc-approach { from { transform: translateX(0); } to { transform: translateX(-16px); } }
  @keyframes rc-drift { from { transform: translateX(0); } to { transform: translateX(-6px); } }
  @keyframes rc-puddle { 50% { transform: scaleX(1.12); } }
  @keyframes rc-twinkle { from { opacity: .35; } to { opacity: 1; } }
  /* Narrow card: a smaller picture leaves room for the title; very narrow: the sky and the pavement alone. */
  @container rc-card (max-width: 340px) { .banner { --k: .75; } }
  @container rc-card (max-width: 300px) { .banner { --rc-scene-w: 42%; } }
  /* Very narrow card: no room for the picture beside the text, the sky and the pavement stay. */
  @container rc-card (max-width: 220px) { .rc-scene { display: none; } .htext { right: 36px; } }
`;
