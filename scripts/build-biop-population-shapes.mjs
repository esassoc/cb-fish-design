#!/usr/bin/env node
// build-biop-population-shapes — regenerate the BiOp population boundaries the
// BiOp annual review map (cbf-biop-review-map) draws and places worksites in.
//
// WHY: the annual report places a WSE in a population by whether its first
// worksite falls inside that population's shape, so the review map has to show
// the real shapes. CBFish publishes them from its GeoServer as
// TaurusGeoWorkspace:pop (dbo.vMapPopulation); `IsAprRelevant` marks the 46
// populations the annual progress report covers — exactly the populations of
// the MPGs in src/data/biop-annual-review.mjs. Chinook and steelhead each have
// their own shape for a river, so shapes are keyed by MPG.
//
// INPUT: fetched live from CBFish prod's public WFS (no key needed), or a saved
// GetFeature response passed as the argument:
//   https://mapserver.cbfish.org/geoserver/wfs?service=WFS&version=1.0.0&request=GetFeature
//     &typeName=TaurusGeoWorkspace:pop&propertyName=PopulationID,PopulationName,MajorPopulationGroupID,PopulationFeature
//     &CQL_FILTER=IsAprRelevant=true&outputFormat=application/json&srsName=EPSG:4326
//
// OUTPUT: src/data/biop-population-shapes.json — [{ mpg, population,
// populationId, rings: [[lat, lon], …][] }]. Outer rings only (holes dropped),
// Douglas-Peucker simplified to 0.004° (~350 m) and rounded to 4 decimals:
// ~25 MB of source down to ~150 KB, invisible at the zooms the review uses.
//
// Usage: node scripts/build-biop-population-shapes.mjs [saved-response.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const URL_ =
  'https://mapserver.cbfish.org/geoserver/wfs?service=WFS&version=1.0.0&request=GetFeature' +
  '&typeName=TaurusGeoWorkspace:pop&propertyName=PopulationID,PopulationName,MajorPopulationGroupID,PopulationFeature' +
  '&CQL_FILTER=IsAprRelevant=true&outputFormat=application/json&srsName=EPSG:4326';
const TOLERANCE = 0.004;
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/biop-population-shapes.json');

// CBFish MajorPopulationGroupID → the prototype's MPG key.
const MPG = {
  71: 'uc-chinook-nc',
  73: 'uc-steelhead-nc',
  94: 'sr-chinook-lower-snake',
  95: 'sr-steelhead-lower-snake',
  96: 'sr-steelhead-clearwater',
  98: 'sr-steelhead-grande-ronde',
  100: 'sr-steelhead-salmon',
  102: 'sr-steelhead-imnaha',
  111: 'sr-chinook-gr-imnaha',
  117: 'sr-chinook-upper-salmon',
};

/** Douglas-Peucker on an open polyline. */
function simplifyOpen(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1e-12;
    let idx = -1, max = 0;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > eps) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** A closed ring starts and ends on one point, so split it at its farthest point first. */
function simplifyRing(ring, eps) {
  let far = 0, fd = -1;
  for (let i = 1; i < ring.length; i++) {
    const d = Math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]);
    if (d > fd) { fd = d; far = i; }
  }
  return [...simplifyOpen(ring.slice(0, far + 1), eps), ...simplifyOpen(ring.slice(far), eps).slice(1)];
}

const area = (r) => {
  let s = 0;
  for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
  return Math.abs(s / 2);
};

const src = process.argv[2]
  ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
  : await (await fetch(URL_)).json();

const shapes = src.features
  .map((f) => {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    const rings = polys
      .map((p) => p[0])
      .filter((r) => area(r) > 1e-4) // drop slivers
      .map((r) => simplifyRing(r, TOLERANCE).map(([lon, lat]) => [Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4]));
    const mpg = MPG[f.properties.MajorPopulationGroupID];
    if (!mpg) throw new Error(`Unmapped MPG ${f.properties.MajorPopulationGroupID} (${f.properties.PopulationName})`);
    return { mpg, population: f.properties.PopulationName, populationId: f.properties.PopulationID, rings };
  })
  .sort((a, b) => a.mpg.localeCompare(b.mpg) || a.population.localeCompare(b.population));

fs.writeFileSync(OUT, JSON.stringify(shapes));
const verts = shapes.reduce((n, s) => n + s.rings.reduce((m, r) => m + r.length, 0), 0);
console.log(`${shapes.length} populations, ${verts} vertices, ${fs.statSync(OUT).size} bytes → ${path.relative(process.cwd(), OUT)}`);
