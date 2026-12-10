/* Sun Spectrum v0.1.3 */
(function (root) {
  "use strict";

  const VERSION = "0.1.3";
  const SVG_NS = "http://www.w3.org/2000/svg";

  // ---- The star (coordinates in the star's own units, -205 to 205) ----
  // Rays, clockwise from the top: [hue, saturation, lightness] of the colour each ray gives.
  const RAYS = [[0, 100, 47], [32, 100, 48], [50, 100, 49], [123, 62, 49], [223, 92, 47], [223, 92, 47], [264, 88, 33], [325, 100, 46]];
  const RAY_FILLS = ["#ee0000", "#f58000", "#fad200", "#30c838", "#0a46e6", "#0a46e6", "#4b0a9b", "#ec0090"];
  const RAY_PATHS = [
    "M0.0,-200.0 24.0,-107.0 -24.0,-107.0Z", "M141.4,-141.4 92.6,-58.7 58.7,-92.6Z",
    "M200.0,-0.0 107.0,24.0 107.0,-24.0Z", "M141.4,141.4 58.7,92.6 92.6,58.7Z",
    "M0.0,200.0 -24.0,107.0 24.0,107.0Z", "M-141.4,141.4 -92.6,58.7 -58.7,92.6Z",
    "M-200.0,0.0 -107.0,-24.0 -107.0,24.0Z", "M-141.4,-141.4 -58.7,-92.6 -92.6,-58.7Z",
  ];
  // Centre circles: red, green, blue. [cx, cy, r, fill]
  const CIRCLES = [[0, -36, 58, "#ee0000"], [-38, 24, 56, "#30c838"], [38, 24, 56, "#0030ee"]];
  const OVERLAP = { rg: [43, 87, 58], rb: [300, 85, 56], gb: [190, 88, 57] };   // yellow, magenta, cyan
  const ALONE = [[0, 100, 47], [123, 62, 49], [226, 100, 47]];                  // red, green, blue
  const SLIDER = { s: 90, l: 52 };                                              // saturation and lightness the slider gives
  const GREY_BASE = { h: 0, s: 0, l: 0 };                                       // greys slider starts at black
  const GREY_START = 50;                                                        // and rests at mid grey
  const DEFAULT_HUE = 339;                                                      // where the slider rests when nothing is picked

  // What is under a point. Returns [h, s, l] for a colour, null for the white centre (= back to the default),
  // undefined for nothing.
  function colourAt(x, y) {
    const [r, g, b] = CIRCLES.map(([cx, cy, cr]) => Math.hypot(x - cx, y - cy) <= cr);
    if (r || g || b) {
      if (r && g && b) return null;
      if (r && g) return OVERLAP.rg;
      if (r && b) return OVERLAP.rb;
      if (g && b) return OVERLAP.gb;
      return r ? ALONE[0] : g ? ALONE[1] : ALONE[2];
    }
    const d = Math.hypot(x, y);
    if (d < 104 || d > 205) return undefined;
    const ang = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;   // 0 = top, clockwise
    const i = Math.round(ang / 45) % 8;
    const off = Math.abs(((ang - i * 45 + 540) % 360) - 180);       // distance from the ray's axis
    return off <= 15 ? RAYS[i] : undefined;
  }

  function hslToRgb(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map((n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))));
  }

  // Text colour that reads best on a button of this colour: dark or white.
  function textFor(a) {
    const [r, g, b] = hslToRgb(a.h, a.s, a.l).map((c) => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return (L + 0.05) / 0.056 > 1.05 / (L + 0.05) ? "#121014" : "#ffffff";
  }

  const asColour = (c) => c ? { h: c[0], s: c[1], l: c[2] } : null;

  // A colour is {h, s, l} (hue 0-359, saturation 0-100, lightness 0-100) or null for "the page's own default".
  function valid(a) {
    if (a === null) return true;
    if (!a || typeof a !== "object") return false;
    const ok = (v, max) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max;
    return Object.keys(a).sort().join() === "h,l,s" && ok(a.h, 359) && ok(a.s, 100) && ok(a.l, 100);
  }

  // ---- Drawing ----
  let counter = 0;
  function el(name, attrs, parent) {
    const e = document.createElementNS(SVG_NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function drawStar(svg) {
    const n = ++counter;
    RAY_PATHS.forEach((d, i) => el("path", { d, fill: RAY_FILLS[i] }, svg));
    const iso = el("g", { class: "fkcp-iso" }, svg);
    CIRCLES.forEach(([cx, cy, r, fill]) => el("circle", { class: "fkcp-scr", cx, cy, r, fill }, iso));
    const cpR = el("clipPath", { id: `fkcp-r-${n}` }, svg), cpG = el("clipPath", { id: `fkcp-g-${n}` }, svg);
    el("circle", { cx: CIRCLES[0][0], cy: CIRCLES[0][1], r: CIRCLES[0][2] }, cpR);
    el("circle", { cx: CIRCLES[1][0], cy: CIRCLES[1][1], r: CIRCLES[1][2] }, cpG);
    const outer = el("g", { "clip-path": `url(#fkcp-r-${n})` }, svg);
    const inner = el("g", { "clip-path": `url(#fkcp-g-${n})` }, outer);
    el("circle", { cx: CIRCLES[2][0], cy: CIRCLES[2][1], r: CIRCLES[2][2], fill: "#ffffff" }, inner);
  }
  function makeSvg(cls) {
    const svg = el("svg", { viewBox: "-205 -205 410 410" });
    if (cls) svg.setAttribute("class", cls);
    drawStar(svg);
    return svg;
  }
  function html(tag, cls, parent, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---- The picker ----
  // create(mount, options) fills `mount` with a label, the small star and the pop-up. Options:
  //   value      {h,s,l} or null, the colour to start with (default null)
  //   target     element that gets the colour (default <html>)
  //   label      text beside the star (default none)
  //   texts      {button, big, title, reset, tint}  words used in the picker
  //   onPreview  function(colour)  while pointing at the star (colour is what is previewed, or the kept colour again)
  //   onChange   function(colour)  when the person keeps a colour (click, slider, arrow keys, Reset)
  // The target gets the class "fkcp-picked" and the custom properties --fkcp-h, --fkcp-s, --fkcp-l (numbers or percent)
  // and --fkcp-fg (readable text colour). With no colour picked the class is removed and the page keeps its own default.
  function create(mount, options) {
    const o = options || {};
    const target = o.target || document.documentElement;
    const texts = Object.assign({
      button: "Change colour",
      big: "Colour star. Point at it and click, or use the left and right arrow keys.",
      title: "",
      reset: "Reset",
      tint: "Lighter, up to white. After the white centre: black to white.",
    }, o.texts || {});
    if (o.value !== undefined && !valid(o.value)) throw new Error("sun-spectrum: value must be null or {h, s, l}");
    let kept = o.value || null, base = kept, open = false;   // base = the colour before the lighten slider
    const id = `fkcp-${++counter}`;

    mount.classList.add("fkcp");
    mount.textContent = "";
    if (typeof o.label === "string" && o.label) html("label", "fkcp-label", mount, o.label).setAttribute("for", `${id}-btn`);
    const btn = html("button", "fkcp-btn", mount);
    btn.type = "button"; btn.id = `${id}-btn`;
    btn.setAttribute("aria-label", texts.button); btn.title = texts.button; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", `${id}-pop`);
    btn.appendChild(makeSvg()).setAttribute("aria-hidden", "true");
    const pop = html("div", "fkcp-pop", mount);
    pop.id = `${id}-pop`; pop.hidden = true;
    if (texts.title) html("p", "fkcp-title", pop, texts.title);
    const big = makeSvg("fkcp-big");
    big.setAttribute("tabindex", "0"); big.setAttribute("role", "img"); big.setAttribute("aria-label", texts.big);
    pop.appendChild(big);
    const tint = html("input", "fkcp-slider fkcp-tint", pop);
    tint.type = "range"; tint.min = "0"; tint.max = "100"; tint.step = "1"; tint.value = "0";
    tint.setAttribute("aria-label", texts.tint);
    const reset = html("button", "fkcp-reset", pop, texts.reset);
    reset.type = "button";

    function apply(a) {
      if (!a) {
        target.classList.remove("fkcp-picked");
      } else {
        target.style.setProperty("--fkcp-h", String(a.h));
        target.style.setProperty("--fkcp-s", a.s + "%");
        target.style.setProperty("--fkcp-l", a.l + "%");
        target.style.setProperty("--fkcp-fg", textFor(a));
        target.classList.add("fkcp-picked");
      }
    }
    const baseOrDefault = () => base || { h: DEFAULT_HUE, s: SLIDER.s, l: SLIDER.l };
    // Lighten slider: left = the base colour, right = white (lightness goes from the base up to 100).
    const lighter = (b, pct) => ({ h: b.h, s: b.s, l: Math.round(b.l + (100 - b.l) * pct / 100) });
    function paintTint() {
      const b = baseOrDefault();
      tint.style.setProperty("--fkcp-bh", String(b.h));
      tint.style.setProperty("--fkcp-bs", b.s + "%");
      tint.style.setProperty("--fkcp-bl", b.l + "%");
    }
    // The white centre: the slider turns into greys, black on the left to white on the right.
    function greys() {
      base = GREY_BASE; tint.value = String(GREY_START); paintTint();
      kept = { h: 0, s: 0, l: GREY_START }; apply(kept);
      if (o.onChange) o.onChange(kept);
    }
    function keep(a, silent, fromTint) {
      kept = a; apply(a);
      if (!fromTint) { base = a; tint.value = "0"; paintTint(); }
      if (!silent && o.onChange) o.onChange(a);
    }
    function preview(a) { apply(a); if (o.onPreview) o.onPreview(a); }
    function setOpen(v) {
      open = v; pop.hidden = !v;
      btn.setAttribute("aria-expanded", String(v));
      if (v) {                                    // opens upward; goes below when there is no room above
        pop.classList.remove("fkcp-below");
        const r = mount.getBoundingClientRect(), h = pop.getBoundingClientRect().height + 8;
        if (r.top < h && (window.innerHeight - r.bottom) > r.top) pop.classList.add("fkcp-below");
      }
      if (!v) preview(kept);                      // drop any hover preview
    }
    function point(ev) {
      const pt = big.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      const m = big.getScreenCTM();
      return m ? pt.matrixTransform(m.inverse()) : { x: 9999, y: 9999 };
    }

    btn.addEventListener("click", () => setOpen(!open));
    big.addEventListener("pointermove", (ev) => {
      const p = point(ev), c = colourAt(p.x, p.y);
      preview(c === undefined ? kept : c === null ? { h: 0, s: 0, l: GREY_START } : asColour(c));
    });
    big.addEventListener("pointerleave", () => preview(kept));
    big.addEventListener("click", (ev) => {
      const p = point(ev), c = colourAt(p.x, p.y);
      if (c === undefined) { setOpen(false); return; }       // empty background: the colour on show is picked, window closes
      if (c === null) { greys(); return; }                   // white centre: greys
      keep(asColour(c));                                     // the pop-up stays open for the slider; clicking away closes it
    });
    tint.addEventListener("input", () => { const pct = Number(tint.value); keep(pct === 0 ? base : lighter(baseOrDefault(), pct), false, true); });
    big.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
        ev.preventDefault();
        const cur = kept || { h: DEFAULT_HUE, s: SLIDER.s, l: SLIDER.l };
        keep({ h: ((cur.h + (ev.key === "ArrowRight" ? 15 : -15)) % 360 + 360) % 360, s: cur.s, l: cur.l });
      } else if (ev.key === "Escape") { setOpen(false); btn.focus(); }
    });
    pop.addEventListener("click", (ev) => { if (ev.target === pop || ev.target.classList.contains("fkcp-title")) setOpen(false); });   // background of the form
    reset.addEventListener("click", () => { keep(null); setOpen(false); });
    const onDocClick = (ev) => { if (open && !mount.contains(ev.target)) setOpen(false); };
    const onDocKey = (ev) => { if (ev.key === "Escape" && open) setOpen(false); };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onDocKey);

    keep(kept, true);
    return {
      element: mount,
      get: () => kept,
      set: (a) => { if (!valid(a)) throw new Error("sun-spectrum: value must be null or {h, s, l}"); keep(a, true); },
      open: () => setOpen(true),
      close: () => setOpen(false),
      destroy: () => {
        document.removeEventListener("click", onDocClick); document.removeEventListener("keydown", onDocKey);
        apply(null); mount.textContent = ""; mount.classList.remove("fkcp");
      },
    };
  }

  const api = { version: VERSION, create, colourAt, textFor, hslToRgb, valid, RAYS, CIRCLES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FolktekColourPicker = api;
})(typeof window !== "undefined" ? window : this);
