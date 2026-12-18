// BiOp population boundaries and the geometry the BiOp annual review needs on
// them: is a point inside a population, how far outside is it, and where to put
// an invented worksite so the demo agrees with the real shapes.
//
// The shapes are CBFish's own (GeoServer TaurusGeoWorkspace:pop, the 46
// populations with IsAprRelevant), simplified to ~350 m by
// scripts/build-biop-population-shapes.mjs. Chinook and steelhead each have a
// shape per river, so a shape belongs to one MPG. Worksite positions in the
// demo are invented; the boundaries are real.
import SHAPES from './biop-population-shapes.json';

/** @typedef {{ mpg: string; population: string; populationId: number; rings: [number, number][][] }} PopulationShape */

/** @type {PopulationShape[]} Every BiOp population shape, one per MPG it belongs to. */
export const POPULATION_SHAPES = SHAPES;

/** Every shape for a population name (one per MPG listing that river). */
export const shapesFor = (population) => POPULATION_SHAPES.filter((s) => s.population === population);

// ---------------------------------------------------------------------------
// Geometry. Points are [lat, lon]; distances are km on a local equirectangular
// projection, plenty at the scale of one population.
// ---------------------------------------------------------------------------

const KM = 111.32;
const cosLat = (lat) => Math.cos((lat * Math.PI) / 180);

function ringContains([lat, lon], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i];
    const [yj, xj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Is the point inside the shape (any of its rings)? */
export const shapeContains = (shape, p) => shape.rings.some((r) => ringContains(p, r));

/** Is the point inside any BiOp population at all? */
export const inAnyPopulation = (p) => POPULATION_SHAPES.some((s) => shapeContains(s, p));

/** The nearest point on a set of shapes' edges to `p`, and its distance in km. */
export function nearestEdge(p, shapes) {
  const k = cosLat(p[0]);
  let best = { km: Infinity, at: p };
  for (const s of shapes) {
    for (const ring of s.rings) {
      for (let i = 0; i < ring.length - 1; i++) {
        const [ay, ax] = ring[i];
        const [by, bx] = ring[i + 1];
        const vx = (bx - ax) * k, vy = by - ay;
        const px = (p[1] - ax) * k, py = p[0] - ay;
        const t = Math.max(0, Math.min(1, (px * vx + py * vy) / (vx * vx + vy * vy || 1e-18)));
        const km = Math.hypot(px - t * vx, py - t * vy) * KM;
        if (km < best.km) best = { km, at: [ay + t * (by - ay), ax + t * (bx - ax)] };
      }
    }
  }
  return best;
}

/** mulberry32, seeded from the caller's random draws so placement stays deterministic. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bbox(shapes) {
  const pts = shapes.flatMap((s) => s.rings.flat());
  const lats = pts.map((p) => p[0]), lons = pts.map((p) => p[1]);
  return { s: Math.min(...lats), n: Math.max(...lats), w: Math.min(...lons), e: Math.max(...lons) };
}

/**
 * An invented worksite inside a population: inside EVERY shape of that name
 * (a river that is both a chinook and a steelhead population counts toward
 * both), at least 300 m from the edge so rounding can't push it out. `u`, `v`
 * are two draws from the caller's seeded stream.
 */
export function placeInPopulation(population, u, v) {
  const shapes = shapesFor(population);
  const b = bbox(shapes);
  const R = rng(Math.floor(u * 2 ** 31) ^ Math.floor(v * 2 ** 20));
  let fallback = null;
  for (let i = 0; i < 400; i++) {
    const p = [b.s + R() * (b.n - b.s), b.w + R() * (b.e - b.w)];
    if (!shapes.every((s) => shapeContains(s, p))) continue;
    if (nearestEdge(p, shapes).km < 0.3) { fallback ??= p; continue; }
    return [round5(p[0]), round5(p[1])];
  }
  if (fallback) return [round5(fallback[0]), round5(fallback[1])];
  throw new Error(`No point found inside ${population}`);
}

/**
 * An invented first worksite just OUTSIDE a population — the nearby work the
 * report leaves out: about `targetKm` beyond the population's edge and inside
 * no BiOp population at all. Returns [lat, lon, km] where km is the measured
 * distance to the population's edge.
 */
export function placeOutsidePopulation(population, targetKm, u, v) {
  const shapes = shapesFor(population);
  const ring = shapes[0].rings.reduce((a, r) => (r.length > a.length ? r : a));
  const n = ring.length - 1;
  const start = Math.floor(u * n);
  for (let k = 0; k < n; k++) {
    const i = (start + k * 13) % n;
    const prev = ring[(i - 1 + n) % n], next = ring[(i + 1) % n], at = ring[i];
    const c = cosLat(at[0]);
    // Edge normal in km space; try both sides, keep the one that leaves the shape.
    const ex = (next[1] - prev[1]) * c, ey = next[0] - prev[0];
    const len = Math.hypot(ex, ey) || 1;
    const dist = targetKm * (0.9 + 0.2 * v);
    for (const sign of [1, -1]) {
      const nx = (sign * ey) / len, ny = (-sign * ex) / len;
      const p = [at[0] + (ny * dist) / KM, at[1] + (nx * dist) / (KM * c)];
      if (inAnyPopulation(p)) continue;
      const km = nearestEdge(p, shapes).km;
      if (km < targetKm * 0.6 || km > targetKm * 1.5) continue;
      return [round5(p[0]), round5(p[1]), Math.round(km * 10) / 10];
    }
  }
  throw new Error(`No point found outside ${population}`);
}

const round5 = (x) => Math.round(x * 1e5) / 1e5;
