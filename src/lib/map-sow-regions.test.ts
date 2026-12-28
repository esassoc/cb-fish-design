import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// map-sow-regions.js is a plain browser script (globals, no exports), so load it as one.
type Pt = { lat: number; lng: number };
type Part = { outer: Pt[]; holes: Pt[][] };
const src = readFileSync(new URL('../../public/scripts/map-sow-regions.js', import.meta.url), 'utf8');
const { mapRegion, lineBuffer, ringCrossesItself } = new Function(
  src + '\nreturn { mapRegion, lineBuffer, ringCrossesItself };',
)() as {
  mapRegion: (shapes: Pt[][][], keep: (inside: boolean[]) => boolean) => Part[];
  lineBuffer: (pts: Pt[], halfW: number) => Pt[];
  ringCrossesItself: (ring: Pt[]) => boolean;
};

const M = 111320;
const cos = Math.cos((45.5 * Math.PI) / 180);
const ring = (pts: number[][]): Pt[] => pts.map(([x, y]) => ({ lat: 45.5 + y / M, lng: -119.5 + x / (M * cos) }));
const box = (x0: number, y0: number, x1: number, y1: number) => ring([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const ringArea = (r: Pt[]) => {
  let a = 0;
  r.forEach((p, i) => {
    const q = r[(i + 1) % r.length];
    a += (p.lng - r[0].lng) * (q.lat - r[0].lat) - (q.lng - r[0].lng) * (p.lat - r[0].lat);
  });
  return Math.abs((a / 2) * M * M * cos);
};
const area = (parts: Part[]) =>
  parts.reduce((s, p) => s + ringArea(p.outer) - p.holes.reduce((h, r) => h + ringArea(r), 0), 0);
const minus = (i: boolean[]) => i[0] && !i.slice(1).some(Boolean);
const near = (v: number, want: number) => expect(Math.abs(v - want)).toBeLessThan(Math.max(1, want * 0.001));

describe('mapRegion', () => {
  it('trims a partial overlap', () => near(area(mapRegion([[box(0, 0, 100, 100)], [box(50, 0, 200, 100)]], minus)), 5000));

  it('leaves nothing of an identical copy', () => {
    expect(mapRegion([[box(0, 0, 100, 100)], [box(0, 0, 100, 100)]], minus)).toEqual([]);
  });

  it('cuts a hole for a shape wholly inside', () => {
    const r = mapRegion([[box(0, 0, 100, 100)], [box(25, 25, 75, 75)]], minus);
    expect(r).toHaveLength(1);
    expect(r[0].holes).toHaveLength(1);
    near(area(r), 7500);
  });

  it('splits into two pieces when crossed', () => {
    const r = mapRegion([[box(0, 0, 100, 100)], [box(-10, 40, 110, 60)]], minus);
    expect(r).toHaveLength(2);
    near(area(r), 8000);
  });

  it('counts overlapping channels once', () => {
    near(area(mapRegion([[box(0, 0, 100, 100)], [box(10, 10, 60, 60)], [box(40, 40, 90, 90)]], minus)), 10000 - 4600);
  });

  it('respects islands in an existing wetland', () => {
    const wet = [box(0, 0, 100, 100), box(40, 40, 60, 60)];
    const drawn = [box(20, 20, 150, 80)];
    near(area(mapRegion([drawn, wet], (i) => i[0] && i[1])), 80 * 60 - 400);
    near(area(mapRegion([drawn, wet], (i) => i[0] && !i[1])), 50 * 60 + 400);
  });

  it('always splits a polygon into parts that add up to it', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const star = () => {
      const cx = rnd() * 200, cy = rnd() * 200, n = 5 + Math.floor(rnd() * 30);
      return ring(Array.from({ length: n }, (_, k) => {
        const a = (k / n) * 2 * Math.PI, r = 40 + rnd() * 120;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      }));
    };
    for (let k = 0; k < 1500; k++) {
      const a = star(), b = star(), c = star();
      const inside = area(mapRegion([[a], [b], [c]], (i) => i[0] && (i[1] || i[2])));
      const outside = area(mapRegion([[a], [b], [c]], minus));
      expect(Math.abs(inside + outside - ringArea(a)), 'case ' + k).toBeLessThan(5);
    }
  });
});

describe('lineBuffer', () => {
  it('is a plain rectangle for a straight line', () => near(ringArea(lineBuffer(ring([[0, 0], [100, 0]]), 10)), 2000));

  it('does not fold over itself where the line jogs within its own width', () => {
    // Traced from a reach that jogs 25 m sideways in a 180 m wide channel.
    const jog = ring([[0, -305], [45, -330], [160, -485], [255, -551], [310, -551], [425, -517], [470, -490], [568, -466], [597, -430], [618, -440], [775, -355], [930, -300], [1090, -288]]);
    const b = lineBuffer(jog, 90);
    expect(ringCrossesItself(b)).toBe(false);
    // Every point of the reach is inside, and the area is close to length × width.
    let len = 0;
    jog.slice(1).forEach((p, i) => (len += Math.hypot((p.lng - jog[i].lng) * M * cos, (p.lat - jog[i].lat) * M)));
    expect(ringArea(b) / (len * 180)).toBeGreaterThan(0.9);
    expect(ringArea(b) / (len * 180)).toBeLessThan(1.02);
  });

  it('spots a ring that crosses itself', () => {
    expect(ringCrossesItself(ring([[0, 0], [10, 10], [10, 0], [0, 10]]))).toBe(true);
    expect(ringCrossesItself(box(0, 0, 10, 10))).toBe(false);
  });

  it('matches the true area for random winding lines', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 60; k++) {
      let x = 0, y = 0, dir = 0;
      const xy = [[0, 0]];
      for (let i = 0; i < 40; i++) {
        dir = dir * 0.7 + (rnd() - 0.5) * 2.4;
        const step = 2 + rnd() * 30;
        xy.push([(x += step * Math.cos(dir)), (y += step * Math.sin(dir))]);
      }
      const b = lineBuffer(ring(xy), 25);
      expect(ringCrossesItself(b), 'line ' + k).toBe(false);
      // Independent check: 2 m grid of points within 25 m of the line, ends squared off.
      const xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]);
      let cells = 0;
      const poly = b.map((p) => [(p.lng + 119.5) * M * cos, (p.lat - 45.5) * M]);
      let missed = 0;
      for (let gx = Math.min(...xs) - 30; gx < Math.max(...xs) + 30; gx += 2) for (let gy = Math.min(...ys) - 30; gy < Math.max(...ys) + 30; gy += 2) {
        const near25 = xy.slice(1).some((q, i) => {
          const p = xy[i], dx = q[0] - p[0], dy = q[1] - p[1];
          let u = ((gx - p[0]) * dx + (gy - p[1]) * dy) / (dx * dx + dy * dy);
          if ((i === 0 && u < 0) || (i === xy.length - 2 && u > 1)) return false;
          u = Math.max(0, Math.min(1, u));
          return Math.hypot(gx - p[0] - u * dx, gy - p[1] - u * dy) < 24.5;
        });
        if (!near25) continue;
        cells++;
        let inside = false;
        poly.forEach((a, i) => {
          const c = poly[(i + 1) % poly.length];
          if (a[1] > gy !== c[1] > gy && gx < ((c[0] - a[0]) * (gy - a[1])) / (c[1] - a[1]) + a[0]) inside = !inside;
        });
        if (!inside) missed++;
      }
      expect(missed, 'line ' + k).toBe(0);
      expect(ringArea(b) / (cells * 4), 'line ' + k).toBeLessThan(1.12); // no stray extra ground
    }
  }, 30000);

  it('copes with a long detailed reach', () => {
    const pts = ring(Array.from({ length: 500 }, (_, i) => [i * 10, 40 * Math.sin(i / 3) + 100 * Math.sin(i / 25)]));
    const t = Date.now();
    expect(ringCrossesItself(lineBuffer(pts, 30))).toBe(false);
    expect(Date.now() - t).toBeLessThan(3000);
  });
});
