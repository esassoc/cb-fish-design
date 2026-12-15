// ── Import from file (GIS) ────────────────────────────────────────────────
// Loaded after map-sow.js and uses its globals (map, getActiveWE, startPPDraw,
// finishPPDraw, clearPPGeom, clipPtsToPerimeter, geoLen, geoAreaM2, mapColor…).
//
// A drawing step's "Import from file" button opens #gis-import-modal: pick a
// GIS file (GeoJSON, KML/KMZ, zipped shapefile or GPX), choose one feature from it (only features of the shape the
// step needs can be picked; the rest are listed greyed out with the reason), and
// confirm. The chosen shape then goes through the exact path a hand-drawn one
// does — startPPDraw() + drawPts + finishPPDraw() — so clipping to the boundary,
// measurements, flow direction, labels and the edit/redraw tools all behave the
// same as for a drawn shape.
//
// The dialog is esa-dialog, the file picker esa-file-upload, the choice
// esa-radio-group (its options carry per-option disabled + label text).
//
// bcn-lego-checked: the one string-built button here is the step's "Import from
// file", a sibling of the step panel's existing Draw/Redraw/Re-detect buttons —
// all <button class="wz-action-btn"> built by map-sow.js's renderWizardStep().
// Using esa-button for this one would make it the odd one out in that stack;
// the panel's buttons should move to esa-button together, not piecemeal.
// Checked Beacon: it has no GIS import to port.
//
// Formats: GeoJSON, KML, KMZ, zipped shapefile (converted from its .prj
// projection) and GPX. The shapefile/zip libraries (shpjs, fflate) are loaded on
// first use via window.msowLoadGisLibs (map-sow.astro), not with the page.
// Steps so far: the three single-shape pre-project ones. Multi-shape steps and
// design steps come later.

var GIS_IMPORT_TARGETS = {
  perimeter: { geo: 'polygon', label: 'project boundary' },
  reach_len: { geo: 'line',    label: 'stream reach' },
  fp_poly:   { geo: 'polygon', label: 'existing floodplain' }
};
var GIS_GEO_NAME = { polygon: 'Polygon', line: 'Line', point: 'Point' };

var gisImport = { metricId: null, features: [], selected: null, map: null, shapes: {}, radio: null };
// The last file read, so a later step can import from the same file without
// choosing it again (people often have all their layers in one file).
var gisLastFile = null; // {name, features}

function gisEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}

// Step button. map-sow.js's step panels call this.
function gisImportButtonHtml(metricId) {
  if (!GIS_IMPORT_TARGETS[metricId]) return '';
  return '<button class="wz-action-btn secondary" onclick="openGisImport(\'' + metricId + '\')">&#8682; Import from file</button>';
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

// A line whose ends meet (within 30 m), e.g. a boundary walked with a GPS,
// can stand in for a polygon.
// The last point, within 30 m of the first, is that same corner, so it's dropped.
function gisClosedLine(f) {
  return f.geo === 'line' && f.pts.length >= 4 && f.pts[0].distanceTo(f.pts[f.pts.length - 1]) <= 30;
}

function gisAssess(f, target, we) {
  var a = { usable: false, reason: f.issue || '', summary: '', warn: '' };
  if (f.issue) return a;
  if (target.geo === 'polygon' && gisClosedLine(f)) {
    f = { name: f.name, props: f.props, geo: 'polygon', pts: f.pts.slice(0, -1), note: 'closed line used as an area', issue: '' };
    a.asPolygon = f;
  }
  if (f.geo !== target.geo) {
    a.reason = GIS_GEO_NAME[f.geo] + ' — this step needs a ' + target.geo;
    return a;
  }
  if (target.geo === 'polygon' && f.pts.length < 3) { a.reason = 'Fewer than 3 points'; return a; }
  if (target.geo === 'line' && f.pts.length < 2) { a.reason = 'Fewer than 2 points'; return a; }
  a.summary = target.geo === 'polygon'
    ? (geoAreaM2(f.pts) * 0.000247105).toLocaleString(undefined, { maximumFractionDigits: 2 }) + ' ac'
    : Math.round(geoLen(f.pts) * 3.28084).toLocaleString() + ' ft';
  // Everything but the boundary itself is clipped to the boundary on save, the
  // same as a drawn shape — so say so now, and rule out ones that would vanish.
  if (gisImport.metricId !== 'perimeter' && we && we.ppData['perimeter'] && we.ppData['perimeter'].layer) {
    var clipped = clipPtsToPerimeter(we, f.pts.slice(), target.geo);
    if (!clipped) { a.reason = 'Outside the project boundary'; return a; }
    var perim = gisPerimPts(we);
    var inside = f.pts.every(function(p){ return ptOnOrInsidePoly(p, perim); });
    if (!inside) a.warn = 'partly outside the boundary — it will be clipped';
  }
  a.usable = true;
  return a;
}

// ── Dialog ──

function openGisImport(metricId) {
  var target = GIS_IMPORT_TARGETS[metricId]; if (!target) return;
  if (typeof cancelAllDrawModes === 'function') cancelAllDrawModes();
  gisImport.metricId = metricId;
  gisImport.selected = null;
  gisImport.features = [];
  var dlg = document.getElementById('gis-import-modal');
  dlg.setAttribute('heading', 'Import ' + target.label);
  gisRenderBody();
  dlg.show();
  if (gisLastFile) gisUseFeatures(gisLastFile.name, gisLastFile.features);
}

function closeGisImport() {
  gisDestroyPreview();
  document.getElementById('gis-import-modal').close();
}

function gisRenderBody() {
  var target = GIS_IMPORT_TARGETS[gisImport.metricId];
  var body = document.getElementById('gis-import-body');
  body.innerHTML =
    '<div class="wz-step-desc">Choose a GIS file, then pick the ' + target.label + ' in it. It goes in as if you’d drawn it, so you can still edit or redraw it.</div>' +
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
      gisStatus('&#9888; ' + gisEsc(err && err.message || 'That file couldn\u2019t be read.'), 'warning');
    });
  };
  r.onerror = function() { gisStatus('&#9888; That file couldn\u2019t be read.', 'warning'); };
  if (gisIsBinary(file.name)) r.readAsArrayBuffer(file); else r.readAsText(file);
}

function gisUseFeatures(fileName, feats) {
  var target = GIS_IMPORT_TARGETS[gisImport.metricId];
  var we = getActiveWE();
  gisImport.selected = null;
  gisImport.features = feats.map(function(f, i) { return { i: i, f: f, a: gisAssess(f, target, we) }; });
  var usable = gisImport.features.filter(function(x){ return x.a.usable; });
  var n = feats.length, plural = n === 1 ? '' : 's';
  if (!n) gisStatus('&#9888; No features found in ' + gisEsc(fileName) + '.', 'warning');
  else if (feats.every(function(f){ return f.issue === GIS_NOT_DEGREES; }))
    gisStatus('&#9888; ' + gisEsc(fileName) + ' isn\u2019t in latitude/longitude (it\u2019s probably in a projected system such as State Plane or UTM). Export it in WGS 84 (EPSG:4326) and try again.', 'warning');
  else if (!usable.length) gisStatus('&#9888; ' + gisEsc(fileName) + ' has ' + n + ' feature' + plural + ', but none can be used as the ' + target.label + '.', 'warning');
  else gisStatus('From <b>' + gisEsc(fileName) + '</b>: ' + usable.length + ' of ' + n + ' feature' + plural + ' can be used. To use a different file, choose it above.', 'done');
  gisShowList(gisImport.features);
  // Only one usable feature: pick it, so it's one click to import.
  if (usable.length === 1) gisSelect(usable[0].i);
}

function gisOptionLabel(x) {
  var f = x.a.asPolygon || x.f, bits = [f.name];
  if (x.a.usable) {
    bits.push(x.a.summary);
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
  gisImport.radio = null;
  cols.hidden = !items.length;
  gisSetImportEnabled(false);
  if (!items.length) return;
  var target = GIS_IMPORT_TARGETS[gisImport.metricId];
  // Usable first, then the rest (greyed out, with the reason) so people can see
  // why something in their file isn't on offer.
  var ordered = items.filter(function(x){ return x.a.usable; }).concat(items.filter(function(x){ return !x.a.usable; }));
  var rg = document.createElement('esa-radio-group');
  rg.setAttribute('label', 'Choose the ' + target.label);
  rg.setAttribute('size', 'sm');
  rg.options = ordered.map(function(x){ return { label: gisOptionLabel(x), value: String(x.i), disabled: !x.a.usable }; });
  rg.addEventListener('change', function(e){
    var v = e.detail && e.detail.value != null ? e.detail.value : rg.value;
    if (v != null) gisSelect(+v, true);
  });
  list.appendChild(rg);
  gisImport.radio = rg;
  // Leaflet needs the container laid out before it can measure it.
  setTimeout(gisBuildPreview, 0);
}

function gisSetImportEnabled(on) {
  var host = document.getElementById('gis-import-confirm');
  var btn = host && (host.tagName === 'BUTTON' ? host : host.querySelector('button'));
  if (btn) btn.disabled = !on;
}

function gisSelect(i, fromRadio) {
  gisImport.selected = i;
  if (!fromRadio && gisImport.radio) gisImport.radio.value = String(i);
  gisStylePreview();
  gisSetImportEnabled(true);
}

// ── Preview map: every feature in the file, the step's own kind in colour ──

function gisBuildPreview() {
  var el = document.getElementById('gis-import-preview');
  if (!el || gisImport.map) return;
  var pm = L.map(el, { zoomControl: true, attributionControl: false, scrollWheelZoom: false });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(pm);
  gisImport.map = pm;
  gisImport.shapes = {};
  var we = getActiveWE(), bounds = null;
  function extend(b) { bounds = bounds ? bounds.extend(b) : L.latLngBounds(b.getSouthWest(), b.getNorthEast()); }
  if (we && we.ppData['perimeter'] && we.ppData['perimeter'].layer && gisImport.metricId !== 'perimeter') {
    var perim = L.polygon(gisPerimPts(we), { color: mapColor('boundary'), weight: 2, dashArray: '8 5', fill: false, interactive: false }).addTo(pm);
    extend(perim.getBounds());
  }
  gisImport.features.forEach(function(x) {
    if (!x.f.pts.length) return;
    var shape;
    if (x.f.geo === 'polygon') shape = L.polygon(x.f.pts);
    else if (x.f.geo === 'line') shape = L.polyline(x.f.pts);
    else shape = L.circleMarker(x.f.pts[0], { radius: 4 });
    shape.addTo(pm);
    if (x.a.usable) shape.on('click', function(){ gisSelect(x.i); });
    shape.bindTooltip(gisEsc(x.f.name), { sticky: true });
    gisImport.shapes[x.i] = shape;
    extend(shape.getBounds ? shape.getBounds() : L.latLngBounds([shape.getLatLng(), shape.getLatLng()]));
  });
  // Give the map its view before styling: until it has one, Leaflet hasn't drawn
  // the shapes, and bringToFront() on an undrawn shape throws.
  function fit() { pm.invalidateSize(); if (bounds && bounds.isValid()) pm.fitBounds(bounds, { padding: [16, 16] }); else pm.setView([45.5, -119.5], 6); }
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
  var role = { perimeter: 'boundary', reach_len: 'reach', fp_poly: 'floodplain' }[gisImport.metricId];
  var col = mapColor(role);
  gisImport.features.forEach(function(x) {
    var s = gisImport.shapes[x.i]; if (!s || !s.setStyle) return;
    var sel = x.i === gisImport.selected;
    if (!x.a.usable) s.setStyle({ color: '#9a9a9a', weight: 1.5, dashArray: '4 4', fillOpacity: 0.05, opacity: 0.8 });
    else s.setStyle({ color: col, weight: sel ? 5 : 2, dashArray: null, fillColor: col, fillOpacity: sel ? 0.35 : 0.12, opacity: sel ? 1 : 0.7 });
    if (sel && s._path && s.bringToFront) s.bringToFront();
  });
}

function gisDestroyPreview() {
  if (gisImport.resizeObs) { gisImport.resizeObs.disconnect(); gisImport.resizeObs = null; }
  if (gisImport.map) { gisImport.map.remove(); gisImport.map = null; }
  gisImport.shapes = {};
}

// ── Confirm: hand the shape to the normal drawing path ──

function confirmGisImport() {
  var x = gisImport.features.filter(function(y){ return y.i === gisImport.selected; })[0];
  if (!x || !x.a.usable) { gisStatus('&#9888; Choose a feature to import.', 'warning'); return; }
  var metricId = gisImport.metricId;
  var we = getActiveWE(); if (!we) return;
  var d = we.ppData[metricId];
  if (d && d.layer) {
    clearPPGeom(metricId);                  // for the reach, this asks before discarding what depends on it
    if (we.ppData[metricId].layer) return;  // they said no — leave the dialog open
  }
  closeGisImport();
  startPPDraw(metricId, 0);
  drawPts = (x.a.asPolygon || x.f).pts.map(function(p){ return L.latLng(p.lat, p.lng); });
  finishPPDraw();
  var nd = we.ppData[metricId];
  if (nd && nd.layer) {
    try { map.fitBounds(nd.layer.getBounds(), { padding: [40, 40] }); } catch (e) {}
    setMapHint('Imported “' + gisEsc(x.f.name) + '”. Edit or redraw it like any drawn shape.');
    setTimeout(function(){ setMapHint(''); }, 6000);
  }
  if (typeof wizardRefreshIfActive === 'function') wizardRefreshIfActive();
}
