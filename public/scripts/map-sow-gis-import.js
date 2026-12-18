// ── Import from file (GIS) ────────────────────────────────────────────────
// Loaded after map-sow.js and uses its globals (map, getActiveWE, startPPDraw,
// finishPPDraw, startSOWDraw, finishSOWDraw, clipPtsToPerimeter, geoLen…).
//
// Every drawing step has an "Import from file" button that opens
// #gis-import-modal: pick a GIS file (GeoJSON, KML, KMZ, GPX or zipped
// shapefile), choose the feature(s) to use (only features of the shape the
// step needs can be picked; the rest are listed greyed out with the reason),
// and confirm. Each chosen shape then goes through the exact path a hand-drawn
// one does: the step's own Draw/Add action starts the draw, the imported points
// become drawPts, and the normal finish saves it. So clipping to the boundary,
// measurements, flow direction, labels, numbering and the edit/redraw/delete
// tools all behave the same as for a drawn shape.
//
// A target (GIS_TARGETS) is one thing a step draws: its shape (polygon, line,
// point), whether it takes one feature or several, and how to save one. Steps
// with one shape replace it; steps that hold a list (wetlands, removals,
// secondary channels, structures, gravel) add one item per chosen feature.
//
// The dialog is esa-dialog, the file picker esa-file-upload, the choice
// esa-radio-group (one feature) or esa-checkbox-group (several), with an
// esa-checkbox to select all.
//
// bcn-lego-checked: the string-built buttons here are each step's "Import from
// file", a sibling of the panel's existing Draw/Add/redo buttons — all built
// by map-sow.js's step panels as <button class="wz-action-btn">, <button
// class="pm-draw-btn"> or the rows' small inline-styled buttons. This one takes
// the same element and class as its neighbours (variant 'step', 'add', 'row');
// using esa-button for it alone would make it the odd one out, and the
// panel's buttons should move to esa-button together, not piecemeal. Checked
// Beacon: it has no GIS import to port.
//
// The shapefile/zip libraries (shpjs, fflate) are loaded on first use via
// window.msowLoadGisLibs (map-sow.astro), not with the page.

var GIS_GEO_NAME = { polygon: 'Polygon', line: 'Line', point: 'Point' };
var GIS_GEO_NOUN = { polygon: 'an area (polygon)', line: 'a line', point: 'a point' };

// Fixed targets, by key. Steps whose rows are built from parameters (SOW draw
// rows, multi-item sections) register theirs as they render; see
// gisRowImportHtml() and gisMultiImportHtml().
var GIS_TARGETS = {
  perimeter: { kind: 'pp', id: 'perimeter', geo: 'polygon', label: 'project boundary', role: 'boundary' },
  reach_len: { kind: 'pp', id: 'reach_len', geo: 'line', label: 'stream reach', role: 'reach' },
  fp_poly:   { kind: 'pp', id: 'fp_poly', geo: 'polygon', label: 'existing floodplain', role: 'floodplain' },
  pc_fp:     { kind: 'pp', id: 'pc_fp', geo: 'polygon', label: 'designed floodplain', role: 'floodplain' },
  ch_width:  { kind: 'chw', id: 'ch_width', geo: 'line', many: 3, label: 'channel width cross-sections', role: 'channel', noClip: true,
               help: 'Each line’s width is the straight distance between its ends. They fill measurements 1 to 3, empty ones first.' },
  pc_ch_width: { kind: 'chw', id: 'pc_ch_width', geo: 'line', many: 3, label: 'channel width cross-sections', role: 'channel', noClip: true,
               help: 'Each line’s width is the straight distance between its ends. They fill measurements 1 to 3, empty ones first.' },
  // Each feature becomes a new reach (filling an empty one of its kind first).
  // Its kind comes from the dialog's "Import as" choice: read from the file, or all one kind.
  reaches:   { kind: 'reachadd', geo: 'line', many: true, label: 'reaches', role: 'reach',
               help: 'By default, lines named or tagged as secondary or side channels come in as secondary channels and the rest as primary. Use Import as to change that, or change any reach’s type on its card afterward.' },
  structures:{ kind: 'struct', family: 'channel', geo: 'point', many: true, label: 'wood structures', role: 'structCms',
               help: 'Each point goes on the nearest reach. Use Design to give the points their structure designs: from a field in the file (one design per value, matched to your designs by name or added as new ones), or all the same design. Large and small piece counts in the file are used too.' },
  fp_structs:{ kind: 'fpstruct', family: 'fp', geo: 'point', many: true, label: 'floodplain structures', role: 'structFps',
               help: 'Use Design to give the points their structure designs: from a field in the file (one design per value, matched to your designs by name or added as new ones), or all the same design. Large and small piece counts in the file are used too.' },
  gravel:    { kind: 'gravel', geo: 'point', many: true, label: 'gravel placements', role: 'gravel',
               help: 'Each point becomes a gravel placement. Enter its length and depth afterward.' }
};

var gisImport = { key: null, features: [], selected: [], map: null, shapes: {}, chooser: null, all: null, reachAs: 'auto', structDesign: null };

// ── Structure imports: which design each point gets ──
// gisImport.structDesign is 'field:<attribute>' (one design per value of that
// attribute: an existing design with that name, or a new one), 'design:<id>' (all
// the same design) or 'none'. Large/small piece counts are read from the file too.
function gisIsStructTarget(t) { return !!t && (t.kind === 'struct' || t.kind === 'fpstruct'); }
function gisUsableFeatures() { return gisImport.features.filter(function(x){ return x.a.usable; }).map(function(x){ return x.f; }); }
// Text attributes that could name a design: a few distinct values, not one per point
// (unless there are only a few points).
function gisDesignFields(feats) {
  var keys = {};
  feats.forEach(function(f){ Object.keys(f.props || {}).forEach(function(k){
    var v = f.props[k]; if (typeof v === 'string' && v.trim() && !/^-?\d+(\.\d+)?$/.test(v.trim())) (keys[k] = keys[k] || {})[v.trim().toLowerCase()] = 1;
  }); });
  return Object.keys(keys).filter(function(k){
    var n = Object.keys(keys[k]).length;
    return n <= 30 && (n < feats.length || feats.length <= 3) && !gisCountField(k);
  });
}
function gisCountField(k) { return /large|^lg|small|^sm/i.test(k) ? (/small|^sm/i.test(k) ? 'small' : 'large') : null; }
// Large/small counts from a feature's attributes (null where absent).
function gisCountsFrom(props) {
  var out = {large: null, small: null};
  Object.keys(props || {}).forEach(function(k){
    var which = gisCountField(k), v = props[k];
    if (!which || out[which] != null) return;
    var n = typeof v === 'number' ? v : (typeof v === 'string' && /^\s*\d+(\.\d+)?\s*$/.test(v) ? +v : NaN);
    if (isFinite(n) && n >= 0) out[which] = Math.round(n);
  });
  return out;
}
function gisStructDesignOptions(t) {
  var we = getActiveWE(), feats = gisUsableFeatures(), opts = [];
  gisDesignFields(feats).forEach(function(k){ opts.push({label: 'From the file’s “' + k + '” field', value: 'field:' + k}); });
  structDesigns(we, t.family).forEach(function(d){ opts.push({label: 'All ' + d.name, value: 'design:' + d.id}); });
  opts.push({label: 'No design: enter counts per structure', value: 'none'});
  return opts;
}
// Default: a field whose values match existing design names, else one named like
// a design/type field, else none.
function gisDefaultStructDesign(t) {
  var we = getActiveWE(), feats = gisUsableFeatures(), fields = gisDesignFields(feats);
  var matching = fields.filter(function(k){ return feats.some(function(f){ var v = f.props && f.props[k]; return typeof v === 'string' && findStructDesignByName(we, t.family, v); }); });
  if (matching.length) return 'field:' + matching[0];
  var named = fields.filter(function(k){ return /design|type|struct|class|categ|template/i.test(k); });
  return named.length ? 'field:' + named[0] : 'none';
}
// A new design's type, from its name ("Channel spanning jam" → css).
function gisGuessStructType(name, family) {
  if (family === 'fp') return 'fps';
  return /span/i.test(name) ? 'css' : /mid/i.test(name) ? 'mcs' : 'cms';
}
// The design for one feature: {d} an existing one, {name} one to create, or null.
function gisStructDesignPlan(f, t) {
  var v = gisImport.structDesign || 'none', we = getActiveWE();
  if (v.indexOf('design:') === 0) { var dd = getStructDesign(we, v.slice(7)); return dd ? {d: dd} : null; }
  if (v.indexOf('field:') === 0) {
    var val = f.props && f.props[v.slice(6)];
    if (typeof val !== 'string' || !val.trim()) return null;
    var d = findStructDesignByName(we, t.family, val);
    return d ? {d: d} : {name: val.trim()};
  }
  return null;
}
function gisStructDesignNote(f, t) {
  var plan = gisStructDesignPlan(f, t);
  if (!plan) return 'no design';
  return plan.d ? plan.d.name : 'new design “' + plan.name + '”';
}
// The nearest drawn reach to a point (in-channel structures go on it).
function gisNearestReach(we, latlng) {
  var best = null;
  (we.primaryChannels || []).forEach(function(pc){
    var sl = pc.sowLayers && pc.sowLayers['pc-reach']; if (!sl || !sl.layer) return;
    var pts = sl.layer.getLatLngs(); if (pts.length && Array.isArray(pts[0])) pts = pts[0];
    for (var i = 0; i < pts.length - 1; i++) {
      var q = nearestOnSegment(latlng, pts[i], pts[i+1]), dm = map.distance(latlng, q);
      if (!best || dm < best.d) best = {d: dm, pc: pc};
    }
  });
  return best ? best.pc : null;
}
function gisAddStructure(t, latlng, f, ctx) {
  var we = getActiveWE(); if (!we) return false;
  ctx.newDesigns = ctx.newDesigns || {};
  var counts = gisCountsFrom(f.props), plan = gisStructDesignPlan(f, t), d = plan && plan.d;
  if (plan && !d) {
    var key = plan.name.toLowerCase();
    d = ctx.newDesigns[key];
    if (!d) {
      d = createStructDesign(we, t.family, {name: plan.name, structType: gisGuessStructType(plan.name, t.family), large: counts.large || 0, small: counts.small || 0});
      ctx.newDesigns[key] = d;
    }
  }
  if (t.family === 'channel') {
    var pc = gisNearestReach(we, latlng);
    if (pc) we.activePCId = pc.id;
  }
  var s = addStructAt(we, t.family, d || null, latlng);
  if (!s) return false;
  if (!d && gisRealName(f.name)) s.desc = f.name;
  // Counts in the file win over the design's for this point.
  ['large', 'small'].forEach(function(k){ if (counts[k] != null && counts[k] !== s[k]) { setStructCount(s.id, k, counts[k]); } });
  if (!d && s.marker) refreshStructMarker(we, findStructEntry(we, s.id));
  return true;
}

// Reach imports: primary or secondary for one feature. 'auto' reads the file —
// any attribute that says secondary / side channel makes it secondary.
function gisReachKindOf(f, as) {
  if (as === 'primary' || as === 'secondary') return as;
  var props = (f && f.props) || {}, text = [f && f.name];
  Object.keys(props).forEach(function(k){ var v = props[k]; if (typeof v === 'string' || typeof v === 'number') text.push(v); });
  return /\bsecondary\b|\bside[ _-]?channel|\bside\b/i.test(text.join(' | ')) ? 'secondary' : 'primary';
}
// The last file read, so a later step can import from the same file without
// choosing it again (people often have all their layers in one file).
var gisLastFile = null; // {name, features}

function gisEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}

// "Berm/levee removal" → "berm/levee removal", but leave "RM&E…" alone.
function gisLcFirst(s) { return /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }

function gisTarget(key) { return GIS_TARGETS[key] || null; }

// The button. 'step': full-width, under the step's Draw button. 'add': beside a
// "+ Add …" button. 'row': the small one beside a row's draw/redo.
function gisImportButtonHtml(key, variant) {
  if (!gisTarget(key)) return '';
  var click = 'onclick="event.stopPropagation();openGisImport(\'' + key.replace(/'/g, '') + '\')"';
  if (variant === 'row') {
    return '<button title="Import from a GIS file" style="background:#f3f7fc;color:#3d3d3d;border:1px solid #dcdcdc;padding:3px 8px;border-radius:3px;font-size:10px;cursor:pointer;margin-left:4px" ' + click + '>import</button>';
  }
  if (variant === 'add') return '<button class="pm-draw-btn secondary" ' + click + '>&#8682; Import from file</button>';
  return '<button class="wz-action-btn secondary" ' + click + '>&#8682; Import from file</button>';
}

// Rows labelled by what they measure, not what's drawn: name the shape instead.
var GIS_ROW_LABELS = {
  'rr-fence': 'fence line',
  'rr-bank': 'bank with riparian improvement',
  'rr-invasive': 'area of invasive species removed or treated'
};

// A wzFPDrawRow row (one SOW shape, e.g. "Miles of fence installed").
function gisRowImportHtml(id, geo, label) {
  GIS_TARGETS['sow:' + id] = { kind: 'sow', id: id, geo: geo, label: GIS_ROW_LABELS[id] || gisLcFirst(label), drawLabel: label };
  return gisImportButtonHtml('sow:' + id, 'row');
}

// One designed reach's line, from its card on the Draw reaches step.
// Styled like the card's other action buttons (attrs carries their shared inline style).
function gisReachImportHtml(pc, attrs) {
  GIS_TARGETS['reach:' + pc.id] = { kind: 'reachinto', pcId: pc.id, geo: 'line', label: gisLcFirst(pc.name), role: 'reach' };
  return '<button class="pm-draw-btn secondary" ' + (attrs || '') + ' title="Import from a GIS file" onclick="event.stopPropagation();openGisImport(\'reach:' + pc.id + '\')">&#8682; Import from file</button>';
}

// A wzFPMultiSection list (one SOW shape per item, e.g. wetland areas).
function gisMultiImportHtml(key, geo, label) {
  GIS_TARGETS['multi:' + key] = {
    kind: 'multi', key: key, geo: geo, many: true, label: gisLcFirst(label) + 's', drawLabel: label,
    role: key === 'pp_wetland' ? 'wetlandExisting' : key === 'fp_wetland_enhance' ? 'wetlandEnhance' : null,
    help: key === 'fp_wetland_enhance' ? 'Each area keeps only the part that overlaps an existing wetland, the same as a drawn one.' : ''
  };
  return gisImportButtonHtml('multi:' + key, 'add');
}

// ── Parsing: GeoJSON / KML → [{name, props, geo, pts:[L.LatLng], note, issue}] ──

function gisLatLngs(coords) {
  // [[lng, lat(, alt)], ...] → [L.LatLng]; null when not geographic degrees.
  var out = [];
  for (var i = 0; i < coords.length; i++) {
    var c = coords[i];
    if (!c || c.length < 2 || !isFinite(c[0]) || !isFinite(c[1])) return null;
    if (Math.abs(c[0]) > 180 || Math.abs(c[1]) > 90) return null;
    out.push(L.latLng(+c[1], +c[0]));
  }
  return out;
}

function gisDropClosing(pts) {
  if (pts.length > 1 && pts[0].equals(pts[pts.length - 1])) return pts.slice(0, -1);
  return pts;
}

var GIS_NOT_DEGREES = 'Coordinates aren’t latitude/longitude';

// One part of one source feature → a normalized feature.
function gisPart(name, props, type, coords) {
  var f = { name: name, props: props || {}, geo: null, pts: [], note: '', issue: '' };
  if (type === 'Polygon') {
    f.geo = 'polygon';
    var ring = coords && coords[0] ? gisLatLngs(coords[0]) : null;
    if (!ring) { f.issue = GIS_NOT_DEGREES; return f; }
    f.pts = gisDropClosing(ring);
    if (coords.length > 1) f.note = 'holes ignored';
  } else if (type === 'LineString') {
    f.geo = 'line';
    var line = coords ? gisLatLngs(coords) : null;
    if (!line) { f.issue = GIS_NOT_DEGREES; return f; }
    f.pts = line;
  } else if (type === 'Point') {
    f.geo = 'point';
    var p = coords ? gisLatLngs([coords]) : null;
    if (!p) { f.issue = GIS_NOT_DEGREES; return f; }
    f.pts = p;
  } else {
    f.issue = 'Unsupported geometry (' + type + ')';
  }
  return f;
}

function gisFeatureName(props, fallback) {
  var keys = ['name', 'Name', 'NAME', 'title', 'Title', 'label', 'Label', 'id', 'ID', 'OBJECTID', 'FID'];
  for (var i = 0; i < keys.length; i++) {
    var v = props && props[keys[i]];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return fallback;
}

// Split a multi-part geometry into one feature per part, numbered.
function gisPushGeometry(out, name, props, geom) {
  if (!geom) { out.push({ name: name, props: props, geo: null, pts: [], note: '', issue: 'No geometry' }); return; }
  var parts = [];
  if (geom.type === 'MultiPolygon') geom.coordinates.forEach(function(c){ parts.push(['Polygon', c]); });
  else if (geom.type === 'MultiLineString') geom.coordinates.forEach(function(c){ parts.push(['LineString', c]); });
  else if (geom.type === 'MultiPoint') geom.coordinates.forEach(function(c){ parts.push(['Point', c]); });
  else if (geom.type === 'GeometryCollection') {
    (geom.geometries || []).forEach(function(g){ gisPushGeometry(out, name, props, g); });
    return;
  } else parts.push([geom.type, geom.coordinates]);
  parts.forEach(function(p, i) {
    out.push(gisPart(parts.length > 1 ? name + ' (part ' + (i + 1) + ' of ' + parts.length + ')' : name, props, p[0], p[1]));
  });
}

function gisParseGeoJSON(obj) {
  // RFC 7946 GeoJSON is always WGS 84 lon/lat. Older files can declare another
  // CRS; those coordinates won't be degrees, which gisLatLngs() also catches.
  var crsName = obj && obj.crs && obj.crs.properties && obj.crs.properties.name;
  if (crsName && !/CRS84|4326/i.test(crsName)) {
    throw new Error('This file uses another coordinate system (' + crsName + '). Export it as GeoJSON in WGS 84 (EPSG:4326).');
  }
  var feats;
  if (obj && obj.type === 'FeatureCollection') feats = obj.features || [];
  else if (obj && obj.type === 'Feature') feats = [obj];
  else if (obj && (obj.coordinates || obj.type === 'GeometryCollection')) feats = [{ type: 'Feature', properties: {}, geometry: obj }];
  else throw new Error('This isn’t a GeoJSON file.');
  var out = [];
  feats.forEach(function(ft, i) {
    var props = ft.properties || {};
    gisPushGeometry(out, gisFeatureName(props, ft.id != null ? String(ft.id) : 'Feature ' + (i + 1)), props, ft.geometry);
  });
  return out;
}

function gisKmlCoords(el) {
  var c = el.getElementsByTagName('coordinates')[0];
  if (!c) return [];
  return c.textContent.trim().split(/\s+/).filter(Boolean).map(function(t){ return t.split(',').map(Number); });
}

function gisParseKML(text) {
  var doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('This KML file couldn’t be read.');
  var out = [];
  var pms = doc.getElementsByTagName('Placemark');
  for (var i = 0; i < pms.length; i++) {
    var pm = pms[i], props = {};
    var nameEl = pm.getElementsByTagName('name')[0];
    // ExtendedData: <Data name="x"><value>…</value></Data> and <SimpleData name="x">…</SimpleData>
    Array.prototype.forEach.call(pm.getElementsByTagName('Data'), function(d){
      var v = d.getElementsByTagName('value')[0]; props[d.getAttribute('name')] = v ? v.textContent : '';
    });
    Array.prototype.forEach.call(pm.getElementsByTagName('SimpleData'), function(d){ props[d.getAttribute('name')] = d.textContent; });
    var name = nameEl && nameEl.textContent.trim() ? nameEl.textContent.trim() : gisFeatureName(props, 'Placemark ' + (i + 1));
    var parts = [];
    Array.prototype.forEach.call(pm.getElementsByTagName('Polygon'), function(p){
      var outer = p.getElementsByTagName('outerBoundaryIs')[0];
      var rings = [outer ? gisKmlCoords(outer) : []];
      Array.prototype.forEach.call(p.getElementsByTagName('innerBoundaryIs'), function(ib){ rings.push(gisKmlCoords(ib)); });
      parts.push(['Polygon', rings]);
    });
    Array.prototype.forEach.call(pm.getElementsByTagName('LineString'), function(l){ parts.push(['LineString', gisKmlCoords(l)]); });
    Array.prototype.forEach.call(pm.getElementsByTagName('Point'), function(p){ parts.push(['Point', gisKmlCoords(p)[0]]); });
    if (!parts.length) { out.push({ name: name, props: props, geo: null, pts: [], note: '', issue: 'No geometry' }); continue; }
    parts.forEach(function(p, k) {
      out.push(gisPart(parts.length > 1 ? name + ' (part ' + (k + 1) + ' of ' + parts.length + ')' : name, props, p[0], p[1]));
    });
  }
  return out;
}

function gisParseGPX(text) {
  var doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('This GPX file couldn’t be read.');
  function nameOf(el, fallback) {
    var n = el.getElementsByTagName('name')[0];
    return n && n.textContent.trim() ? n.textContent.trim() : fallback;
  }
  function pts(nodes) {
    return Array.prototype.map.call(nodes, function(p){ return [+p.getAttribute('lon'), +p.getAttribute('lat')]; });
  }
  var out = [];
  Array.prototype.forEach.call(doc.getElementsByTagName('trk'), function(trk, i) {
    var name = nameOf(trk, 'Track ' + (i + 1));
    var segs = trk.getElementsByTagName('trkseg');
    Array.prototype.forEach.call(segs, function(seg, k) {
      out.push(gisPart(segs.length > 1 ? name + ' (segment ' + (k + 1) + ' of ' + segs.length + ')' : name, {}, 'LineString', pts(seg.getElementsByTagName('trkpt'))));
    });
  });
  Array.prototype.forEach.call(doc.getElementsByTagName('rte'), function(rte, i) {
    out.push(gisPart(nameOf(rte, 'Route ' + (i + 1)), {}, 'LineString', pts(rte.getElementsByTagName('rtept'))));
  });
  Array.prototype.forEach.call(doc.getElementsByTagName('wpt'), function(w, i) {
    out.push(gisPart(nameOf(w, 'Waypoint ' + (i + 1)), {}, 'Point', [+w.getAttribute('lon'), +w.getAttribute('lat')]));
  });
  return out;
}

function gisLibs() {
  if (typeof window.msowLoadGisLibs !== 'function') return Promise.reject(new Error('The file reader didn’t load. Reload the page and try again.'));
  return window.msowLoadGisLibs();
}

function gisParseKMZ(buf) {
  return gisLibs().then(function(lib) {
    var files;
    try { files = lib.unzipSync(new Uint8Array(buf)); } catch (e) { throw new Error('This KMZ file couldn’t be opened.'); }
    var names = Object.keys(files).filter(function(n){ return /\.kml$/i.test(n) && n.indexOf('__MACOSX') < 0; });
    if (!names.length) throw new Error('There’s no KML inside this KMZ file.');
    // Google Earth names the main one doc.kml; otherwise take the first.
    var isDoc = function(n){ return /(^|\/)doc\.kml$/i.test(n) ? 1 : 0; };
    names.sort(function(a, b){ return isDoc(b) - isDoc(a); });
    return gisParseKML(lib.strFromU8(files[names[0]]));
  });
}

function gisParseShapefileZip(buf) {
  return gisLibs().then(function(lib) {
    var names;
    try { names = Object.keys(lib.unzipSync(new Uint8Array(buf))).filter(function(n){ return n.indexOf('__MACOSX') < 0; }); }
    catch (e) { throw new Error('This zip file couldn’t be opened.'); }
    var shps = names.filter(function(n){ return /\.shp$/i.test(n); });
    if (!shps.length) throw new Error('There’s no shapefile (.shp) in this zip. Zip the layer’s .shp, .dbf and .prj files together.');
    var noPrj = shps.some(function(n){
      var base = n.slice(0, -4).toLowerCase();
      return !names.some(function(m){ return m.toLowerCase() === base + '.prj'; });
    });
    return lib.shp(buf).then(function(result) {
      var layers = Array.isArray(result) ? result : [result];
      var out = [];
      layers.forEach(function(fc) {
        var feats = gisParseGeoJSON(fc);
        // Several layers in one zip: say which layer each feature came from.
        if (layers.length > 1 && fc.fileName) feats.forEach(function(f){ f.name = fc.fileName.split('/').pop() + ': ' + f.name; });
        out = out.concat(feats);
      });
      // Without a .prj the coordinates can't be converted; if they aren't already
      // degrees, every feature fails, so explain the real cause.
      if (noPrj && out.length && out.every(function(f){ return f.issue === GIS_NOT_DEGREES; })) {
        throw new Error('This shapefile has no .prj file, so its coordinate system is unknown. Zip the .prj in with the .shp and .dbf and try again.');
      }
      return out;
    }, function() { throw new Error('This shapefile couldn’t be read.'); });
  });
}

// Every format's reader, by extension. Returns a promise of features.
function gisParseFile(name, data) {
  var lower = name.toLowerCase();
  return Promise.resolve().then(function() {
    if (/\.kmz$/.test(lower)) return gisParseKMZ(data);
    if (/\.zip$/.test(lower)) return gisParseShapefileZip(data);
    if (/\.(shp|dbf|shx|prj)$/.test(lower)) throw new Error('A shapefile is several files — zip the layer’s .shp, .dbf and .prj together and choose the .zip.');
    if (/\.gpx$/.test(lower)) return gisParseGPX(data);
    if (/\.kml$/.test(lower)) return gisParseKML(data);
    if (/^\s*</.test(data)) return /<gpx[\s>]/.test(data) ? gisParseGPX(data) : gisParseKML(data);
    var obj;
    try { obj = JSON.parse(data); } catch (e) { throw new Error('This file couldn’t be read. Use GeoJSON, KML, KMZ, GPX or a zipped shapefile.'); }
    return gisParseGeoJSON(obj);
  });
}

function gisIsBinary(name) { return /\.(zip|kmz)$/i.test(name); }

// ── Fit to the step: can this feature be used, and what's worth knowing ──

function gisPerimPts(we) {
  var ll = we.ppData['perimeter'].layer.getLatLngs();
  return (ll.length && Array.isArray(ll[0])) ? ll[0] : ll;
}

function gisHasPerim(we) { return !!(we && we.ppData['perimeter'] && we.ppData['perimeter'].layer); }

// A line whose ends meet (within 30 m), e.g. a boundary walked with a GPS,
// can stand in for a polygon. Its last point, within 30 m of the first, is
// that same corner, so it's dropped.
function gisClosedLine(f) {
  return f.geo === 'line' && f.pts.length >= 4 && f.pts[0].distanceTo(f.pts[f.pts.length - 1]) <= 30;
}

// Names the parsers make up when a feature has none ("Feature 3", "Waypoint 2").
function gisRealName(name) { return !/^(Feature|Placemark|Waypoint|Track|Route) \d+( \(.*\))?$/.test(name); }

function gisAssess(f, t, we) {
  var a = { usable: false, reason: f.issue || '', summary: '', warn: '' };
  if (f.issue) return a;
  if (t.geo === 'polygon' && gisClosedLine(f)) {
    f = { name: f.name, props: f.props, geo: 'polygon', pts: f.pts.slice(0, -1), note: 'closed line used as an area', issue: '' };
    a.asPolygon = f;
  }
  if (f.geo !== t.geo) {
    a.reason = GIS_GEO_NAME[f.geo] + ' — this step needs ' + GIS_GEO_NOUN[t.geo];
    return a;
  }
  if (t.geo === 'polygon' && f.pts.length < 3) { a.reason = 'Fewer than 3 points'; return a; }
  if (t.geo === 'line' && f.pts.length < 2) { a.reason = 'Fewer than 2 points'; return a; }
  if (t.kind === 'chw') a.summary = Math.round(f.pts[0].distanceTo(f.pts[f.pts.length - 1]) * 3.28084).toLocaleString() + ' ft across';
  else if (t.geo === 'polygon') a.summary = (geoAreaM2(f.pts) * 0.000247105).toLocaleString(undefined, { maximumFractionDigits: 2 }) + ' ac';
  else if (t.geo === 'line') a.summary = Math.round(geoLen(f.pts) * 3.28084).toLocaleString() + ' ft';
  if (t.geo === 'point') {
    // Points are placed the way a click is, which refuses one outside the boundary.
    if (!isPtInsidePerimeter(we, f.pts[0])) { a.reason = 'Outside the project boundary'; return a; }
  } else if (t.id !== 'perimeter' && !t.noClip && gisHasPerim(we)) {
    // Everything but the boundary itself is clipped to the boundary on save, the
    // same as a drawn shape — so say so now, and rule out ones that would vanish.
    var clipped = clipPtsToPerimeter(we, f.pts.slice(), t.geo);
    if (!clipped) { a.reason = 'Outside the project boundary'; return a; }
    var perim = gisPerimPts(we);
    if (!f.pts.every(function(p){ return ptOnOrInsidePoly(p, perim); })) a.warn = 'partly outside the boundary — it will be clipped';
  }
  a.usable = true;
  return a;
}

// ── Dialog ──

function openGisImport(key) {
  var t = gisTarget(key); if (!t) return;
  if (typeof cancelAllDrawModes === 'function') cancelAllDrawModes();
  gisImport.key = key;
  gisImport.reachAs = 'auto';
  gisImport.structDesign = null;
  gisImport.selected = [];
  gisImport.features = [];
  var dlg = document.getElementById('gis-import-modal');
  dlg.setAttribute('heading', 'Import ' + t.label);
  gisRenderBody();
  dlg.show();
  if (gisLastFile) gisUseFeatures(gisLastFile.name, gisLastFile.features);
}

function closeGisImport() {
  gisDestroyPreview();
  document.getElementById('gis-import-modal').close();
}

function gisRenderBody() {
  var t = gisTarget(gisImport.key);
  var body = document.getElementById('gis-import-body');
  var desc = t.many
    ? 'Choose a GIS file, then pick the ' + t.label + ' in it' + (t.many === true ? ', as many as you need' : ' (up to ' + t.many + ')') + '. Each one goes in as if you’d drawn it, so you can still edit or delete it.'
    : 'Choose a GIS file, then pick the ' + t.label + ' in it. It goes in as if you’d drawn it, so you can still edit or redraw it.';
  if (t.help) desc += ' ' + t.help;
  body.innerHTML =
    '<div class="wz-step-desc">' + desc + '</div>' +
    '<div id="gis-import-upload-slot"></div>' +
    '<div id="gis-import-status" role="status" aria-live="polite"></div>' +
    '<div class="msow-gis-import-cols" id="gis-import-cols" hidden>' +
      '<div class="msow-gis-import-list" id="gis-import-list"></div>' +
      '<div class="msow-gis-preview" id="gis-import-preview" role="img" aria-label="Map preview of the features in the file"></div>' +
    '</div>';
  var up = document.createElement('esa-file-upload');
  up.setAttribute('label', 'GeoJSON, KML, KMZ, GPX or zipped shapefile');
  up.setAttribute('accept', '.geojson,.json,.kml,.kmz,.gpx,.zip,.shp,application/geo+json,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz,application/gpx+xml,application/zip');
  up.setAttribute('max-size-mb', '50');
  up.addEventListener('change', function(e) {
    var files = (e.detail && e.detail.files) || [];
    if (files.length) gisReadFile(files[files.length - 1]);
  });
  document.getElementById('gis-import-upload-slot').appendChild(up);
  gisSetImportEnabled(false);
}

function gisStatus(html, kind) {
  var el = document.getElementById('gis-import-status');
  if (el) el.innerHTML = html ? '<div class="wz-status ' + (kind || 'pending') + '">' + html + '</div>' : '';
}

function gisReadFile(file) {
  gisStatus('Reading ' + gisEsc(file.name) + '…');
  var r = new FileReader();
  var token = gisImport.readToken = (gisImport.readToken || 0) + 1; // a newer pick wins
  r.onload = function() {
    gisParseFile(file.name, gisIsBinary(file.name) ? r.result : String(r.result)).then(function(feats) {
      if (token !== gisImport.readToken) return;
      gisLastFile = { name: file.name, features: feats };
      gisUseFeatures(file.name, feats);
    }, function(err) {
      if (token !== gisImport.readToken) return;
      gisImport.features = []; gisShowList([]);
      gisStatus('&#9888; ' + gisEsc(err && err.message || 'That file couldn’t be read.'), 'warning');
    });
  };
  r.onerror = function() { gisStatus('&#9888; That file couldn’t be read.', 'warning'); };
  if (gisIsBinary(file.name)) r.readAsArrayBuffer(file); else r.readAsText(file);
}

function gisUseFeatures(fileName, feats) {
  var t = gisTarget(gisImport.key);
  var we = getActiveWE();
  gisImport.selected = [];
  gisImport.fileName = fileName;
  gisImport.features = feats.map(function(f, i) { return { i: i, f: f, a: gisAssess(f, t, we) }; });
  var usable = gisImport.features.filter(function(x){ return x.a.usable; });
  gisImport.usableCount = usable.length;
  gisShowList(gisImport.features);
  // Only one usable feature: pick it, so it's one click to import.
  if (usable.length === 1) gisSetSelected([usable[0].i]);
  else gisFileStatus();
}

// The status line: what the file holds and, for multi-pick steps, how many are ticked.
function gisFileStatus() {
  var t = gisTarget(gisImport.key), fileName = gisImport.fileName;
  var feats = gisImport.features.map(function(x){ return x.f; });
  var n = feats.length, plural = n === 1 ? '' : 's', usable = gisImport.usableCount || 0;
  if (!n) return gisStatus('&#9888; No features found in ' + gisEsc(fileName) + '.', 'warning');
  if (feats.every(function(f){ return f.issue === GIS_NOT_DEGREES; }))
    return gisStatus('&#9888; ' + gisEsc(fileName) + ' isn’t in latitude/longitude (it’s probably in a projected system such as State Plane or UTM). Export it in WGS 84 (EPSG:4326) and try again.', 'warning');
  if (!usable) return gisStatus('&#9888; ' + gisEsc(fileName) + ' has ' + n + ' feature' + plural + ', but none can be used for the ' + t.label + '.', 'warning');
  var msg = 'From <b>' + gisEsc(fileName) + '</b>: ' + usable + ' of ' + n + ' feature' + plural + ' can be used.';
  if (t.many) {
    var k = gisImport.selected.length;
    if (typeof t.many === 'number' && k > t.many) return gisStatus('&#9888; ' + k + ' selected. This step takes up to ' + t.many + '.', 'warning');
    msg += ' ' + (k ? k + ' selected.' : 'Select the ones to import.');
  }
  gisStatus(msg + ' To use a different file, choose it above.', 'done');
}

function gisOptionLabel(x) {
  var f = x.a.asPolygon || x.f, bits = [f.name];
  if (x.a.usable) {
    var t = gisTarget(gisImport.key);
    if (t && t.kind === 'reachadd') bits.push(gisReachKindOf(x.f, gisImport.reachAs));
    if (gisIsStructTarget(t)) bits.push(gisStructDesignNote(x.f, t));
    if (x.a.summary) bits.push(x.a.summary);
    if (f.note) bits.push(f.note);
    if (x.a.warn) bits.push(x.a.warn);
  } else {
    bits.push(x.a.reason);
  }
  return bits.join(' · ');
}

function gisShowList(items) {
  var cols = document.getElementById('gis-import-cols');
  var list = document.getElementById('gis-import-list');
  if (!cols || !list) return;
  gisDestroyPreview();
  list.innerHTML = '';
  gisImport.chooser = null;
  gisImport.all = null;
  cols.hidden = !items.length;
  gisSetImportEnabled(false);
  if (!items.length) return;
  var t = gisTarget(gisImport.key);
  // Usable first, then the rest (greyed out, with the reason) so people can see
  // why something in their file isn't on offer.
  var ordered = items.filter(function(x){ return x.a.usable; }).concat(items.filter(function(x){ return !x.a.usable; }));
  var opts = ordered.map(function(x){ return { label: gisOptionLabel(x), value: String(x.i), disabled: !x.a.usable }; });
  var chooser;
  if (t.kind === 'reachadd') {
    var as = document.createElement('esa-select');
    as.setAttribute('label', 'Import as');
    as.setAttribute('size', 'sm');
    as.style.display = 'block';
    as.style.marginBottom = '10px';
    as.options = [
      { label: 'Primary or secondary, from the file', value: 'auto' },
      { label: 'All primary channels', value: 'primary' },
      { label: 'All secondary channels', value: 'secondary' }
    ];
    as.value = gisImport.reachAs;
    as.addEventListener('change', function(){
      gisImport.reachAs = as.value || 'auto';
      if (gisImport.chooser) {
        var keep = gisImport.selected.slice();
        gisImport.chooser.options = ordered.map(function(x){ return { label: gisOptionLabel(x), value: String(x.i), disabled: !x.a.usable }; });
        gisImport.chooser.value = keep.map(String);
      }
    });
    list.appendChild(as);
  }
  if (gisIsStructTarget(t)) {
    var dOpts = gisStructDesignOptions(t);
    if (!gisImport.structDesign || !dOpts.some(function(o){ return o.value === gisImport.structDesign; })) gisImport.structDesign = gisDefaultStructDesign(t);
    var ds = document.createElement('esa-select');
    ds.setAttribute('label', 'Design');
    ds.setAttribute('size', 'sm');
    ds.style.display = 'block';
    ds.style.marginBottom = '10px';
    ds.options = dOpts;
    ds.value = gisImport.structDesign;
    ds.addEventListener('change', function(){
      gisImport.structDesign = ds.value || 'none';
      if (gisImport.chooser) {
        var keep = gisImport.selected.slice();
        gisImport.chooser.options = ordered.map(function(x){ return { label: gisOptionLabel(x), value: String(x.i), disabled: !x.a.usable }; });
        gisImport.chooser.value = keep.map(String);
      }
    });
    list.appendChild(ds);
    // The option labels name each point's design, so build them after the choice is set.
    opts = ordered.map(function(x){ return { label: gisOptionLabel(x), value: String(x.i), disabled: !x.a.usable }; });
  }
  if (t.many) {
    if (gisImport.usableCount > 1 && t.many === true) {
      var all = document.createElement('esa-checkbox');
      all.setAttribute('size', 'sm');
      all.setAttribute('label', 'Select all that can be used');
      all.style.display = 'block';
      all.style.marginBottom = '8px';
      all.addEventListener('change', function(e){
        var on = e.detail && e.detail.checked != null ? e.detail.checked : all.checked;
        gisSetSelected(on ? gisImport.features.filter(function(x){ return x.a.usable; }).map(function(x){ return x.i; }) : []);
      });
      list.appendChild(all);
      gisImport.all = all;
    }
    chooser = document.createElement('esa-checkbox-group');
    chooser.setAttribute('label', 'Choose the ' + t.label);
    chooser.setAttribute('size', 'sm');
    chooser.options = opts;
    chooser.value = [];
    chooser.addEventListener('change', function(e){
      var v = e.detail && e.detail.value != null ? e.detail.value : chooser.value;
      gisSetSelected((v || []).map(Number), true);
    });
  } else {
    chooser = document.createElement('esa-radio-group');
    chooser.setAttribute('label', 'Choose the ' + t.label);
    chooser.setAttribute('size', 'sm');
    chooser.options = opts;
    chooser.addEventListener('change', function(e){
      var v = e.detail && e.detail.value != null ? e.detail.value : chooser.value;
      if (v != null) gisSetSelected([+v], true);
    });
  }
  list.appendChild(chooser);
  gisImport.chooser = chooser;
  // Leaflet needs the container laid out before it can measure it.
  setTimeout(gisBuildPreview, 0);
}

function gisSetImportEnabled(on) {
  var host = document.getElementById('gis-import-confirm');
  var btn = host && (host.tagName === 'BUTTON' ? host : host.querySelector('button'));
  if (btn) btn.disabled = !on;
}

// Set the selection (feature indices) and bring the list, preview and button in line.
function gisSetSelected(sel, fromChooser) {
  var t = gisTarget(gisImport.key);
  gisImport.selected = sel.slice();
  var c = gisImport.chooser;
  if (!fromChooser && c) c.value = t.many ? sel.map(String) : (sel.length ? String(sel[0]) : '');
  if (gisImport.all) {
    var total = gisImport.usableCount;
    gisImport.all.checked = sel.length > 0 && sel.length === total;
    gisImport.all.indeterminate = sel.length > 0 && sel.length < total;
  }
  gisStylePreview();
  gisFileStatus();
  var tooMany = typeof t.many === 'number' && sel.length > t.many;
  gisSetImportEnabled(sel.length > 0 && !tooMany);
}

// A click on the preview: pick it (one-feature steps) or tick/untick it.
function gisClickFeature(i) {
  var t = gisTarget(gisImport.key);
  if (!t.many) return gisSetSelected([i]);
  var sel = gisImport.selected.slice(), at = sel.indexOf(i);
  if (at >= 0) sel.splice(at, 1); else sel.push(i);
  gisSetSelected(sel);
}

// ── Preview map: every feature in the file, the step's own kind in colour ──

function gisColor(t) {
  if (t.role) return mapColor(t.role);
  return (typeof SOW_COLOR !== 'undefined' && SOW_COLOR[t.geo]) || '#1a3a5c';
}

function gisBuildPreview() {
  var el = document.getElementById('gis-import-preview');
  if (!el || gisImport.map) return;
  var t = gisTarget(gisImport.key);
  var pm = L.map(el, { zoomControl: true, attributionControl: false, scrollWheelZoom: false });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(pm);
  gisImport.map = pm;
  gisImport.shapes = {};
  var we = getActiveWE(), bounds = null;
  function extend(b) { bounds = bounds ? bounds.extend(b) : L.latLngBounds(b.getSouthWest(), b.getNorthEast()); }
  if (gisHasPerim(we) && t.id !== 'perimeter') {
    var perim = L.polygon(gisPerimPts(we), { color: mapColor('boundary'), weight: 2, dashArray: '8 5', fill: false, interactive: false }).addTo(pm);
    extend(perim.getBounds());
  }
  gisImport.features.forEach(function(x) {
    if (!x.f.pts.length) return;
    var shape;
    if (x.f.geo === 'polygon') shape = L.polygon(x.f.pts);
    else if (x.f.geo === 'line') shape = L.polyline(x.f.pts);
    else shape = L.circleMarker(x.f.pts[0], { radius: 5 });
    shape.addTo(pm);
    if (x.a.usable) shape.on('click', function(){ gisClickFeature(x.i); });
    shape.bindTooltip(gisEsc(x.f.name), { sticky: true });
    gisImport.shapes[x.i] = shape;
    extend(shape.getBounds ? shape.getBounds() : L.latLngBounds([shape.getLatLng(), shape.getLatLng()]));
  });
  // Give the map its view before styling: until it has one, Leaflet hasn't drawn
  // the shapes, and bringToFront() on an undrawn shape throws.
  function fit() { pm.invalidateSize(); if (bounds && bounds.isValid()) pm.fitBounds(bounds, { padding: [16, 16], maxZoom: 17 }); else pm.setView([45.5, -119.5], 6); }
  fit();
  gisStylePreview();
  // The dialog's open transition (and later layout shifts) resize the container
  // after this runs; re-fit whenever its size changes, not after a guessed delay.
  if (window.ResizeObserver) {
    gisImport.resizeObs = new ResizeObserver(function(){ if (gisImport.map === pm) fit(); });
    gisImport.resizeObs.observe(el);
  } else setTimeout(fit, 300);
}

function gisStylePreview() {
  var t = gisTarget(gisImport.key); if (!t) return;
  var col = gisColor(t);
  gisImport.features.forEach(function(x) {
    var s = gisImport.shapes[x.i]; if (!s || !s.setStyle) return;
    var sel = gisImport.selected.indexOf(x.i) >= 0;
    if (!x.a.usable) s.setStyle({ color: '#9a9a9a', weight: 1.5, dashArray: '4 4', fillColor: '#9a9a9a', fillOpacity: 0.05, opacity: 0.8 });
    else s.setStyle({ color: col, weight: sel ? 5 : 2, dashArray: null, fillColor: col, fillOpacity: sel ? 0.35 : 0.12, opacity: sel ? 1 : 0.7 });
    if (sel && s._path && s.bringToFront) s.bringToFront();
  });
}

function gisDestroyPreview() {
  if (gisImport.resizeObs) { gisImport.resizeObs.disconnect(); gisImport.resizeObs = null; }
  if (gisImport.map) { gisImport.map.remove(); gisImport.map = null; }
  gisImport.shapes = {};
}

// ── Confirm: hand each shape to the step's normal drawing path ──

// The step "Add" actions name new items with Date.now(); two added in the same
// millisecond would share an id. Wait for the clock to move on between items.
function gisNextMs() { var t0 = Date.now(); while (Date.now() === t0) { /* < 1 ms */ } }

function gisPts(pts) { return pts.map(function(p){ return L.latLng(p.lat, p.lng); }); }

// One saver per kind of target: start the draw the way the step's own button
// does, put the imported points in, and finish it. Each returns whether a shape
// was saved. Points are placed the way a map click places them.
var GIS_SAVE = {
  pp: function(t, pts) {
    startPPDraw(t.id, 0); drawPts = pts; finishPPDraw();
    var d = ppOwner(getActiveWE(), t.id).ppData[t.id];
    return !!(d && d.layer);
  },
  chw: function(t, pts, x, n, ctx) {
    var slot = ctx.slots[n];
    startPPDraw(t.id, slot);
    drawPts = [pts[0], pts[pts.length - 1]]; // a width is end to end
    finishPPDraw();
    var d = ppOwner(getActiveWE(), t.id).ppData[t.id];
    var lines = (d && d.lines) || [];
    return !!(lines[slot] && lines[slot].lengthM);
  },
  sow: function(t, pts) {
    startSOWDraw(t.id, t.geo, t.drawLabel); drawPts = pts; finishSOWDraw();
    var d = sowOwner(getActiveWE(), t.id).sowLayers[t.id];
    return !!(d && d.layer);
  },
  multi: function(t, pts) {
    wizardAddFPMultiItem(t.key, t.geo, t.drawLabel);
    var id = sowDrawing && sowDrawing.id;
    drawPts = pts; finishSOWDraw();
    var d = id && getActiveWE().sowLayers[id];
    return !!d;
  },
  reachinto: function(t, pts) {
    var we = getActiveWE();
    we.activePCId = t.pcId;
    var pc = getActivePC(we); if (!pc) return false;
    startSOWDraw('pc-reach', 'line', pc.name); drawPts = pts; finishSOWDraw();
    return channelDrawn(pc);
  },
  reachadd: function(t, pts, x) {
    var we = getActiveWE();
    var kind = gisReachKindOf(x.f, gisImport.reachAs);
    var pc = channelsOfKind(we, kind).filter(function(c){ return !channelDrawn(c); })[0] || addReachSlot(kind);
    if (!pc) return false;
    we.activePCId = pc.id;
    startSOWDraw('pc-reach', 'line', pc.name); drawPts = pts; finishSOWDraw();
    return channelDrawn(pc);
  },
  struct: function(t, pts, x, n, ctx) { return gisAddStructure(t, pts[0], x.f, ctx); },
  fpstruct: function(t, pts, x, n, ctx) { return gisAddStructure(t, pts[0], x.f, ctx); },
  gravel: function(t, pts) {
    wizardAddGravelPlacement();
    var gp = getActivePC(getActiveWE()).gravelPlacements, p = gp[gp.length - 1];
    placeGravelPoint(pts[0]);
    return !!(p && p.latlng);
  }
};

function confirmGisImport() {
  var t = gisTarget(gisImport.key); if (!t) return;
  var chosen = gisImport.features.filter(function(x){ return x.a.usable && gisImport.selected.indexOf(x.i) >= 0; });
  if (!chosen.length) { gisStatus('&#9888; Choose a feature to import.', 'warning'); return; }
  if (typeof t.many === 'number' && chosen.length > t.many) { gisFileStatus(); return; }
  var we = getActiveWE(); if (!we) return;
  if (t.kind === 'pp') {
    var owner = ppOwner(we, t.id), d = owner.ppData[t.id];
    if (d && d.layer) {
      clearPPGeom(t.id);                                          // for the reach, this asks before discarding what depends on it
      if (owner.ppData[t.id] && owner.ppData[t.id].layer) return; // they said no — leave the dialog open
    }
  }
  var ctx = {};
  if (t.kind === 'chw') {
    // Fill the empty measurements first, then replace drawn ones in order.
    var chwD = ppOwner(we, t.id).ppData[t.id];
    var lines = (chwD && chwD.lines) || [];
    var has = function(i){ return lines[i] && lines[i].lengthM; };
    ctx.slots = [0, 1, 2].filter(function(i){ return !has(i); }).concat([0, 1, 2].filter(has));
  }
  closeGisImport();
  var keepReach = we.activePCId; // structure imports move between reaches; come back after
  var saved = [], failed = [], bounds = null;
  chosen.forEach(function(x, n) {
    if (n) gisNextMs();
    var pts = gisPts((x.a.asPolygon || x.f).pts);
    if (GIS_SAVE[t.kind](t, pts, x, n, ctx)) {
      saved.push(x);
      var b = L.latLngBounds(pts);
      bounds = bounds ? bounds.extend(b) : b;
    } else failed.push(x);
  });
  if (t.kind === 'struct') we.activePCId = keepReach;
  if (bounds) {
    try { map.fitBounds(bounds.pad(0.1), { maxZoom: 17 }); } catch (e) {}
  }
  var msg;
  if (!saved.length) msg = 'Nothing was imported — the shapes didn’t fit where this step needs them.';
  else if (chosen.length === 1) msg = 'Imported “' + gisEsc(saved[0].f.name) + '”. Edit or redraw it like any drawn shape.';
  else {
    msg = 'Imported ' + saved.length + ' of ' + chosen.length + '. Edit or delete them like drawn ones.';
    if (failed.length) msg += ' Not added: ' + failed.map(function(x){ return '“' + gisEsc(x.f.name) + '”'; }).join(', ') + '.';
    if (!failed.length) msg = 'Imported ' + saved.length + ' features. Edit or delete them like drawn ones.';
  }
  setMapHint(msg);
  setTimeout(function(){ setMapHint(''); }, 7000);
  if (typeof wizardRefreshIfActive === 'function') wizardRefreshIfActive();
}
