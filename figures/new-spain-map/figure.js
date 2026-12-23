// A map of New Spain drawn from the bounds, distances, chains of mountains and rivers that the book gives.
// No dependency: the figure's folder is all it needs. Made from its source by the edition's figure kit.
(() => {
  'use strict';

  // ---- Drawing: each function returns a piece of SVG, as text. The live figure and its still plates use the same ones. ----

  const SANS = "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', sans-serif";
  const SERIF = "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, 'Iowan Old Style', Georgia, serif";
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const at = (v) => String(Math.round(v * 100) / 100);
  const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== false).map(([k, v]) => ` ${k}="${esc(typeof v === 'number' ? at(v) : v)}"`).join('');
  const tag = (name, o, inside) => `<${name}${attrs(o)}${inside === undefined ? ' /' : ''}>${inside === undefined ? '' : `${inside}</${name}>`}`;
  const line = (x1, y1, x2, y2, o = {}) => tag('line', { x1, y1, x2, y2, stroke: 'currentColor', 'stroke-width': 1.2, ...o });
  const circle = (cx, cy, r, o = {}) => tag('circle', { cx, cy, r, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2, ...o });
  const path = (d, o = {}) => tag('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2, ...o });
  const poly = (points, o = {}) => path(`M ${points.map(([x, y]) => `${at(x)} ${at(y)}`).join(' L ')} Z`, o);
  /** `s` is marked-up text already: plain words go through `esc` first. */
  const text = (x, y, s, o = {}) => tag('text', { x, y, 'font-family': SANS, 'font-size': 14, fill: 'currentColor', ...o }, s);
  const QUIET = '#5d6470';

  // ---- Shared by the figures of New Spain: points, arrows, words, coasts, and the frame of a figure. ----

  const RAD = Math.PI / 180;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const inner = (a, b) => a[0] * b[0] + a[1] * b[1];
  const outer = (a, b) => a[0] * b[1] - a[1] * b[0];
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const unit = (v) => { const n = Math.hypot(...v); return [v[0] / n, v[1] / n]; };
  /** From `a`, `d` along the direction `deg`: 0 looks right and 90 looks up. */
  const polar = (a, deg, d) => [a[0] + Math.cos(deg * RAD) * d, a[1] - Math.sin(deg * RAD) * d];
  /** Where the line through `a` along `u` meets the line through `c` along `v`. */
  const cross = (a, u, c, v) => add(a, u, outer(sub(c, a), v) / outer(u, v));
  /** The foot of the perpendicular let fall from `q` on the line through `a` along `u`. */
  const foot = (q, a, u) => add(a, u, inner(sub(q, a), u) / inner(u, u));
  const area = (...c) => Math.abs(c.reduce((sum, a, i) => sum + outer(a, c[(i + 1) % c.length]), 0)) / 2;
  const curve = (f, from, to, n = 72) => Array.from({ length: n + 1 }, (_, i) => f(from + ((to - from) * i) / n));
  const trace = (points, o = {}) => path(`M ${points.map(([x, y]) => `${at(x)} ${at(y)}`).join(' L ')}`, { 'stroke-linejoin': 'round', ...o });
  const BOLD = { 'stroke-width': 2.6, 'stroke-linecap': 'round' };
  const THIN = { 'stroke-width': 0.8 };
  const DOTS = { 'stroke-width': 0.9, 'stroke-dasharray': '3 4' };
  const WASH = { fill: 'currentColor', 'fill-opacity': 0.1, stroke: 'none' };
  const spot = (a, r = 2.8) => circle(a[0], a[1], r, { fill: 'currentColor', stroke: 'none' });
  const seg = (a, b, o = {}) => line(a[0], a[1], b[0], b[1], o);
  /** A line with its head at `b`. */
  function arrow(a, b, o = {}) {
    const d = far(a, b);
    if (d < 3) return '';
    const u = unit(sub(b, a));
    const h = Math.min(9, d * 0.6);
    const back = add(b, u, -h);
    const n = [-u[1] * h * 0.42, u[0] * h * 0.42];
    return seg(a, back, { 'stroke-width': 2, ...o }) + poly([b, add(back, n), add(back, n, -1)], { fill: o.stroke ?? 'currentColor', stroke: 'none' });
  }

  const SIDE = { n: [0, -9], s: [0, 20], e: [13, 6], w: [-13, 6], ne: [11, -6], nw: [-11, -6], se: [12, 18], sw: [-12, 18] };
  const num = (v, d = 2) => String(Number(v.toFixed(d)));
  /** A whole number of five figures or more in groups of three: 11,250. */
  const grouped = (v) => { const w = String(Math.round(v)); return w.length > 4 ? w.replace(/\B(?=(\d{3})+$)/g, ',') : w; };
  const deg = (v, d = 1) => `${num(v, d)}°`;
  /** A whole number of any size in groups of three. */
  const big = (v) => { const w = String(v < 0n ? -v : v); return (v < 0n ? '−' : '') + (w.length > 4 ? w.replace(/\B(?=(\d{3})+$)/g, ',') : w); };
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const box = (x, y, width, height, o = {}) => tag('rect', { x: at(x), y: at(y), width: at(width), height: at(height), fill: 'none', stroke: 'currentColor', ...o });
  const word = (x, y, q, o = {}) => text(x, y, q, { 'font-size': 13, 'text-anchor': 'middle', ...o });
  const letter = (x, y, q, o = {}) => text(x, y, q, { 'font-family': SERIF, 'font-style': 'italic', 'font-size': 17, 'text-anchor': 'middle', ...o });

  const toward = (a) => [Math.cos(a * RAD), -Math.sin(a * RAD)];
  const course = (d) => Math.atan2(-d[1], d[0]) / RAD;
  const HI = '#c2452d'; const WATER = '#2f7bd0'; const LEAF = '#3d8b4f'; const GOLD = '#b08a00';
  const STONE = { fill: 'currentColor', 'fill-opacity': 0.07, 'stroke-width': 1.3 };
  const DARK = { fill: 'currentColor', 'fill-opacity': 0.75, stroke: 'none' };
  const MARK = { stroke: HI, 'stroke-width': 2.2 };
  const small = (x, y, q, o = {}) => text(x, y, q, { 'font-size': 12, 'text-anchor': 'middle', ...o });
  /** A measure: a thin line from a to b with a stroke at each end, and its words at the side. `off` moves the words from the middle. */
  function dim(a, b, q, off = [0, -6], o = {}) {
    const u = far(a, b) < 1e-6 ? [1, 0] : unit(sub(b, a)); const n = [-u[1] * 4, u[0] * 4]; const m = mix(a, b, 0.5);
    return seg(a, b, { 'stroke-width': 0.9, ...o }) + [a, b].map((c) => seg(add(c, n), add(c, n, -1), { 'stroke-width': 0.9, ...o })).join('') + (q ? small(m[0] + off[0], m[1] + off[1], esc(q), Math.abs(off[0]) > 6 ? { 'text-anchor': off[0] > 0 ? 'start' : 'end' } : {}) : '');
  }
  const arc = (c, r, from, to, o = {}) => trace(curve((a) => polar(c, a, r), from, to, 40), o);
  /** A small standing figure of a person, `h` high, feet at (x, y). */
  const person = (x, y, h, c = 'currentColor') => circle(x, y - h * 0.86, h * 0.14, { fill: c, stroke: 'none' }) + tag('rect', { x: at(x - h * 0.13), y: at(y - h * 0.7), width: at(h * 0.26), height: at(h * 0.38), rx: at(h * 0.08), fill: c }) + path(`M ${at(x - h * 0.2)} ${at(y - h * 0.66)} L ${at(x - h * 0.24)} ${at(y - h * 0.36)} M ${at(x + h * 0.2)} ${at(y - h * 0.66)} L ${at(x + h * 0.24)} ${at(y - h * 0.36)} M ${at(x - h * 0.07)} ${at(y - h * 0.36)} L ${at(x - h * 0.07)} ${at(y)} M ${at(x + h * 0.07)} ${at(y - h * 0.36)} L ${at(x + h * 0.07)} ${at(y)}`, { stroke: c, 'stroke-width': at(h * 0.085), 'stroke-linecap': 'round' });

  const sup = (n) => (n === 1 ? '' : String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]));
  const said1 = (list, and = 'and') => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${and} ${list[list.length - 1]}`);
  /** A star of eight rays, as his engraver marks a part of a circle. */
  const asterisk = (x, y, r = 6, o = {}) => [0, 45, 90, 135].map((a) => seg(polar([x, y], a, r), polar([x, y], a + 180, r), { 'stroke-width': 1.5, ...o })).join('');
  const moonDisc = (x, y, r, o = {}) => circle(x, y, r, { fill: '#b9bcc4', stroke: 'currentColor', 'stroke-width': 0.8, ...o });
  const clock = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  /** Water round the earth: an oval `a` by `b` with the earth, of radius `r`, left out. */
  const ring = (c, r, a, b) => path(`M ${at(c[0] - a)} ${at(c[1])} a ${at(a)} ${at(b)} 0 1 0 ${at(2 * a)} 0 a ${at(a)} ${at(b)} 0 1 0 ${at(-2 * a)} 0 Z M ${at(c[0] - r)} ${at(c[1])} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`, { fill: WATER, 'fill-opacity': 0.35, 'fill-rule': 'evenodd', stroke: WATER, 'stroke-width': 1.2 });
  /* The coasts, degree by degree: latitude and longitude from Greenwich of well-known capes, bays and mouths of rivers, joined by straight lines. */
  const COAST = {
    main: '70 -162,66 -166,64.5 -166,62 -166,60 -165,58.6 -162,57.5 -158,55.5 -161.5,54.6 -164.5,56 -158.5,58 -154,59.3 -153.3,61.2 -150,59.3 -151.5,60 -148,60.4 -146,60 -143,59.7 -139.7,58.3 -136.7,57 -135.7,55.5 -133.2,54.5 -130.6,53.3 -129,51.5 -127.7,50.3 -125,49 -123,48.2 -124.7,46.25 -124,44.6 -124.1,42.8 -124.5,40.44 -124.4,38.9 -123.7,37.8 -122.5,36.6 -121.95,35.6 -121.15,34.45 -120.47,34 -118.7,33.7 -118.2,32.5 -117.1,31.8 -116.7,29.9 -115.7,28.4 -114.1,27.85 -115.08,26.7 -113.55,25.2 -112.1,24.5 -112,23.4 -110.2,22.88 -109.95,24.2 -110.3,26 -111.3,27.3 -112.3,28.95 -113.55,30.5 -114.7,31.8 -114.8,31.3 -113.5,30 -112.8,28.8 -112,27.9 -110.8,26.7 -109.6,25.6 -109.1,24.6 -107.9,23.2 -106.4,21.54 -105.3,20.4 -105.7,19.1 -104.4,18 -102.5,17.6 -101.5,16.85 -99.9,16.1 -98.2,15.7 -96.6,16.2 -95.1,16 -93.9,14.55 -92.25,13.9 -91.2,13.5 -89.5,13.2 -88,12.5 -87.2,11.1 -85.8,10.3 -85.9,9.6 -85.1,10 -84.8,9.3 -84,8.4 -83.3,8.3 -82.6,8.2 -81.5,7.25 -80.9,7.4 -80,8.3 -80.4,8.95 -79.55,9 -79,8.3 -78.3,7.6 -78.2,6.7 -77.5,5.5 -77.5,4 -77.4,2.6 -78.4,1.4 -79,0.8 -80,-0.5 -80.45,-1 -80.9,-2.2 -81,-2.6 -80,-3.4 -80.3,-4.3 -81.25,-5.8 -81,-7.2 -79.6,-9.2 -78.5,-12.05 -77.15,-13.8 -76.3,-15.4 -75.1,-17 -72.1,-18.4 -70.35,-20.2 -70.15,-23 -70.5,-25.4 -70.5,-28.5 -71.25,-30 -71.4,-33 -71.6,-35.3 -72.5,-37.2 -73.6,-39.9 -73.5,-41.8 -73.8,-43.5 -74.3,-46.6 -75.6,-47.8 -74.5,-50.5 -75.2,-52.5 -74.7,-53.6 -72.5,-53.9 -71,-52.6 -70.5,-52.35 -68.4,-51.6 -69,-50.1 -68.4,-49.3 -67.7,-47.8 -65.8,-47 -66.8,-46 -67.5,-45.1 -65.6,-44 -65.2,-42.9 -64.4,-42.1 -63.7,-42.2 -64.9,-41 -65.1,-41.1 -63,-39 -62.1,-38.9 -61.9,-38.2 -57.7,-36.4 -56.7,-34.6 -58.4,-34.9 -56.2,-34.9 -54.9,-33.7 -53.4,-32.1 -52.1,-29.9 -50.1,-28.6 -48.8,-26 -48.6,-24 -46.3,-23 -43.2,-22.95 -42,-21 -40.9,-18 -39.6,-15 -39,-13 -38.5,-10.9 -37.05,-8.1 -34.9,-5.2 -35.3,-5 -37,-3.7 -38.5,-2.8 -40.5,-2.5 -44.2,-1 -46.5,-0.6 -48,-0.2 -50,1.7 -50,4.2 -51.6,5 -52.4,5.9 -55.1,6.8 -58.2,8.5 -60.5,10 -62,10.7 -62,10.6 -64.3,10.2 -65,10.6 -67,10.5 -68.2,11.5 -69.7,12.15 -70.1,11.3 -70.6,11 -71.5,12.4 -71.7,11.3 -74,10.4 -75.55,9.4 -75.7,8.7 -76.9,8.1 -76.8,8.7 -77.4,9.5 -78.9,9.55 -79.65,9.3 -80,8.8 -81.2,9.2 -82.3,10 -83,10.9 -83.7,12 -83.6,14 -83.3,15 -83.15,15.9 -84.9,15.8 -86.9,15.7 -88.2,15.9 -88.9,17.3 -88.2,18.5 -88.2,18.3 -87.85,20.2 -87.45,21.55 -87,21.3 -89.6,20.9 -90.4,19.8 -90.6,18.7 -91.6,18.6 -92.7,18.15 -94.4,18.7 -95.2,19.2 -96.13,20.9 -97.3,22.25 -97.8,23.8 -97.75,25.95 -97.15,27.8 -97.2,28.6 -95.95,29.3 -94.8,29.7 -93.9,29.5 -92.2,29.1 -90.2,29.05 -89.2,30.2 -89.3,30.3 -87.5,29.7 -85.2,30.05 -84.2,29 -82.9,27.8 -82.8,26.4 -82.1,25.15 -81,25.3 -80.4,26.8 -80,28.5 -80.55,30.7 -81.4,32 -80.9,33.8 -78,35.25 -75.55,36.9 -76,38.8 -75.05,40.5 -74,41.1 -72.3,41.6 -70.2,42.3 -71,43.7 -70.1,44.8 -67,45.2 -65.9,43.5 -65.7,45.3 -61.1,46.9 -60.5,45.9 -64.5,48.8 -64.3,49.2 -66.5,47 -70.8,49.1 -68.3,50.2 -66,50.2 -60,51.5 -57,52.5 -55.7,55 -59,57.5 -61.9,60.4 -64.5,58.8 -66,58.8 -68.5,61 -70,62.4 -74,62.5 -78,60 -77.5,58.5 -78.2,56.5 -76.6,54.7 -79.5,52 -79,51.2 -80.2,53 -82.2,55.2 -82.7,56.8 -88.5,57.1 -92.5,58.8 -94.3,61 -94.2,63 -91,66 -87,69 -82,70 -90,68 -97,68.5 -110,69.5 -122,69 -135,71 -156',
    cuba: '21.85 -84.95,22.9 -83,23.15 -82.35,23.1 -81,22.4 -78.5,21.1 -75.7,20.25 -74.15,19.95 -75.7,19.85 -77.7,20.7 -77.9,21.6 -78.6,21.8 -80,22.2 -82,22.4 -83.6',
    haiti: '19.8 -73.3,19.9 -71,19.3 -69.2,18.6 -68.4,18.2 -70.5,17.7 -71.4,18.3 -74.4,18.6 -74.3,18.6 -72.4,19.4 -72.8',
    jamaica: '18.35 -78.3,18.5 -77.5,18 -76.2,17.75 -77.2', rico: '18.5 -67.2,18.45 -65.7,18 -65.8,17.95 -67.2',
    newfoundland: '51.6 -55.6,49.5 -55.8,47.5 -52.7,46.7 -53.5,47.6 -57,47.6 -59.3,49.5 -58', fire: '-52.65 -68.6,-54.7 -65.2,-55.1 -66.5,-55.95 -67.3,-54.9 -70.5,-53.3 -70.3', vancouver: '50.8 -128.3,49 -125.3,48.4 -123.4,49.9 -125.2',
  };
  const places = (s) => s.split(',').map((q) => q.split(' ').map(Number));
  /** What of a closed outline lies in the frame. */
  function within(points, x0, y0, x1, y1) {
    for (const [k, v, more] of [[0, x0, true], [0, x1, false], [1, y0, true], [1, y1, false]]) { const next = []; const ok = (q) => (more ? q[k] >= v : q[k] <= v); points.forEach((q, i) => { const w = points[(i + 1) % points.length]; if (ok(q)) next.push(q); if (ok(q) !== ok(w)) next.push(mix(q, w, (v - q[k]) / (w[k] - q[k]))); }); points = next; if (!points.length) return points; }
    return points;
  }
  const LAND = '#e6dcc3'; const SEA = '#d6e6f3'; const ROCK = '#8a6f4d';
  /** A map with straight meridians: `lon` and `lat` its bounds, `w` its width; a degree of latitude is as long as one of longitude in the middle of the map. */
  function chart({ lon, lat, w, x = 0, y = 0 }) {
    const kx = w / (lon[1] - lon[0]); const ky = kx / Math.cos(((lat[0] + lat[1]) / 2) * RAD); const h = ky * (lat[1] - lat[0]);
    const to = (la, lo) => [x + (lo - lon[0]) * kx, y + (lat[1] - la) * ky];
    const land = Object.values(COAST).map((s) => within(places(s).map(([a, b]) => to(a, b)), x, y, x + w, y + h)).filter((q) => q.length > 2);
    return { to, h, kx, ky, line: (s) => places(s).map(([a, b]) => to(a, b)), draw: () => box(x, y, w, h, { fill: SEA, stroke: 'none' }) + land.map((q) => poly(q, { fill: LAND, stroke: '#7b7361', 'stroke-width': 0.9, 'stroke-linejoin': 'round' })).join(''), frame: () => box(x, y, w, h, { stroke: '#7b7361', 'stroke-width': 1 }) };
  }
  /** The way over the round earth between two places, in degrees of its great circle; a common league is the twenty-fifth part of one. */
  const apart = ([a, b], [c, d]) => Math.acos(Math.min(1, Math.sin(a * RAD) * Math.sin(c * RAD) + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.cos((b - d) * RAD))) / RAD;
  const RIVER = { stroke: WATER, 'stroke-width': 1.6, 'stroke-linecap': 'round' };
  /** Words on a drawing, with a pale edge so that they are read over a line. */
  const label = (x, y, q, o = {}) => text(x, y, esc(q), { 'font-size': 12, 'text-anchor': 'middle', stroke: '#fff', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'paint-order': 'stroke', ...o });
  /** A round mark with its letter or number. */
  const badge = (x, y, q, o = {}) => circle(x, y, 8.5, { fill: '#fff', 'stroke-width': 1.2, ...o }) + small(x, y + 4.2, q, { 'font-size': 11.5 });
  /** Between the points of a list, by straight lines: the height at `x` of a slope given by its corners. */
  const along = (list, x) => { if (x <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i += 1) if (x <= list[i][0]) return list[i - 1][1] + ((list[i][1] - list[i - 1][1]) * (x - list[i - 1][0])) / (list[i][0] - list[i - 1][0]); return list[list.length - 1][1]; };
  /** The same colour, pale. */
  const pale = (h) => tint(h).replace(/\d+/g, (v) => Math.round(Number(v) * 0.42 + 148));
  /* Hot, temperate and cold land, in colour, by the height of the ground. */
  const HOT = [200, 104, 44]; const MILD = [92, 150, 72]; const COLD = [70, 118, 176]; const blend = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
  const tint = (h) => (h < 300 ? blend(HOT, HOT, 0) : h < 1200 ? blend(HOT, MILD, (h - 300) / 900) : h < 1500 ? blend(MILD, MILD, 0) : h < 2200 ? blend(MILD, COLD, (h - 1500) / 700) : blend(COLD, COLD, 0));
  const MONTHS = [['January', 'enero'], ['February', 'febrero'], ['March', 'marzo'], ['April', 'abril'], ['May', 'mayo'], ['June', 'junio'], ['July', 'julio'], ['August', 'agosto'], ['September', 'septiembre'], ['October', 'octubre'], ['November', 'noviembre'], ['December', 'diciembre']];
  const metres = (v) => [`${grouped(v)} metres`, `${grouped(v)} metros`];
  const LANGS = ['en', 'es-MX'];
  /** Every word is a pair, English and Spanish; the page says which it wants. A figure whose numbers differ in the two editions is told the language in `place`. */
  function FIG(spec) {
    const sliders = spec.sliders ?? []; const selects = spec.selects ?? []; const checks = spec.checks ?? []; const steps = spec.steps;
    const list = [...sliders, ...(steps ? [{ key: 'step', min: 0, max: steps.max, step: 1, at: steps.at ?? steps.max }] : [])];
    const [w, h] = spec.size;
    const one = (q, t) => (Array.isArray(q) ? q[t.lang === 'en' ? 0 : 1] : q);
    const words = { en: { back: 'Back', next: 'Next', again: 'From the start', run: 'Run', stop: 'Stop' }, 'es-MX': { back: 'Atrás', next: 'Siguiente', again: 'Desde el principio', run: 'Mover', stop: 'Parar' } };
    const texts = Object.fromEntries(LANGS.map((lang) => [lang, { lang, title: spec.title[lang === 'en' ? 0 : 1], ...words[lang], count: (k, n) => `${Math.ceil(k)} / ${n}` }]));
    const draw = (s, t) => [spec.draw(spec.place(s, t.lang), s, t.lang)].flat(4).filter(Boolean).join('');
    const measured = (s, t) => { const p = spec.place(s, t.lang); return spec.measure ? spec.measure(p, s, t.lang) : p; };
    return {
      spec, about: spec.about, size: spec.size, minHeightPx: Math.ceil((448 * h) / w + 56 + 46 * (sliders.length + selects.length + checks.length + (steps ? 1 : 0)) + 8), says: true,
      defaults: Object.fromEntries([...list, ...selects, ...checks].map((c) => [c.key, c.at])),
      parameters: { ...Object.fromEntries(list.map((c) => [c.key, { type: 'number', min: c.min, max: c.max, default: c.at, step: c.step ?? 1 }])), ...Object.fromEntries(selects.map((c) => [c.key, { type: 'enum', values: c.values, default: c.at }])), ...Object.fromEntries(checks.map((c) => [c.key, { type: 'boolean', default: c.at }])) },
      glide: list.map((c) => c.key), glideMs: spec.glideMs ?? 700, text: texts, draw,
      say: (s, t) => one(spec.say(measured(s, t), s), t),
      rows: (s, t) => spec.rows(measured(s, t), s).map((r) => Object.fromEntries(spec.table.map((q, i) => [one(q, t), one(r[i], t)]))),
      controls: [
        ...selects.map((c) => ({ type: 'select', key: c.key, label: (t) => one(c.label, t), options: (t) => c.values.map((v, i) => [v, one(c.names[i], t)]), when: c.when, also: c.also })),
        ...sliders.map((c) => ({ type: 'range', key: c.key, min: c.min, max: c.max, step: c.step ?? 1, when: c.when, label: (t, s) => one(typeof c.label === 'function' ? c.label(s) : c.label, t), value: (t, s) => (c.tell ? String(one(c.tell(s[c.key], s), t)) : String(s[c.key])) })),
        ...checks.map((c) => ({ type: 'check', key: c.key, label: (t) => one(c.label, t), when: c.when })),
        ...(steps ? [{ type: 'steps', key: 'step', max: steps.max, everyMs: steps.everyMs ?? 1300, words: (t) => t }] : []),
      ],
      summary: { en: spec.summary[0], 'es-MX': spec.summary[1] }, plates: spec.plates.map(([id, params, en, es]) => ({ id, params, label: { en, 'es-MX': es } })),
    };
  }

  const FIGURE = FIG({
    about: 'A map of New Spain drawn from the bounds, distances, chains of mountains and rivers that the book gives.',
    size: [372, 312], title: ['The map of New Spain', 'El mapa de la Nueva España'],
    selects: [{ key: 'show', values: ['size', 'mountains', 'fires', 'waters'], at: 'size', label: ['Show', 'Mostrar'], names: [['how long and how broad', 'qué tan larga y qué tan ancha'], ['the chain of mountains', 'la cadena de montañas'], ['the mountains on one line', 'las montañas en una línea'], ['rivers and lakes', 'ríos y lagos']] }],
    place(s) {
      const near = s.show === 'fires'; const map = near ? chart({ lon: [-105, -95.4], lat: [16.2, 23.9], w: 372 }) : chart({ lon: [-125, -86], lat: [13, 42], w: 372 });
      const span = { long: [[16.1, -94.1], [38, -106]], broad: [[28.9, -112.3], [28.65, -95.95]], neck: [[16.2, -95.1], [18.15, -94.4]] };
      return { map, show: s.show, span, league: Object.fromEntries(Object.entries(span).map(([k, [a, b]]) => [k, apart(a, b) * 25])) };
    },
    claims: (p) => [['610 leagues long', p.league.long, 610, 0.03], ['364 leagues broad', p.league.broad, 364, 0.03], ['the neck is the narrowest', p.league.neck < 60 && p.league.neck > 40 ? 1 : 0, 1]],
    draw(p) {
      const { map } = p; const to = map.to; const o = [map.draw()]; const row = (la, q, c = 'currentColor') => { const y = to(la, -100)[1]; return seg([0, y], [372, y], { stroke: c, 'stroke-width': 1, 'stroke-dasharray': '6 4' }) + label(18, y - 4, q, { fill: c }); };
      const town = (la, lo, n, side = 'e') => { const q = to(la, lo); const [dx, dy] = { e: [7, 4], w: [-7, 4], n: [0, -8], s: [0, 17] }[side]; return spot(q, 2.6) + label(q[0] + dx, q[1] + dy, n, { 'text-anchor': side === 'e' ? 'start' : side === 'w' ? 'end' : 'middle' }); };
      if (p.show === 'size') {
        o.push(row(38, '38°'), row(16, '16°'), row(23.45, '23½°', HI));
        const both = (k, c) => { const [a, b] = p.span[k].map((q) => to(...q)); const m = mix(a, b, 0.5); return arrow(m, a, { stroke: c }) + arrow(m, b, { stroke: c }); };
        o.push(both('long', LEAF), both('broad', HI), seg(to(...p.span.neck[0]), to(...p.span.neck[1]), { stroke: WATER, 'stroke-width': 4 }), label(to(34, -104)[0] + 20, to(34, -104)[1], '610', { fill: LEAF, 'font-size': 14 }), label(to(29, -107.5)[0], to(29, -107.5)[1] - 7, '364', { fill: HI, 'font-size': 14 }), label(to(17, -94.6)[0] + 19, to(17, -94.6)[1] + 1, '45', { fill: WATER, 'font-size': 14 }), town(19.43, -99.09, 'A', 'n'), town(16.84, -99.77, 'B', 's'), town(19.2, -96.15, 'C', 'e'));
      } else if (p.show === 'mountains') {
        const ridge = (s, c, w = 5) => trace(map.line(s), { stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', opacity: 0.75 });
        o.push(row(23.45, '23½°', HI), ridge('14.6 -91.3,15.6 -92.6,16.9 -94.9,17.1 -96.4,18.3 -97.6,19.3 -98.6,20.7 -99.3,21 -101.2', ROCK, 6), ridge('21 -101.2,23.1 -101.1,23.7 -100.8,25.4 -100.3,26.4 -100.6', LEAF), ridge('21 -101.2,21.8 -103.8,24.6 -106.4,27.4 -108.4,30.3 -110.1,32.4 -110.4', GOLD), ridge('21 -101.2,22.8 -102.6,24 -104.9,26.9 -105.8,30 -107.6,32.8 -108,37.4 -106.9,40.6 -106.6', HI));
        for (const [la, lo, n, dx, dy] of [[17, -96.4, 'A', -16, 12], [21, -101.2, 'B', -4, 17], [24.4, -100.5, 'C', 15, 4], [27.4, -108.4, 'D', -15, 2], [33.5, -107.9, 'E', 17, 4]]) { const q = to(la, lo); o.push(badge(q[0] + dx, q[1] + dy, n)); }
      } else if (p.show === 'fires') {
        const y = to(19, 0)[1]; const y2 = to(19.75, 0)[1]; o.push(box(0, y2, 372, y - y2, { fill: HI, 'fill-opacity': 0.16, stroke: 'none' }), label(17, y + 14, '19°', { fill: HI }));
        for (const [la, lo, n, h, dx, dy] of [[19.03, -97.27, 'Orizaba', 5295, 6, 17], [19.48, -97.15, 'Perote', 4089, 8, -17], [19.02, -98.62, 'Popocatépetl', 5400, -14, 17], [19.18, -98.64, 'Iztaccíhuatl', 4786, 4, -24], [19.11, -99.76, 'Toluca', 0, -12, -21], [19.51, -103.62, 'Colima', 0, 0, -21], [18.97, -101.72, 'Jorullo', 0, 0, 17]]) { const q = to(la, lo); o.push(poly([[q[0] - 7, q[1] + 5], [q[0], q[1] - 9], [q[0] + 7, q[1] + 5]], { fill: h ? HI : '#fff', stroke: '#5a2a1c' }), label(q[0] + dx, q[1] + dy + (dy > 0 ? 3 : 0), n)); if (h) o.push(label(q[0] + dx, q[1] + dy + (dy > 0 ? 17 : -10), String(h), { 'font-size': 11 })); }
        o.push(town(16.84, -99.77, 'Acapulco', 'e'), town(19.2, -96.15, 'Veracruz', 's'));
      } else {
        const river = (s, w = 2.4) => trace(map.line(s), { ...RIVER, 'stroke-width': w }); const lake = (la, lo, a, b) => { const q = to(la, lo); return tag('ellipse', { cx: q[0], cy: q[1], rx: a, ry: b, fill: WATER, stroke: 'none' }); };
        o.push(river('37.8 -107.2,37.5 -105.7,35 -106.6,32 -106.6,29.5 -104.3,29 -103,29.8 -102,28 -100.2,26.2 -98.8,25.95 -97.15', 3), river('40.2 -106,39 -109,36.9 -111.5,36.1 -113,36 -114.7,34 -114.4,32.5 -114.8,31.8 -114.8', 3), river('19.4 -99.6,20.4 -101,20.2 -102.8,21 -103.3,21.9 -104.4,21.7 -105.3'), river('19.9 -99.2,20.9 -99.3,21.5 -98.6,22.2 -97.8'), river('18.9 -98.5,18 -99.8,18.3 -101,18 -102.4'), river('17.4 -96.8,18.2 -96,18.75 -95.7'), river('16.9 -94.5,17.4 -94.9,18.15 -94.4'), lake(20.25, -103, 6.5, 2.6), lake(19.5, -99, 3, 3.6), lake(25.6, -102.9, 3.4, 2.4));
        for (const [la, lo, n, dx, dy] of [[31, -105.6, 'A', 14, -4], [36.6, -112, 'B', 12, -8], [21.9, -104.4, 'C', -3, -13], [21.2, -98.9, 'D', 6, -14], [18, -101, 'E', -16, 16], [18.2, -95.6, 'F', 26, -10]]) { const q = to(la, lo); o.push(badge(q[0] + dx, q[1] + dy, n)); }
      }
      o.push(map.frame()); return o;
    },
    say: (n) => ({ size: ['From 16° to 38° there are 610 leagues. The greatest breadth is 364, and the least, at Tehuantepec, 45.', 'De los 16° a los 38° hay 610 leguas. La mayor anchura es de 364, y la menor, en Tehuantepec, de 45.'], mountains: ['The chain comes from Guatemala (A). Beyond Guanajuato (B) it divides into three branches, C, D and E.', 'La cadena viene de Guatemala (A). Pasando Guanajuato (B) se divide en tres ramales, C, D y E.'], fires: ['Seven mountains, almost on one line, a little north of the parallel of 19°.', 'Siete montañas, casi en una misma línea, un poco al norte del paralelo de 19°.'], waters: ['Only two great rivers: the Bravo (A), 512 leagues long, and the Colorado (B), 250. The others are short.', 'Sólo dos ríos grandes: el Bravo (A), de 512 leguas, y el Colorado (B), de 250. Los demás son cortos.'] })[n.show],
    table: [['What', 'Qué'], ['In the book', 'En el libro']],
    rows: (n) => ({ size: [[['Length, from 16° to 38°', 'Largo, de 16° a 38°'], ['610 leagues', '610 leguas']], [['Greatest breadth, near 30°', 'Mayor anchura, cerca de 30°'], ['364 leagues', '364 leguas']], [['Isthmus of Tehuantepec', 'Istmo de Tehuantepec'], ['45 leagues', '45 leguas']], [['A, B, C', 'A, B, C'], ['Mexico, Acapulco, Veracruz', 'México, Acapulco, Veracruz']]], mountains: [['A', ['from Guatemala and Oaxaca', 'desde Guatemala y Oaxaca']], ['B', 'Guanajuato'], [['C, eastern branch', 'C, ramal oriental'], ['Charcas, Catorce, New Leon', 'Charcas, Catorce, Nuevo León']], [['D, western branch', 'D, ramal occidental'], ['Bolaños, Culiacán, Arizpe, the river Gila', 'Bolaños, Culiacán, Arizpe, el río Gila']], [['E, central branch', 'E, ramal central'], ['Zacatecas, Durango, Parral, New Mexico', 'Zacatecas, Durango, Parral, Nuevo México']]], fires: [['Popocatépetl', '5400 m'], ['Orizaba', '5295 m'], ['Iztaccíhuatl', '4786 m'], ['Perote', '4089 m'], [['Toluca, Colima and Jorullo', 'Toluca, Colima y Jorullo'], ['height not given here', 'no da aquí la altura']]], waters: [[['A. Rio Bravo del Norte', 'A. Río Bravo del Norte'], ['512 leagues', '512 leguas']], [['B. Colorado', 'B. Colorado'], ['250 leagues', '250 leguas']], [['C. Santiago, with the Lerma', 'C. Santiago, con el Lerma'], ['to San Blas', 'hacia San Blas']], [['D. Moctezuma and Pánuco', 'D. Moctezuma y Pánuco'], ['from the valley of Mexico', 'desde el valle de México']], [['E. Zacatula', 'E. Zacatula'], ['to the South Sea', 'al mar del Sur']], [['F. Alvarado and Coatzacoalcos', 'F. Alvarado y Coatzacoalcos'], ['south-east of Veracruz', 'al sudeste de Veracruz']]] })[n.show],
    summary: ['A map of the land between the 13th and the 42nd degree of latitude, with coasts made of straight lines between known capes. The first view shows the length and the breadth of New Spain, and the tropic, which cuts it in two. The second shows the chain of mountains and its three branches. The third comes nearer, to seven mountains that lie almost on one line. The last shows the rivers and three lakes. The chains and rivers are drawn from the names that the text gives, on today’s map, and are only a sketch.', 'Un mapa de la tierra entre los 13 y los 42 grados de latitud, con costas hechas de rectas entre cabos conocidos. La primera vista muestra el largo y el ancho de la Nueva España, y el trópico, que la corta en dos. La segunda muestra la cadena de montañas y sus tres ramales. La tercera se acerca a siete montañas que están casi en una misma línea. La última muestra los ríos y tres lagos. Las cadenas y los ríos se trazaron siguiendo los nombres que da el texto, sobre el mapa de hoy, y son sólo un bosquejo.'],
    plates: [['length-and-breadth', {}, 'New Spain from 16° to 38°, in leagues. A is Mexico, B is Acapulco, C is Veracruz, and the red line at 23½° is the tropic.', 'La Nueva España de 16° a 38°, en leguas. A es México, B es Acapulco, C es Veracruz, y la línea roja a 23½° es el trópico.'], ['three-branches', { show: 'mountains' }, 'The chain of mountains from Guatemala, A, to Guanajuato, B, and its branches, C, D and E.', 'La cadena de montañas desde Guatemala, A, hasta Guanajuato, B, y sus ramales, C, D y E.'], ['on-one-line', { show: 'fires' }, 'Mountains near the parallel of 19°. Those in red have the heights in metres that Humboldt measured.', 'Montañas cerca del paralelo de 19°. Las rojas llevan la altura en metros que midió Humboldt.'], ['rivers', { show: 'waters' }, 'The rivers: A, the Bravo; B, the Colorado; C, the Santiago; D, the Moctezuma; E, the Zacatula; F, the Alvarado and the Coatzacoalcos.', 'Los ríos: A, el Bravo; B, el Colorado; C, el Santiago; D, el Moctezuma; E, el Zacatula; F, el Alvarado y el Coatzacoalcos.']],
  });

  // ---- The channel. The same shape as `acceptFigureChannel` in the figure kit, in plain JavaScript. ----

  function acceptFigureChannel(scope, handlers) {
    const listener = (event) => {
      const { data, source, ports } = event;
      if (source !== scope.parent || ports.length !== 1) return;
      if (data?.type !== 'nauta-press:figure-channel' || data.protocol !== 1) return;
      scope.removeEventListener('message', listener);
      const port = ports[0];
      const send = (method, params) => port.postMessage({ jsonrpc: '2.0', method, params });
      const channel = {
        resize: (params) => send('host:resize', params),
        stateChanged: (params) => send('figure:stateChanged', params),
        captureReady: (params) => send('figure:captureReady', params),
        navigateRef: (params) => send('host:navigateRef', params),
      };
      port.onmessage = ({ data: message }) => {
        if (message?.jsonrpc !== '2.0') return;
        if (message.method === 'figure:init') handlers.onInit(message.params, channel);
        else if (message.method === 'figure:setState') handlers.onSetState(message.params, channel);
      };
    };
    scope.addEventListener('message', listener);
  }

  // ---- What every figure of these editions shares: controls, steps, motion and the report to the page. ----

  const root = document.documentElement;
  const drawing = document.getElementById('drawing');
  const controls = document.getElementById('controls');
  // What the figure says of its state, in the reader's language. A plate serves every language, so it carries letters and no words.
  const said = document.createElement('p');
  said.id = 'said';
  if (FIGURE.says) drawing.after(said);
  const state = { ...FIGURE.defaults };
  let lang = root.lang in FIGURE.text ? root.lang : Object.keys(FIGURE.text)[0];
  let t = FIGURE.text[lang];
  let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let capturing = false;
  let channel = null;
  let playing = 0;
  let frame = 0;
  const widgets = [];

  const top = (key) => (FIGURE.max?.[key] ? FIGURE.max[key](state) : Infinity);
  function settle() {
    for (const key of Object.keys(FIGURE.max ?? {})) state[key] = Math.min(state[key], top(key));
  }

  function draw(seen = state, phase = 1) {
    drawing.innerHTML = FIGURE.draw(seen, t, phase, FIGURE.from);
    drawing.setAttribute('aria-label', FIGURE.say(state, t));
    if (FIGURE.says) said.textContent = FIGURE.say(state, t);
  }

  function show() {
    draw();
    for (const w of widgets) w();
    if (FIGURE.fits) fit();
  }

  /** For a figure whose controls come and go: it asks the page for the height that its content takes. */
  function fit() {
    if (!channel) return;
    const [w, h] = FIGURE.size;
    drawing.style.maxHeight = `${Math.round(h * 1.3)}px`;
    delete root.dataset.tight;
    const parts = [...drawing.parentElement.children].filter((e) => e !== drawing);
    const tall = Math.ceil(Math.min((drawing.clientWidth * h) / w, h * 1.3) + parts.reduce((sum, e) => sum + e.offsetHeight, 0) + 8);
    if (Math.abs(tall - innerHeight) > 4) channel.resize({ heightPx: tall });
    // A page gives a figure its least height, except in a guide on a small screen: there the drawing and its steps come first.
    if (innerHeight < FIGURE.minHeightPx) root.dataset.tight = '';
  }

  function report(announce) {
    channel?.stateChanged({
      params: { ...state },
      tableRows: FIGURE.rows(state, t),
      ...(announce ? { liveAnnouncement: FIGURE.say(state, t) } : {}),
    });
  }

  /** Moves to a new state: at once, or drawing what lies between when the reader has not asked for stillness. */
  function go(changes, announce = true) {
    const before = { ...state };
    Object.assign(state, changes);
    settle();
    cancelAnimationFrame(frame);
    const glide = (FIGURE.glide ?? []).filter((k) => typeof state[k] === 'number' && before[k] !== state[k]);
    if (still || capturing || glide.length === 0) show();
    else {
      for (const w of widgets) w();
      const start = performance.now();
      const long = FIGURE.glideMs ?? 700;
      const tick = (now) => {
        // The first frame can carry a time from just before the start: a motion never goes back beyond where it began.
        const p = Math.min(1, Math.max(0, now - start) / long);
        const e = 1 - (1 - p) ** 3;
        const seen = { ...state };
        for (const k of glide) seen[k] = before[k] + (state[k] - before[k]) * e;
        draw(p < 1 ? seen : state, p);
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    report(announce);
  }

  function stop() {
    clearInterval(playing);
    playing = 0;
  }

  const el = (name, props = {}, ...inside) => {
    const e = Object.assign(document.createElement(name), props);
    e.append(...inside);
    return e;
  };

  const MAKE = {
    range(c) {
      const words = el('span');
      const input = el('input', { type: 'range', min: String(c.min), step: String(c.step ?? 1) });
      input.oninput = () => { stop(); cancelAnimationFrame(frame); state[c.key] = Number(input.value); settle(); show(); report(false); };
      input.onchange = () => report(true);
      widgets.push(() => {
        input.max = String(Math.min(c.max ?? Infinity, top(c.key)));
        input.value = String(state[c.key]);
        words.textContent = c.label(t, state);
        input.setAttribute('aria-valuetext', c.value ? c.value(t, state) : String(state[c.key]));
      });
      return el('label', { className: 'range' }, words, input);
    },
    select(c) {
      const words = el('span');
      const input = el('select');
      input.onchange = () => { stop(); go({ [c.key]: input.value, ...(typeof c.also === 'function' ? c.also(input.value) : c.also ?? {}) }); };
      widgets.push(() => {
        const list = c.options(t);
        if (input.options.length !== list.length || input.options[0].textContent !== list[0][1]) input.replaceChildren(...list.map(([value, label]) => el('option', { value }, label)));
        input.value = String(state[c.key]);
        words.textContent = c.label(t);
      });
      return el('label', {}, words, input);
    },
    check(c) {
      const words = el('span');
      const input = el('input', { type: 'checkbox' });
      input.onchange = () => { stop(); go({ [c.key]: input.checked }); };
      widgets.push(() => { input.checked = state[c.key]; words.textContent = c.label(t); });
      return el('label', {}, input, words);
    },
    steps(c) {
      const back = el('button', { type: 'button' });
      const next = el('button', { type: 'button' });
      const run = el('button', { type: 'button' });
      const count = el('span', { className: 'count' });
      const last = () => Math.min(c.max ?? Infinity, top(c.key));
      back.onclick = () => { stop(); if (state[c.key] > 0) go({ [c.key]: Math.ceil(state[c.key]) - 1 }); };
      next.onclick = () => { stop(); go({ [c.key]: state[c.key] >= last() ? 0 : Math.floor(state[c.key]) + 1 }); };
      run.onclick = () => {
        if (playing) { stop(); show(); report(true); return; }
        const forward = () => {
          if (state[c.key] >= last()) { stop(); show(); report(true); return; }
          go({ [c.key]: Math.floor(state[c.key]) + 1 }, false);
        };
        if (state[c.key] >= last()) go({ [c.key]: 0 }, false);
        playing = setInterval(forward, c.everyMs ?? 1100);
        forward();
      };
      widgets.push(() => {
        back.textContent = c.words(t).back;
        next.textContent = state[c.key] >= last() ? c.words(t).again : c.words(t).next;
        run.textContent = playing ? c.words(t).stop : c.words(t).run;
        back.setAttribute('aria-disabled', String(state[c.key] <= 0));
        run.hidden = still;
        count.textContent = c.words(t).count(state[c.key], last());
      });
      return el('div', { className: 'steps' }, back, next, run, count);
    },
    list(c) {
      const box = el('ol', { className: 'list' });
      widgets.push(() => {
        const items = c.items(t, state);
        while (box.children.length > items.length) box.lastChild.remove();
        items.forEach((item, i) => {
          if (!box.children[i]) {
            const b = el('button', { type: 'button' });
            b.onclick = () => { stop(); const to = c.to(state, i); if (to) go(to); };
            box.append(el('li', {}, b));
          }
          const b = box.children[i].firstChild;
          b.textContent = item.words;
          b.setAttribute('aria-pressed', String(item.taken));
        });
      });
      return box;
    },
    note(c) {
      const words = el('p', { className: 'note' });
      widgets.push(() => { words.textContent = c.when && !c.when(state) ? '' : c.text(t, state); });
      return words;
    },
    act(c) {
      const b = el('button', { type: 'button' });
      b.onclick = () => { stop(); const to = c.to(state); if (to) go(to); };
      widgets.push(() => { b.textContent = c.label(t, state); b.setAttribute('aria-disabled', String(!c.to(state))); });
      return b;
    },
    goto(c) {
      const b = el('button', { type: 'button' });
      b.onclick = () => { const to = c.to(state); if (to) channel?.navigateRef({ targetNodeId: to }); };
      widgets.push(() => { b.hidden = !channel || !c.to(state); b.textContent = c.label(t, state); });
      return b;
    },
  };

  function write() {
    document.title = t.title;
    root.lang = lang;
  }

  controls.append(...FIGURE.controls.map((c) => {
    const made = MAKE[c.type](c);
    if (c.when) widgets.push(() => { made.hidden = !c.when(state); });
    return made;
  }));
  FIGURE.wire?.({ drawing, state, go, stop, show, report: () => report(true), still: () => still });
  write();
  show();

  acceptFigureChannel(window, {
    onInit(params, opened) {
      channel = opened;
      if (params.locale in FIGURE.text) lang = params.locale;
      t = FIGURE.text[lang];
      capturing = params.mode === 'capture';
      still = still || params.reducedMotion === true;
      root.dataset.theme = params.theme;
      Object.assign(state, params.initialParams);
      settle();
      write();
      show();
      if (FIGURE.fits) { fit(); addEventListener('resize', fit); }
      else channel.resize({ heightPx: document.querySelector('main').scrollHeight });
      report(false);
    },
    onSetState(params) {
      stop();
      go(params.params, !capturing);
      if (capturing && params.stepId) channel.captureReady({ plateId: params.stepId, svgMarkup: new XMLSerializer().serializeToString(drawing) });
    },
  });

})();
