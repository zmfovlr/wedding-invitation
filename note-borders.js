"use strict";

// Keep the ink strokes at a constant width as messages wrap and the card changes height.
window.noteBorders = (() => {
  if (!window.ResizeObserver) return;
  const styles = ["plain", "corner", "ribbon", "heart", "arch", "stitch", "rings"];
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      drawBorder(target, Number(target.dataset.style), Number(target.dataset.seed));
    }
  });
  function decorate(card, key) {
    // Guest IDs are random. Mix their characters so each guest keeps the same design on every device.
    let seed = 0;
    for (const ch of key) seed = (Math.imul(seed, 31) + ch.codePointAt(0)) >>> 0;
    const style = seed % styles.length;
    card.dataset.border = styles[style];
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "note-border");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    // Mix the ID separately for the tilt, in tenths of a degree from -13 to +13.
    svg.dataset.tilt = ((Math.imul(seed, 0x9e3779b1) >>> 0) % 261 - 130) / 10;
    svg.dataset.style = style;
    svg.dataset.seed = seed % 65536;
    card.append(svg);
    observer.observe(svg);
  }
  // Sample the sketch's absolute M, Q and C commands once, then look up cord positions by length.
  function pathGuide(d) {
    const tokens = d.match(/[MLQC]|-?[\d.]+/g),
      pts = [];
    let k = 0,
      len = 0;
    const pair = () => ({ x: +tokens[k++], y: +tokens[k++] });
    const mix = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    while (k < tokens.length) {
      const cmd = tokens[k++],
        p = pts[pts.length - 1],
        a = pair();
      if (cmd === "M") {
        pts.push({ ...a, len });
        continue;
      }
      const b = pair(),
        c = cmd === "C" ? pair() : null;
      const steps = Math.max(
        10,
        Math.ceil(
          (Math.hypot(p.x - a.x, p.y - a.y) +
            Math.hypot(a.x - b.x, a.y - b.y) +
            (c ? Math.hypot(b.x - c.x, b.y - c.y) : 0)) /
            2,
        ),
      );
      for (let j = 1; j <= steps; j++) {
        const t = j / steps,
          u = mix(a, b, t),
          v = mix(mix(p, a, t), u, t);
        const q = c ? mix(v, mix(u, mix(b, c, t), t), t) : v;
        const prev = pts[pts.length - 1];
        len += Math.hypot(q.x - prev.x, q.y - prev.y);
        pts.push({ ...q, len });
      }
    }
    return {
      len,
      getPointAtLength(t) {
        let lo = 0,
          hi = pts.length - 1;
        while (hi > lo + 1) {
          let m = (hi + lo) >> 1;
          if (pts[m].len < t) lo = m;
          else hi = m;
        }
        const p = pts[lo],
          q = pts[hi];
        return mix(p, q, (t - p.len) / (q.len - p.len || 1));
      },
    };
  }
  const NS = "http://www.w3.org/2000/svg";
  function drawBorder(svg, i, seed) {
    const w = svg.clientWidth,
      h = svg.clientHeight;
    if (!w || !h) return;
    const mid = w / 2,
      b = h - 8,
      r = w - 8;
    const key = [w, h, i, seed].join();
    if (svg.dataset.size === key) return;
    svg.dataset.size = key;
    // Reserve at most 17px per side in the 36px gutter, even on tall messages.
    // Full rows also need to keep their corners within half the 10cqw row gap.
    const card = svg.parentElement;
    const scale = card.classList.contains("note-wide") ? 0.4 : 1;
    const tilt = Number(svg.dataset.tilt) * Math.min(scale, 150 / h);
    card.style.transform = `rotate(${tilt}deg)`;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.replaceChildren();
    let state = seed * 171 + 33;
    function random() {
      state = (state * 16807) % 2147483647;
      return state / 2147483647;
    }
    const n = (x) => Math.round(x * 100) / 100;
    let layer = svg;
    function group(transform, draw) {
      const parent = layer;
      layer = document.createElementNS(NS, "g");
      if (transform) layer.setAttribute("transform", transform);
      parent.append(layer);
      draw();
      layer = parent;
    }
    function pen(d, width = 0.72, alpha = 0.9) {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      path.setAttribute("stroke-width", width);
      path.setAttribute("opacity", alpha);
      layer.append(path);
      return path;
    }
    // A pair of ink contours and an occasional stray fibre follow each pencil line.
    function cord(d, thickness = 1.7, pitch = 4.25, pressure = 0.67) {
      const guide = pathGuide(d),
        len = guide.len;
      const shift = random() * 6.28;
      function point(t, v) {
        t = Math.min(len, Math.max(0, t));
        const a = guide.getPointAtLength(Math.max(0, t - 0.23)),
          p = guide.getPointAtLength(t),
          z = guide.getPointAtLength(Math.min(len, t + 0.23));
        const theta = Math.atan2(z.y - a.y, z.x - a.x);
        const off = v + 0.24 * Math.sin(shift + t * 0.16) + 0.11 * Math.sin(t * 0.49 + shift);
        return n(p.x - Math.sin(theta) * off) + " " + n(p.y + Math.cos(theta) * off);
      }
      let left = "M" + point(0, -thickness * 0.5),
        right = "M" + point(0, thickness * 0.5),
        twist = "",
        fibres = "";
      const half = thickness * 0.5;
      let t = 0;
      while (t < len - 0.05) {
        const span = Math.min(len - t, pitch * (0.84 + 0.32 * random()));
        left += " Q" + point(t + span * 0.52, -half - 0.5 * random()) + " " + point(t + span, -half + 0.24);
        right += " Q" + point(t + span * 0.5, half + 0.4 * random()) + " " + point(t + span, half - 0.17);
        if (span > 2.8) {
          twist +=
            " M" +
            point(t + 0.2, half * 0.96) +
            " Q" +
            point(t + span * 0.49, 0.08) +
            " " +
            point(t + span * 0.61, -half);
          if (random() < 0.13) {
            const s = random() < 0.5 ? -1 : 1;
            fibres +=
              " M" +
              point(t, s * half) +
              " q" +
              n(random() * 3 - 1.5) +
              " " +
              n(random() * 2 - 1) +
              " " +
              n(random() * 5 - 2.5) +
              " " +
              n(random() * 3 - 1.5);
          }
        }
        t += span;
      }
      pen(d, thickness * 0.82, 0.048);
      pen(left, pressure, 0.87);
      pen(right, pressure * 0.94, 0.75);
      pen(twist, pressure * 0.93, 0.83);
      if (fibres) pen(fibres, 0.5, 0.64);
    }
    const topY = 8 + 0.5 * random(),
      bottom = b - 0.5 * random();
    if (i === 0) {
      const simple = `M${mid-2} ${b} Q36 ${b-.7} 13 ${b} Q7 ${b} 8 ${b-6}
        C9 ${h*.55} 6.8 46 8.5 13 Q8.5 8 14 ${topY} Q${mid} 9 ${r-4} 8
        Q${r+.4} 7.5 ${r} 14 Q${r-.9} ${h*.5} ${r} ${b-5}
        Q${r+.5} ${b+.2} ${r-5} ${b} Q${mid+20} ${b+.8} ${mid+2} ${b}`;
      cord(simple, 1.52, 4.05, 0.67);
      pen(`M${mid-2} ${b+.5} l1.5 -1.4 2.1 1.9 1.2 -1.5 M${mid-1.5} ${b-1.6}l-.9 3 M${mid+1.7} ${b-1.35}l-1.3 3`, .85);
    } else if (i === 1) {
      pen("M7 29 L7 7 L" + (w - 7) + " 7 L" + (w - 7) + " " + (h - 7) + " H7Z", 0.55, 0.52);
      for (let side = 0; side < 2; side++) {
        const start = svg.children.length;
        cord("M1 34 Q13 23 32 1", 1.95, 4.3, 0.78);
        cord("M1 24 Q17 14 40 1", 1.55, 4.4, 0.7);
        pen("M18 14 Q20 15 21 18 M19 13 Q21 14 22 17 M20 12 Q22 14 23 16", 0.9);
        pen(
          "M20 16 Q23 25 30 22 Q31 20 26 18 Q23 17 20 16 Q28 18 32 25 M19 16 Q12 8 12 12 Q12 15 19 16 M20 16 Q22 23 19 30 M19 30l2 -2 M19 30l-1 -3",
          0.92,
        );
        if (side)
          for (const p of [...svg.children].slice(start))
            p.setAttribute("transform", "rotate(180 " + mid + " " + h / 2 + ")");
      }
    } else if (i === 2) {
      const open = `M${mid-2} 12 Q${mid*.55} 9.5 13 11 Q8 11 8 16 Q9 ${h*.6} 8 ${b-4}
        Q8 ${b} 13 ${bottom} Q${mid} ${b+1} ${r-5} ${b} Q${r} ${b} ${r} ${b-6}
        Q${r-1} 55 ${r} 16 Q${r} 10 ${r-5} 11 Q${r-30} 9.5 ${mid+2} 12`;
      cord(open, 1.35, 4.4, 0.64);
      const j = svg.children.length;
      cord("M-1 0 C-12 -12 -25 -7 -15 -2 Q-10 1 -1 0 C9 -10 23 -10 17 -4 Q13 0 1 0", 1.52, 4, 0.75);
      cord("M-1 1C-2 6 -6 10 -13 11M1 1 Q5 9 14 8", 1.38, 4, 0.67);
      pen(
        "M-2 -2 Q-3 1 -1 2 L2 2 Q3 -1 1 -2 Z M0 -2l-1 4 M1.4 -1.8l-1 4 M-13 11l-2 1 M-12 11l-2 -1 M14 8l2 1 M14 8l2 -1",
        0.93,
      );
      for (const p of [...svg.children].slice(j))
        p.setAttribute("transform", "translate(" + mid + " 12) rotate(-4)");
    } else if (i === 3) {
      cord("M5 8 Q" + mid + " 15 " + (w - 5) + " 8", 2.05, 4.5, 0.73);
      cord("M5 " + (b - 4) + " Q" + (mid - 26) + " " + (b + 0.7) + " " + (mid - 9) + " " + (b - 3), 1.7, 4, 0.68);
      cord(
        "M" + (mid + 9) + " " + (b - 3) + " Q" + (mid + 26) + " " + (b + 0.7) + " " + (w - 5) + " " + (b - 4),
        1.7,
        4,
        0.68,
      );
      const j = svg.children.length;
      cord("M-9 -2 C-12 -10 -6 -14 0 -7 C7 -15 14 -8 6 -2 Q3 1 0 3 Q-5 0 -9 -2", 1.37, 3.5, 0.72);
      for (const p of [...svg.children].slice(j))
        p.setAttribute("transform", "translate(" + mid + " " + (b - 1) + ") rotate(5)");
      pen(
        "M7 8 Q6 30 7 " + (b - 3) + " M" + (w - 7) + " 8 Q" + (w - 6) + " 62 " + (w - 7) + " " + (b - 4),
        0.55,
        0.5,
      );
      pen(
        "M2 6l4 3 -4 2 M" +
          (w - 2) +
          " 6l-4 3 4 1 M2 " +
          (b - 6) +
          "l4 2 -4 2 M" +
          (w - 2) +
          " " +
          (b - 6) +
          "l-4 2 4 2",
        0.67,
      );
    } else if (i === 4) {
      // An arched cord with a small olive sprig.
      cord(
        `M${mid-14} 12 C27 15 8 23 8 43 Q9 ${h*.57} 8 ${b-5}
         Q8 ${b} 13 ${b} Q${mid} ${b+1} ${r-6} ${b} Q${r} ${b} ${r} ${b-6}
         Q${r-1} ${h*.56} ${r} 43 C${r} 24 ${w-27} 15 ${mid+14} 12`,
        1.44, 4.3, .66,
      );
      group(`translate(${mid} 12)`, () => {
        pen(
          "M-16 0 Q-8 4 0 1 Q8 -2 15 -1 M-7 2 Q-12 -1 -11 -6 Q-5 -4 -7 2 " +
          "M-3 2 Q-8 1 -14 8 Q-7 9 -3 2 M0 1 Q-6 -2 -5 -8 Q1 -6 0 1 " +
          "M2 0 Q5 6 12 5 Q10 -1 2 0 M4 0 Q6 -6 12 -7 Q10 -1 4 0", .98, .96,
        );
        pen("M-7 2l-3 -6 M-4 2l-8 5 M0 1l-4 -7 M2 0l8 4 M4 0l6 -5", .6, .8);
      });
    } else if (i === 5) {
      // Cross stitches hold the cord at the corners.
      for (const angle of [0, 180]) {
        group(`rotate(${angle} ${mid} ${h/2})`, () => {
          cord(`M14 9 Q${mid-3} 10 ${w-14} 9`, 1.64, 4, .72);
          let seam = "";
          const count = Math.round((h-28)/7), step = (h-28)/count;
          for (let k = 0; k < count; k++) {
            seam += ` M${n(8.7+random()*.65)} ${n(15+step*k)} q-.35 2 ${n(random()*.5-.25)} ${n(step*.58)}`;
          }
          pen(seam, 1.08, .8);
          for (const x of [9, w-9]) {
            group(`translate(${x} 9) rotate(${n(random()*9-4.5)})`, () => {
              cord("M-4.5 -4 Q0 1 4.3 4.7", 1.48, 3.6, .7);
              cord("M-4.1 4.5 Q1 .5 4.4 -4.5", 1.46, 3.6, .7);
              pen("M-5 -5l.9 .4 M-5 5l.6 -.3 M5 -5l-.65 .3 M5 5l-.6 -.35", 1.6, .8);
            });
          }
        });
      }
    } else if (i === 6) {
      // Two interlocking rings with open space along the sides.
      for (const transform of ["", `translate(${w} 0) scale(-1 1)`]) {
        group(transform, () => {
          cord(`M7 9 Q${mid*.54} 17 ${mid-13} 12`, 1.64, 4.1, .72);
          pen("M7 9 Q6.6 36 7.5 44 M7 9l-3 -3 M7 10l-4 1 M7 9l-.7 -4", .82, .78);
          pen(`M7 ${b-31} Q6.5 ${b-16} 7 ${b-2}`, .73, .77);
        });
      }
      group(`translate(${mid} 12) rotate(-6)`, () => {
        cord("M1 -3.9 C-2 -10 -13 -7 -13 0 C-13 9 -1.5 10 1.4 3.4 Q2.7 1 2 -1", 1.37, 3.8, .74);
        cord("M-1 3.9 C2 10 13 7 13 0 C13 -9 1.5 -10 -1.4 -3.4 Q-2.7 -1 -2 1", 1.37, 3.8, .74);
        pen("M-15 -2l1 4 M-16.7 -2l1 4 M15 -2l-1 4 M16.6 -2l-1 4", .94);
      });
      cord(`M7 ${b-2} Q${mid} ${b+1} ${w-7} ${b-2}`, 1.55, 4.4, .69);
      pen(`M3 ${b}l4 -2 -3 -2 M${w-3} ${b}l-4 -2 3 -2`, .81);
    }
  }
  return { decorate, disconnect: () => observer.disconnect() };
})();
