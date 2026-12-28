// ── Region geometry: combine polygons and measure the result ──────────────
// Loaded before map-sow.js. Pure geometry on {lat, lng} points: no map, no DOM
// (so src/lib/map-sow-regions.test.ts can run it in Node).
//
// mapRegion(shapes, keep) answers "which area satisfies this rule?" for any mix of
// shapes: a designed floodplain minus earlier floodplains minus every channel, or
// the part of a wetland polygon outside all existing wetlands.
//   shapes: [[outerRing, hole, hole…], …]
//   keep:   function(inside) → bool, where inside[i] says whether a spot is in shapes[i]
// Returns [{outer:[{lat,lng}], holes:[[{lat,lng}]]}], one entry per separate piece.
//
// Every edge is split where it meets another, each piece is kept only if the rule
// holds on exactly one side of it, and the kept pieces are chained into rings.
// Unlike walking crossings in order (clipConcave), shared and overlapping edges
// aren't a special case, and they're common here: shapes drawn past the project
// boundary are all cut along the same line, and a copied floodplain is identical
// to its source.
var REGION_SNAP_M = 1e-7;   // vertices closer than this are one vertex
var REGION_PROBE_M = 1e-6;  // how far to either side of an edge the rule is tested
var REGION_GAP_M = 0.01;    // a break in an outline up to this wide is bridged
var REGION_MIN_M2 = 1;      // slivers smaller than this are dropped

function mapRegion(shapes, keep) {
  shapes = shapes.map(function(s){ return (s || []).filter(function(r){ return r && r.length >= 3; }); });
  var first = null;
  shapes.forEach(function(s){ if (!first && s.length) first = s[0][0]; });
  if (!first) return [];
  var M = 111320, cosLat = Math.cos(first.lat * Math.PI / 180), nodes = [], grid = {};

  // Local metres, with near-identical vertices merged into one node.
  function node(x, y) {
    var gx = Math.floor(x / REGION_SNAP_M), gy = Math.floor(y / REGION_SNAP_M);
    for (var i = gx - 1; i <= gx + 1; i++) for (var j = gy - 1; j <= gy + 1; j++) {
      var at = grid[i + ',' + j];
      if (at !== undefined && Math.abs(nodes[at].x - x) <= REGION_SNAP_M && Math.abs(nodes[at].y - y) <= REGION_SNAP_M) return at;
    }
    nodes.push({x: x, y: y});
    grid[gx + ',' + gy] = nodes.length - 1;
    return nodes.length - 1;
  }
  var edges = [];
  var local = shapes.map(function(s){ return s.map(function(ring){
    var ids = ring.map(function(p){ return node((p.lng - first.lng) * M * cosLat, (p.lat - first.lat) * M); });
    ids.forEach(function(a, i){ var b = ids[(i + 1) % ids.length]; if (a !== b) edges.push({a: a, b: b, cuts: []}); });
    return ids.map(function(i){ return nodes[i]; });
  }); });

  edges.forEach(function(e){
    var p = nodes[e.a], q = nodes[e.b];
    e.x0 = Math.min(p.x, q.x) - REGION_SNAP_M; e.x1 = Math.max(p.x, q.x) + REGION_SNAP_M;
    e.y0 = Math.min(p.y, q.y) - REGION_SNAP_M; e.y1 = Math.max(p.y, q.y) + REGION_SNAP_M;
  });
  // Where along e (0–1) a node sits, if it's on e between its ends.
  function cutAt(e, n) {
    if (n === e.a || n === e.b) return;
    var p = nodes[e.a], q = nodes[e.b], c = nodes[n], dx = q.x - p.x, dy = q.y - p.y, l2 = dx * dx + dy * dy;
    var t = ((c.x - p.x) * dx + (c.y - p.y) * dy) / l2;
    if (t <= 0 || t >= 1) return;
    var ox = p.x + t * dx - c.x, oy = p.y + t * dy - c.y;
    if (ox * ox + oy * oy <= 4 * REGION_SNAP_M * REGION_SNAP_M) e.cuts.push({t: t, n: n});
  }
  // Sweep in x, so only edges that could meet are compared.
  var order = edges.slice().sort(function(e, f){ return e.x0 - f.x0; });
  for (var i = 0; i < order.length; i++) for (var j = i + 1; j < order.length && order[j].x0 <= order[i].x1; j++) {
    var e = order[i], f = order[j];
    if (e.y0 > f.y1 || f.y0 > e.y1) continue;
    cutAt(e, f.a); cutAt(e, f.b); cutAt(f, e.a); cutAt(f, e.b);
    var p = nodes[e.a], q = nodes[e.b], r = nodes[f.a], s = nodes[f.b];
    var ex = q.x - p.x, ey = q.y - p.y, fx = s.x - r.x, fy = s.y - r.y, den = ex * fy - ey * fx;
    if (Math.abs(den) < 1e-12) continue;
    var t = ((r.x - p.x) * fy - (r.y - p.y) * fx) / den, u = ((r.x - p.x) * ey - (r.y - p.y) * ex) / den;
    if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
    var n = node(p.x + t * ex, p.y + t * ey);
    if (n !== e.a && n !== e.b) e.cuts.push({t: t, n: n});
    if (n !== f.a && n !== f.b) f.cuts.push({t: u, n: n});
  }

  // Winding number, so a ring that folds over itself still counts as filled.
  function inRing(x, y, ring) {
    var w = 0;
    for (var i = 0; i < ring.length; i++) {
      var a = ring[i], b = ring[(i + 1) % ring.length];
      if ((a.y <= y) === (b.y <= y)) continue;
      var side = (b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y);
      if (a.y <= y ? side > 0 : side < 0) w += a.y <= y ? 1 : -1;
    }
    return w !== 0;
  }
  var boxes = local.map(function(s){
    var xs = (s[0] || []).map(function(p){ return p.x; }), ys = (s[0] || []).map(function(p){ return p.y; });
    return {x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys)};
  });
  function kept(x, y) {
    return !!keep(local.map(function(s, i){
      var b = boxes[i];
      return s.length > 0 && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && inRing(x, y, s[0]) && !s.slice(1).some(function(h){ return inRing(x, y, h); });
    }));
  }

  // Kept edges run with the region on their left.
  var out = {}, seen = {};
  edges.forEach(function(e){
    var stops = [{t: 0, n: e.a}].concat(e.cuts.sort(function(c, d){ return c.t - d.t; }), [{t: 1, n: e.b}]);
    for (var i = 1; i < stops.length; i++) {
      var a = stops[i - 1].n, b = stops[i].n, key = Math.min(a, b) + ',' + Math.max(a, b);
      if (a === b || seen[key]) continue;
      seen[key] = true;
      var p = nodes[a], q = nodes[b], dx = q.x - p.x, dy = q.y - p.y, len = Math.sqrt(dx * dx + dy * dy);
      var mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, ox = -dy / len * REGION_PROBE_M, oy = dx / len * REGION_PROBE_M;
      var left = kept(mx + ox, my + oy), right = kept(mx - ox, my - oy);
      if (left !== right) { var from = left ? a : b; (out[from] = out[from] || []).push({to: left ? b : a}); }
    }
  });

  // Chain into rings. Where several edges leave a vertex, take the sharpest left
  // turn, so shapes that only touch at a corner stay separate.
  var rings = [];
  Object.keys(out).forEach(function(k){ out[k].forEach(function(startEdge){
    if (startEdge.used) return;
    var ring = [], at = +k, edge = startEdge;
    while (edge && !edge.used) {
      edge.used = true; ring.push(at);
      var here = nodes[edge.to], back = Math.atan2(nodes[at].y - here.y, nodes[at].x - here.x), best = null, bestTurn = Infinity;
      (out[edge.to] || []).forEach(function(c){
        if (c.used && c !== startEdge) return;
        // Clockwise angle from the way we came in: smallest = sharpest left turn.
        var turn = back - Math.atan2(nodes[c.to].y - here.y, nodes[c.to].x - here.x);
        while (turn <= 1e-9) turn += 2 * Math.PI;
        if (turn < bestTurn) { bestTurn = turn; best = c; }
      });
      at = edge.to; edge = best;
      // Where edges nearly coincide, a piece shorter than the probe distance can be
      // judged wrongly and leave a tiny break. Bridge it to the closest loose end.
      if (!edge && at !== +k) {
        var gap = Math.hypot(nodes[at].x - nodes[k].x, nodes[at].y - nodes[k].y), to = null;
        if (gap > REGION_GAP_M) gap = REGION_GAP_M;
        Object.keys(out).forEach(function(m){
          var d = Math.hypot(nodes[at].x - nodes[m].x, nodes[at].y - nodes[m].y);
          var free = d < gap && out[m].filter(function(c){ return !c.used; })[0];
          if (free) { gap = d; to = m; edge = free; }
        });
        if (edge) { ring.push(at); at = +to; }
      }
    }
    if (ring.length >= 3) rings.push(ring.map(function(n){ return nodes[n]; }));
  }); });

  function signedArea(ring) {
    return ring.reduce(function(sum, a, i){ var b = ring[(i + 1) % ring.length]; return sum + a.x * b.y - b.x * a.y; }, 0) / 2;
  }
  function toLatLng(ring) {
    return ring.map(function(p){ return {lat: first.lat + p.y / M, lng: first.lng + p.x / (M * cosLat)}; });
  }
  // Counter-clockwise rings are outlines, clockwise ones are holes.
  var parts = [], holes = [];
  rings.forEach(function(ring){
    var a = signedArea(ring);
    if (a >= REGION_MIN_M2) parts.push({ring: ring, area: a, holes: []});
    else if (a <= -REGION_MIN_M2) holes.push(ring);
  });
  holes.forEach(function(h){
    // Just outside the hole's own edge, which is inside the piece it belongs to.
    var a = h[0], b = h[1], dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy);
    var x = (a.x + b.x) / 2 - dy / len * REGION_PROBE_M, y = (a.y + b.y) / 2 + dx / len * REGION_PROBE_M;
    var home = parts.filter(function(p){ return inRing(x, y, p.ring); }).sort(function(p, q){ return p.area - q.area; })[0];
    if (home) home.holes.push(h);
  });
  return parts.sort(function(p, q){ return q.area - p.area; })
    .map(function(p){ return {outer: toLatLng(p.ring), holes: p.holes.map(toLatLng)}; });
}

// Does a closed ring cross itself?
function ringCrossesItself(ring) {
  function side(a, b, p) { return (b.lng - a.lng) * (p.lat - a.lat) - (b.lat - a.lat) * (p.lng - a.lng); }
  var n = ring.length;
  for (var i = 0; i < n; i++) {
    var a = ring[i], b = ring[(i + 1) % n];
    for (var j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // neighbours
      var c = ring[j], d = ring[(j + 1) % n];
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
    }
  }
  return false;
}

// Outline of everything within halfW metres of a line, squared off at its two ends.
// Built as the union of one round-ended strip per segment, so it can't fold over
// itself however sharply the line turns.
function lineBuffer(pts, halfW) {
  var M = 111320, cosLat = Math.cos(pts[0].lat * Math.PI / 180), STEPS = 12;
  var strips = [];
  for (var i = 0; i < pts.length - 1; i++) {
    var a = pts[i], b = pts[i + 1];
    var dx = (b.lng - a.lng) * M * cosLat, dy = (b.lat - a.lat) * M;
    if (!dx && !dy) continue;
    var dir = Math.atan2(dy, dx), strip = [];
    // Half circle round each end, or just its two corners at the ends of the line.
    [[b, dir - Math.PI / 2, i === pts.length - 2], [a, dir + Math.PI / 2, i === 0]].forEach(function(end){
      for (var k = 0; k <= STEPS; k += end[2] ? STEPS : 1) {
        var t = end[1] + Math.PI * k / STEPS;
        strip.push({lat: end[0].lat + halfW * Math.sin(t) / M, lng: end[0].lng + halfW * Math.cos(t) / (M * cosLat)});
      }
    });
    strips.push([strip]);
  }
  var parts = mapRegion(strips, function(inside){ return inside.some(Boolean); });
  return parts.length ? parts[0].outer : null;
}
