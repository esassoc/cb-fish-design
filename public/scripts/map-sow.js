// bcn-lego-checked: this is the render layer for a large, organically-grown prototype —
// most sidebar/wizard markup is built as innerHTML strings (predates component-first).
// All type="text" fields (descriptions, names) and the type="number" fields that don't
// need min/max/step (fInput() and its callers) are now esa-text-field. Native
// type="number" fields that DO rely on min/step (piece counts, depths, widths, etc.)
// are intentionally left raw: esa-text-field has no min/max/step passthrough at all
// (checked its render() — only type/value/placeholder/disabled/required reach the
// internal input), and dropping that validation/spinner affordance on quantity fields
// is a real functional loss, not just a style change. #map-search-input (a Leaflet
// map-surface search control, not a form field) is also intentionally left raw — an
// esa-text-field's bordered/padded chrome doesn't fit a transparent control embedded
// in a compact toolbar row next to an icon button. Don't take this comment as blanket
// cover for new bespoke input markup.

// ── PP metric definitions ─────────────────────────────────────────────────
var PP_DEFS = [
  {id:'perimeter', label:'Project perimeter',           geo:'polygon', method:'measured', multi:0, segment:false, desc:'Generalized boundary of the project footprint.'},
  {id:'reach_len', label:'Reach length',                geo:'line',    method:'measured', multi:0, segment:false, desc:'C/L of existing stream channel.'},
  {id:'valley_len',label:'Valley length',               geo:'line',    method:'calc',     multi:0, segment:false, desc:'Straight-line distance between reach start and end points (auto-calculated from reach).'},
  {id:'sinuosity', label:'Sinuosity',                   geo:null,      method:'calc',     multi:0, segment:false, desc:'Reach length divided by valley length.'},
  {id:'avg_slope', label:'Average reach slope',         geo:null,      method:'calc',     multi:0, segment:false, desc:'Auto-calculated from USGS 10M DEM elevation data.'},
  {id:'ch_width',  label:'Average channel width',       geo:'line',    method:'measured', multi:3, segment:false, desc:'3 cross-section lines, at the middle of the top, middle and bottom thirds of the reach.'},
  {id:'bank_ht',   label:'Average bank height',         geo:null,      method:'calc',     multi:0, segment:false, desc:'Auto-calculated as the average of bank heights entered with each channel width measurement.'},
  {id:'area_ch',   label:'Area of channel',             geo:'polygon', method:'measured', multi:0, segment:false, desc:'Digitize over data layers.'},
  {id:'fp_left',   label:'Left floodplain area',        geo:'line',    method:'measured', multi:0, segment:false, desc:'Draw the outer edge of the left floodplain — inner edge auto-completes along channel buffer.'},
  {id:'fp_right',  label:'Right floodplain area',       geo:'line',    method:'measured', multi:0, segment:false, desc:'Draw the outer edge of the right floodplain — inner edge auto-completes along channel buffer.'},
  {id:'fp_width',  label:'Existing floodplain width (area ÷ reach length)', geo:'line',    method:'calc',     multi:0, segment:false, desc:'Auto-calculated: existing floodplain area ÷ reach length.'},
  {id:'area_fp',   label:'Total active floodplain area',geo:null,      method:'calc',     multi:0, segment:false, desc:'Auto-calculated: left + right floodplain areas.'},
  {id:'fp_poly',   label:'Existing floodplain area',    geo:'polygon', method:'measured', multi:0, segment:false, desc:'Draw the existing floodplain extent — the stream channel is subtracted automatically to give net floodplain area.'},
  {id:'pc_fp',     label:'Designed floodplain area',    geo:'polygon', method:'measured', multi:0, segment:false, desc:'Draw the designed floodplain extent — the primary channel area is subtracted automatically.'},
  {id:'pc_ch_width', label:'Designed channel width',    geo:'line',    method:'measured', multi:3, segment:false, wizardOnly:true, desc:'3 cross-section lines across a designed reach, perpendicular to it, at the middle of its top, middle and bottom thirds.'},
  {id:'substrate', label:'Reach-averaged substrate',    geo:null,      method:'entered',  multi:0, segment:false, desc:'Prioritization substrate data layer.', inputLabel:'Dominant substrate', inputType:'select', opts:['','Silt','Sand','Gravel','Cobble','Boulders','Bedrock']}
];

// ── Map colors, driven by Ecology's design tokens ──────────────────────────
// Every map feature's color used to come from one of six independent hardcoded
// hex palettes (PP_COLOR/SOW_COLOR/CHU_COLOR/WETLAND_COLOR/STRUCT_COLOR/
// PC_CHANNEL_COLORS), each picked in isolation with no shared system — so the
// same hex ('#1a7abf') ended up meaning "channel-width buffer," "CHU pool,"
// "mid-channel structure," AND "primary channel #1" all at once, with nothing
// to tell them apart when several were on screen together (confirmed: a
// pre-project reach copied into the design phase was unreadable against
// itself, because the reach line and the CHU riffle fill it ran through were
// the literal same orange). @esa/tokens generates 8 categorical + 7-step
// sequential/diverging colors per spoke brand, already validated for
// colour-vision-deficiency separation (see tokens/semantic/color.json in the
// hub) — MAP_COLOR_ROLES below assigns each map feature type to one of those
// tokens instead of a hand-picked hex, so distinguishability is inherited
// from work already done upstream rather than re-guessed here.
//
// Pre-project vs. design-phase copies of the SAME feature type deliberately
// share a hue (see applyPhaseStyle) — phase is told apart by line style
// (dashed/lower-opacity = pre-project, solid/full = design), not a second
// color, so consolidating onto 8 slots doesn't cost the "which phase is this"
// information the old scheme never actually gave you either.
//
// resolveColorToken() reads a CSS custom property's fully-resolved color via a
// hidden probe element — getComputedStyle().getPropertyValue() on a custom
// property returns its literal `var(...)` text, not the resolved value, so a
// nested reference like categorical-1 -> var(--color-grass-10) needs this
// indirection to come back as an actual usable color string.
var _colorTokenProbe = null, _colorTokenCache = {};
function resolveColorToken(varName) {
  if (_colorTokenCache[varName]) return _colorTokenCache[varName];
  if (!_colorTokenProbe) {
    _colorTokenProbe = document.createElement('div');
    _colorTokenProbe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    document.body.appendChild(_colorTokenProbe);
  }
  _colorTokenProbe.style.color = 'var(--color-' + varName + ')';
  var resolved = getComputedStyle(_colorTokenProbe).color || '#888888';
  _colorTokenCache[varName] = resolved;
  return resolved;
}

// Every token this app currently offers a role a choice among — the color
// editor's picker list. Keep in sync with what @esa/tokens actually generates
// (8 categorical, 7 sequential, 7 diverging) plus the one status accent used
// for the channel-spanning structure pin.
var MAP_COLOR_TOKENS = [
  'background-dataviz-categorical-1','background-dataviz-categorical-2','background-dataviz-categorical-3','background-dataviz-categorical-4',
  'background-dataviz-categorical-5','background-dataviz-categorical-6','background-dataviz-categorical-7','background-dataviz-categorical-8',
  'background-dataviz-sequential-1','background-dataviz-sequential-2','background-dataviz-sequential-3','background-dataviz-sequential-4',
  'background-dataviz-sequential-5','background-dataviz-sequential-6','background-dataviz-sequential-7',
  'background-dataviz-diverging-1','background-dataviz-diverging-2','background-dataviz-diverging-3','background-dataviz-diverging-4',
  'background-dataviz-diverging-5','background-dataviz-diverging-6','background-dataviz-diverging-7',
  'background-utility-danger',
  // A neutral for gravel placements: every dataviz hue above is already some other
  // feature's color, and gravel needs to read apart from the orange structure pins.
  'content-default-secondary',
  // Blues for the primary-reach shades (the greens for secondaries are the
  // sequential tokens above), and a purple for the designed floodplain.
  'blue-7', 'blue-8', 'blue-11', 'blue-12', 'plum-9',
  'brown-11' // wood placement areas
];

// Role -> token. This is the part meant to be tweaked (by hand here, or live via
// the Layers panel's "Map Colors" editor, which edits this object directly and
// calls rebuildMapPalettes()+repaintAllMapColors()) — everything else in this
// section just mechanically turns whatever's assigned here into real colors.
var MAP_COLOR_ROLES = {
  // floodplainRight (fp_right's own hue, distinct from fp_left) was removed:
  // WIZARD_STEPS has only 'fp_poly', a single net-floodplain step — no step
  // ever produces a separate fp_left/fp_right (the L/R split machinery,
  // splitFpByReach()/doFpSplit()/doFpFlip()/the fp_left/fp_right/fp_split
  // wizard-step render cases, is unreachable, same dead shape as CHU
  // Glide/Run above). fp_left/fp_right/pc_fp/area_fp all resolve through
  // the one 'floodplain' role now, except pc_fp (floodplainDesigned).
  floodplain:       'background-dataviz-categorical-1', // fp_poly, fp_left, fp_right, area_fp
  // Not the existing floodplain's green: the two are on the map together while the
  // designed one is drawn, and dashed vs solid alone wasn't enough to tell them apart.
  floodplainDesigned: 'plum-9',                         // pc_fp
  channel:          'background-dataviz-categorical-2', // area_ch, pc-area
  reach:            'background-dataviz-categorical-3', // reach_len (pre-project)
  // Designed reaches (line, area and labels): shades of blue for primary channels,
  // shades of green for secondary ones, by position. Slots 1 and 2 are the most
  // distinct pair, since most designs have only one or two of a kind. A fifth reach
  // of a kind starts over at slot 1; its name on the map tells it apart.
  primaryReach1:    'blue-11',
  primaryReach2:    'blue-12',
  primaryReach3:    'blue-8',
  primaryReach4:    'blue-7',
  secondaryReach1:  'background-dataviz-sequential-4',
  secondaryReach2:  'background-dataviz-sequential-6',
  secondaryReach3:  'background-dataviz-sequential-2',
  secondaryReach4:  'background-dataviz-sequential-1',
  boundary:         'background-dataviz-categorical-4', // perimeter
  wetlandEnhance:   'background-dataviz-categorical-5', // fp_wetland_enhance, inside an existing wetland
  wetlandAdd:       'background-dataviz-categorical-3', // fp_wetland_enhance, outside every existing wetland
  wetlandExisting:  'background-dataviz-categorical-6', // pp_wetland
  woodArea:         'brown-11',                         // fpMulti.wood
  chuRiffle:        'background-dataviz-categorical-7',
  chuPool:          'background-dataviz-categorical-8',
  // 'Glide'/'Run' CHU types (and the generic 'unassigned' fallback) are dead:
  // the live chu_split wizard step only ever creates 'pool' (drawn) and
  // 'riffle' (everything else) for BOTH pre-project and design-phase units —
  // its own description says so ("Everything outside a pool boundary is
  // treated as riffle"). The 4-button riffle/pool/glide/run UI still in
  // renderCHUUnits() renders into #chu-units-list, a container that doesn't
  // exist in the current wizard-only UI (same dead-legacy-mode shape as the
  // primary-channel case above) — so no role/editor row for them.
  // Width Segments (the channel-width measurement cross-section lines) used
  // to just reuse the dead 'chuRun' token with no honest name of its own —
  // it's real and live, so it gets a real role.
  widthSegments:    'background-dataviz-diverging-6',
  structCms:        'background-dataviz-categorical-3', // channel margin -> reach hue
  structMcs:        'background-dataviz-categorical-2', // mid-channel -> channel hue
  structFps:        'background-dataviz-categorical-1', // floodplain structure -> floodplain hue
  structScs:        'background-dataviz-sequential-4',  // side-channel structure -> secondary-channel hue
  structCss:        'background-utility-danger',        // channel-spanning -> status accent
  gravel:           'content-default-secondary',        // gravel placement pins (stone gray)
};
var REACH_COLOR_SLOTS = 4; // primaryReach1–4 and secondaryReach1–4

// Snapshot of the shipped mapping, for the editor's "Reset to default" — taken
// once, before anything (including the editor itself) has a chance to mutate
// MAP_COLOR_ROLES.
var MAP_COLOR_ROLES_DEFAULT = Object.assign({}, MAP_COLOR_ROLES);

function mapColor(role) {
  var tokenName = MAP_COLOR_ROLES[role];
  return tokenName ? resolveColorToken(tokenName) : '#888888';
}

// Re-styles every already-drawn map layer after MAP_COLOR_ROLES changes (the
// color editor's "Apply" action) — rebuildMapPalettes() alone only changes what
// NEW shapes will use; this walks every work element's existing layers so a
// role reassignment is visible immediately instead of only on the next redraw.
// Structure pins are the one thing this does NOT repaint live: their icon's
// color is baked into a divIcon HTML string at placement time (see
// placeStructPoint), and there's no existing "rebuild every placed pin" entry
// point to reuse the way there is for CHU units/flow arrows — a role change
// affecting structCms/structMcs/structFps/structScs/structCss takes effect the
// next time each pin is placed or redone, not instantly.
function repaintAllMapColors() {
  rebuildMapPalettes();
  workElements.forEach(function(we) {
    var PP_ROLE_BY_ID = {perimeter:'boundary', area_ch:'channel', reach_len:'reach', fp_left:'floodplain', fp_right:'floodplain', fp_poly:'floodplain', area_fp:'floodplain'};
    Object.keys(PP_ROLE_BY_ID).forEach(function(id) {
      var d = we.ppData[id]; if (!d) return;
      var col = mapColor(PP_ROLE_BY_ID[id]);
      if (d.layer) d.layer.setStyle({color: col, fillColor: col});
      if (d.bufferLayer) d.bufferLayer.setStyle({color: col, fillColor: col});
    });
    ((we.fpMulti && we.fpMulti['pp_wetland']) || []).forEach(function(item) {
      var d = we.sowLayers[item.id], col = mapColor('wetlandExisting');
      if (d && d.layer) d.layer.setStyle({color: col, fillColor: col});
    });
    ((we.fpMulti && we.fpMulti['wood']) || []).forEach(function(item) {
      var d = we.sowLayers[item.id], col = mapColor('woodArea');
      if (d && d.layer) d.layer.setStyle({color: col, fillColor: col});
    });
    refreshWetlandWork(we); // drawn in two colors, so rebuilt rather than restyled
    if (we.ppChuUnits && we.ppChuUnits.length) renderPPChuUnits(we);
    var savedActivePCId = we.activePCId;
    (we.primaryChannels || []).forEach(function(pc) {
      we.activePCId = pc.id;
      // pc-reach and pc-area share ONE per-channel color (see pcChannelColor) —
      // an established, intentional pattern distinct from the pre-project
      // reach-vs-channel-area role split: a primary channel's own geometry
      // reads as one unit, told apart from OTHER primary channels, not from
      // its own area/gravel placements.
      var pcCol = pcChannelColor(we, pc.id);
      var pcReach = pc.sowLayers['pc-reach'];
      if (pcReach && pcReach.layer) { pcReach.layer.setStyle({color: pcCol}); addPCReachArrow(we); }
      var pcArea = pc.sowLayers['pc-area'];
      if (pcArea && pcArea.layer) pcArea.layer.setStyle({color: pcCol, fillColor: pcCol});
      var pcFp = pc.ppData && pc.ppData['pc_fp'];
      if (pcFp && pcFp.layer) pcFp.layer.setStyle({color: mapColor('floodplainDesigned'), fillColor: mapColor('floodplainDesigned')});
      if (pc.chuUnits && pc.chuUnits.length) renderCHUUnits(we);
      (pc.gravelPlacements || []).forEach(function(gp, gi){ if (gp.marker) gp.marker.setIcon(fpMultiLabelIcon(gi + 1, GRAVEL_COLOR)); });
    });
    we.activePCId = savedActivePCId;
    if (we.ppData['reach_len'] && we.ppData['reach_len'].layer) addReachArrow(we);
  });
  renderLegend();
  if (wizardMode) wizardRefreshIfActive();
}

// Pre-project vs. design-phase copies of the same feature type share a hue (see
// the section header above) — this dash pattern is what actually tells them
// apart on screen, applied to the pre-project side only. Standard "as-existing
// vs. as-proposed" cartographic convention: dashed = existing/reference, solid
// = proposed/current work.
var PRE_PROJECT_DASH = '6,4';

var TYPE_COLORS = {pc:'#1a7abf', fp:'#7b4fbf', rr:'#2a7a5c'};
var TYPE_LABELS = {pc:'Primary channel', fp:'Floodplain and secondary channels', rr:'Riparian restoration'};
var PP_COLOR = {};
var SOW_COLOR = {};
var CHU_COLOR = {};
var CHU_CYCLE = ['riffle','pool','glide','run'];
var WETLAND_COLOR = {};
// ── StreamNet fish distribution (PSMFC) ─────────────────────────────────────
// Public ArcGIS MapServer: one polyline layer per species/run plus an all-species
// layer. No WMS or tile cache, so the map draws it as MapServer export images (see
// StreamNetLayer in the map init) and queries it for click-to-identify and the
// species-at-site summary. Species names are the service's own layer names.
var STREAMNET_URL = 'https://gis.psmfc.org/server/rest/services/StreamNet/Fish_Distribution/MapServer';
var STREAMNET_ALL_ID = 21;
var STREAMNET_SPECIES = [
  {id: 21, label: 'All species combined'},
  {id: 0, label: 'Fall Chinook'}, {id: 1, label: 'Spring Chinook'}, {id: 2, label: 'Summer Chinook'},
  {id: 3, label: 'Coho Salmon'}, {id: 4, label: 'Chum Salmon'}, {id: 5, label: 'Pink Salmon'},
  {id: 6, label: 'Sockeye Salmon'}, {id: 7, label: 'Summer Steelhead'}, {id: 8, label: 'Winter Steelhead'},
  {id: 9, label: 'Kokanee'}, {id: 10, label: 'White Sturgeon'}, {id: 11, label: 'Green Sturgeon'},
  {id: 12, label: 'Bonneville Cutthroat Trout'}, {id: 13, label: 'Westslope Cutthroat Trout'},
  {id: 14, label: 'Yellowstone Cutthroat Trout'}, {id: 15, label: 'Bull Trout'}, {id: 16, label: 'Rainbow Trout'},
  {id: 17, label: 'Redband Trout'}, {id: 18, label: 'Pacific Lamprey'}, {id: 19, label: 'Burbot'},
  {id: 20, label: 'Northern Pikeminnow'}
];
// The service's own line colors (species layers are styled by use type; the
// all-species layer is one color), mirrored here for the map legend.
var STREAMNET_USE_TYPES = [
  {label: 'Spawning and rearing', color: 'rgb(230,0,0)'},
  {label: 'Rearing and migration', color: 'rgb(85,255,0)'},
  {label: 'Migration only', color: 'rgb(179,89,51)'},
  {label: 'Presence (use type unknown)', color: 'rgb(130,130,130)'},
  {label: 'Historical (use type unknown)', color: 'rgb(169,0,230)'}
];
var STREAMNET_ALL_COLOR = 'rgb(33,149,153)';
var streamnetLayer = null; // set in the map init

function streamnetSpeciesLabel(id) {
  var m = STREAMNET_SPECIES.filter(function(x){ return x.id === id; })[0];
  return m ? m.label : '';
}

// An esa-select inside a scrolling container (the Layers panel) opens its list below
// the field, and the list can run past the container's bottom edge — the user then
// has to scroll the container AND the list. When the list opens, scroll the
// container just enough to show all of it, so only the list itself scrolls.
// esa-select fires no open event, so watch its shadow root for the list appearing.
function revealSelectList(sel, scroller) {
  var reveal = function() {
    var list = sel.shadowRoot && sel.shadowRoot.querySelector('.dropdown');
    if (!list) return;
    var box = scroller.getBoundingClientRect();
    var below = list.getBoundingClientRect().bottom - box.bottom + 8;
    if (below <= 0) return;
    // Never scroll the field itself out of the top of the container.
    var fieldTop = sel.getBoundingClientRect().top - box.top;
    scroller.scrollTop += Math.min(below, Math.max(0, fieldTop));
  };
  var watch = function() {
    if (!sel.shadowRoot) return;
    new MutationObserver(reveal).observe(sel.shadowRoot, {childList: true, subtree: true});
  };
  if (sel.shadowRoot) watch(); else customElements.whenDefined('esa-select').then(function(){ sel.updateComplete.then(watch); });
}

// Runs a distinct-values query against a StreamNet layer. Resolves to the features' attributes.
function streamnetQuery(layerId, params) {
  var q = Object.assign({
    spatialRel: 'esriSpatialRelIntersects', inSR: '4326',
    outFields: 'StreamName,Species,Run,UseType,UseTypeID',
    returnDistinctValues: 'true', returnGeometry: 'false', f: 'json'
  }, params);
  var qs = Object.keys(q).map(function(k){ return k + '=' + encodeURIComponent(q[k]); }).join('&');
  return fetch(STREAMNET_URL + '/' + layerId + '/query?' + qs)
    .then(function(r){ return r.json(); })
    .then(function(d){
      if (d.error) throw new Error(d.error.message || 'StreamNet query failed');
      return (d.features || []).map(function(f){ return f.attributes; });
    });
}

// Groups query rows into one entry per species + run, use types ordered as the service lists them.
function streamnetGroup(rows) {
  var order = STREAMNET_USE_TYPES.map(function(u){ return u.label; });
  var groups = {};
  rows.forEach(function(r) {
    var key = r.Species + '|' + r.Run;
    if (!groups[key]) groups[key] = {species: r.Species, run: (r.Run && r.Run !== 'N/A') ? r.Run : '', uses: []};
    if (groups[key].uses.indexOf(r.UseType) < 0) groups[key].uses.push(r.UseType);
  });
  return Object.keys(groups).sort().map(function(k) {
    var g = groups[k];
    g.uses.sort(function(a, b){ return order.indexOf(a) - order.indexOf(b); });
    return g;
  });
}

// Species and use types along the project: queried with the project boundary if it's
// drawn, otherwise the stream reach. Cached per work element until that geometry changes.
function fetchFishPresence(we) {
  var per = we.ppData['perimeter'], reach = we.ppData['reach_len'];
  var geom = null, geomType = null;
  if (per && per.layer && per.layer.getLatLngs) {
    var ring = per.layer.getLatLngs()[0].map(function(ll){ return [ll.lng, ll.lat]; });
    ring.push(ring[0]);
    geom = {rings: [ring]}; geomType = 'esriGeometryPolygon';
  } else if (reach && reach.layer && reach.layer.getLatLngs) {
    var pts = reach.layer.getLatLngs();
    if (pts.length && Array.isArray(pts[0])) pts = pts[0];
    geom = {paths: [pts.map(function(ll){ return [ll.lng, ll.lat]; })]}; geomType = 'esriGeometryPolyline';
  }
  if (!geom) return Promise.resolve(null);
  var key = JSON.stringify(geom);
  if (we.fishPresence && we.fishPresence.key === key) return we.fishPresence.promise;
  geom.spatialReference = {wkid: 4326};
  var promise = streamnetQuery(STREAMNET_ALL_ID, {geometry: JSON.stringify(geom), geometryType: geomType})
    .then(streamnetGroup);
  we.fishPresence = {key: key, promise: promise};
  promise.catch(function(){ if (we.fishPresence && we.fishPresence.key === key) we.fishPresence = null; });
  return promise;
}

// Placeholder for the species-at-site summary; fillFishPresence() swaps in the result.
// style: 'rows' (wizard metric rows) or 'table' (export).
// style 'warn' (boundary/reach steps) shows only the no-fish warning, and nothing while
// checking or when fish use is recorded.
function fishPresencePlaceholder(we, style) {
  var checking = style === 'warn' ? '' : '<div class="wz-tip">Checking StreamNet fish distribution…</div>';
  return '<div class="fish-presence" data-we="' + we.id + '" data-style="' + style + '">' + checking + '</div>';
}

// Warning text when StreamNet records no current fish use at the site: nothing at all,
// or only historical use. Returns null when current use is recorded. "None recorded"
// rather than "no fish": StreamNet only knows what partner agencies have surveyed.
function noFishUseWarning(groups, where) {
  var HIST = 'Historical (use type unknown)';
  if (!groups.length) {
    return {title: 'No known fish use.', body: 'StreamNet has no fish distribution recorded ' + where + ', so this work may not benefit fish.'};
  }
  var historicalOnly = groups.every(function(g){ return g.uses.every(function(u){ return u === HIST; }); });
  if (historicalOnly) {
    return {title: 'Only historical fish use is recorded.', body: 'StreamNet records no current fish use ' + where + ', so this work may not benefit fish.'};
  }
  return null;
}

function fillFishPresence(we) {
  var els = document.querySelectorAll('.fish-presence[data-we="' + we.id + '"]');
  if (!els.length) return;
  var put = function(fn) { els.forEach(function(el){ el.innerHTML = fn(el.dataset.style); }); };
  fetchFishPresence(we).then(function(groups) {
    put(function(style) {
      // Same geometry choice as fetchFishPresence(): boundary if drawn, else the reach.
      var where = (we.ppData['perimeter'] && we.ppData['perimeter'].layer) ? 'within the project boundary' : 'along the stream reach';
      var warn = groups ? noFishUseWarning(groups, where) : null;
      var warnHtml = !warn ? '' : style === 'table'
        ? '<div class="sow-warning"><b>&#9888; ' + warn.title + '</b> ' + warn.body + '</div>'
        : '<div class="wz-status warning">&#9888; <b>' + warn.title + '</b> ' + warn.body + '</div>';
      if (style === 'warn') return warnHtml;
      if (groups === null) return '<div class="wz-tip">Draw the project boundary or stream reach to check fish distribution.</div>';
      if (!groups.length) return warnHtml;
      return warnHtml + fishPresenceList(groups, style);
    });
  }).catch(function() {
    put(function(style){ return style === 'warn' ? '' : '<div class="wz-tip">Couldn\'t reach the StreamNet service, so fish distribution couldn\'t be checked. Try again shortly.</div>'; });
  });
}

// Species list: a table in the export, metric rows in the wizard.
function fishPresenceList(groups, style) {
  if (style === 'table') {
    return '<table><thead><tr><th>Species</th><th>Run</th><th>Use type</th></tr></thead><tbody>'
      + groups.map(function(g){ return '<tr><td>' + g.species + '</td><td>' + (g.run || '—') + '</td><td>' + g.uses.join('; ') + '</td></tr>'; }).join('')
      + '</tbody></table>';
  }
  // Stacked (name, then use type) — the side-by-side metric row wraps both columns
  // raggedly in the narrow wizard panel.
  return '<div class="fish-list">' + groups.map(function(g) {
    return '<div class="fish-list__item"><div class="fish-list__name">' + g.species + (g.run ? ' (' + g.run.toLowerCase() + ' run)' : '') + '</div>'
      + '<div class="fish-list__use">' + g.uses.join('; ') + '</div></div>';
  }).join('') + '</div>';
}

// Click-to-identify while the StreamNet layer is on: lists the species, runs and use
// types recorded for the stream reach under the click (within a few pixels).
function identifyStreamNet(latlng) {
  if (!streamnetLayer || !map.hasLayer(streamnetLayer)) return;
  var pt = map.latLngToContainerPoint(latlng), tol = 6;
  var sw = map.containerPointToLatLng([pt.x - tol, pt.y + tol]);
  var ne = map.containerPointToLatLng([pt.x + tol, pt.y - tol]);
  var layerId = streamnetLayer.options.layerId;
  streamnetQuery(layerId, {geometry: [sw.lng, sw.lat, ne.lng, ne.lat].join(','), geometryType: 'esriGeometryEnvelope'})
    .then(function(rows) {
      if (!rows.length) return;
      var streams = rows.map(function(r){ return r.StreamName; }).filter(function(n, i, a){ return n && a.indexOf(n) === i; });
      var html = '<div class="sn-popup"><div class="sn-popup__title">' + (streams.join(', ') || 'Unnamed stream') + '</div>'
        + '<div class="sn-popup__source">StreamNet · ' + streamnetSpeciesLabel(layerId) + '</div>'
        + streamnetGroup(rows).map(function(g) {
            return '<div class="sn-popup__row"><b>' + g.species + (g.run ? ' (' + g.run.toLowerCase() + ' run)' : '') + '</b><br>' + g.uses.join('; ') + '</div>';
          }).join('')
        + '</div>';
      L.popup({maxWidth: 280}).setLatLng(latlng).setContent(html).openOn(map);
    })
    .catch(function(){ setMapHint('Couldn\'t reach the StreamNet service. Try again shortly.'); });
}

var activeBasemap = 'Street map'; // read by updateNaipYearDisplay() outside the map-init closure
var STRUCT_COLOR = {};
var STRUCT_LABEL = {cms:'Channel margin', mcs:'Mid channel', css:'Channel spanning', fps:'Floodplain', scs:'Secondary channel'};

// Recomputes every palette object above from MAP_COLOR_ROLES — called once at
// startup and again whenever the color editor reassigns a role. Object
// identities (PP_COLOR etc.) stay the same, so nothing holding a reference to
// them needs to re-fetch it; only the properties change.
function rebuildMapPalettes() {
  clearColorTokenCache();
  PP_COLOR.polygon = mapColor('floodplain');
  PP_COLOR.line = mapColor('reach');
  PP_COLOR.buffer = mapColor('channel');
  PP_COLOR.bufferFp = mapColor('floodplain');
  SOW_COLOR.line = mapColor('channel');
  SOW_COLOR.polygon = mapColor('floodplain');
  SOW_COLOR.segment = mapColor('widthSegments');
  CHU_COLOR.riffle = mapColor('chuRiffle');
  CHU_COLOR.pool = mapColor('chuPool');
  // glide/run/unassigned are dead CHU types (see MAP_COLOR_ROLES) — no real
  // unit is ever created with one, so these are just a safe fallback for the
  // `CHU_COLOR[u.type || 'unassigned']` defensive lookups scattered around,
  // not something the color editor exposes.
  CHU_COLOR.glide = CHU_COLOR.riffle;
  CHU_COLOR.run = CHU_COLOR.riffle;
  CHU_COLOR.unassigned = CHU_COLOR.riffle;
  WETLAND_COLOR.existing = mapColor('wetlandExisting');
  WETLAND_COLOR.enhance = mapColor('wetlandEnhance');
  WETLAND_COLOR.add = mapColor('wetlandAdd');
  STRUCT_COLOR.cms = mapColor('structCms');
  STRUCT_COLOR.mcs = mapColor('structMcs');
  STRUCT_COLOR.css = mapColor('structCss');
  STRUCT_COLOR.fps = mapColor('structFps');
  STRUCT_COLOR.scs = mapColor('structScs');
  GRAVEL_COLOR = mapColor('gravel');
}
function clearColorTokenCache() { _colorTokenCache = {}; }

// ── State ─────────────────────────────────────────────────────────────────
var map;
var refImages = [];          // [{id, overlay, bounds, opacity, rotation, fileName, naturalW, naturalH, locked, visible}] — bottom to top
var refImagePositioning = null; // the refImages entry being positioned, or null
var refImageHandles = {};    // {nw,ne,se,sw: L.circleMarker} — only populated while positioning
var workElements = [];  // [{id, name, types[], ppData{}, sowLayers{}, structures{}, inputVals{}}]
var activeWEId = null;
var activeInnerTab = 'pp';
var ppDrawing = null, sowDrawing = null, pendingStructPoint = null, pendingGravelPoint = null;
var drawPts = [], previewPL = null, previewPG = null;
var legCollapsed = false; // open: it's the shape picker, not just a key
var weModalEditId = null; // null = new, else id of WE being edited
var lineEditing = null; // {type:'pp'|'sow', metricId or sowId, weId}
var chuDrawing = false; // whether we're drawing a CHU split line
var chuPoolMode  = false;  // true while drawing a pool boundary pair
var chuPoolPhase = 0;      // 1 = drew first boundary, waiting for second
var chuPendingPoolUpId   = null; // ID of upstream piece from first split
var chuPendingPoolDownId = null; // ID of downstream piece from first split
var chuPoolCut1 = null;           // the first boundary's points (see poolPieceAfterSecondCut)
var chuDrawPts = [];    // pts being drawn for current split line
var chuSnapDist = 15;   // px snap distance to area_ch boundary

// Pre-project pools — separate draw-mode state from the primary-channel CHU tool
// above (both use the same split-line mechanism, but on different unit arrays).
var ppChuDrawing = false;
var ppChuPoolMode  = false;
var ppChuPoolPhase = 0;
var ppChuPendingPoolUpId   = null;
var ppChuPendingPoolDownId = null;
var ppChuPoolCut1 = null;
var ppChuDrawPts = [];

// Leaflet's map panning (and any Leaflet-draggable marker) treats a mousedown+mouseup
// as a real click only if the pointer moved less than this many px — default is 3,
// which is easy to exceed by accident (trackpad jitter, a slightly-shaky click) and
// silently drops the click instead of, say, placing a drawn vertex. Raising it globally
// via mergeOptions (Leaflet's supported way to change a class's defaults) makes clicks
// more forgiving everywhere without touching the custom vertex-edit-handle drag code,
// which uses its own raw mousemove/mouseup listeners rather than L.Draggable.
L.Draggable.mergeOptions({ clickTolerance: 10 });

// ── Init ──────────────────────────────────────────────────────────────────
window.onload = function() {
  // Resolve every map color from its design token before anything draws —
  // rebuildMapPalettes() needs document.body (for the resolver's probe element)
  // and the page's stylesheets (for the tokens themselves), both guaranteed by
  // window.onload.
  rebuildMapPalettes();

  // Welcome modal is disabled for now (see cbf-msow-modals.astro) — land on
  // a default work element directly instead of waiting for its `close`
  // event. If the modal comes back, move this back behind a `close` listener.
  createDefaultWE();

  // esa-tab-layout only updates its own internal active-tab state on click — it
  // doesn't know about #pp-side/#work-side, so route its event into showInnerTab().
  document.getElementById('inner-tabbar').addEventListener('tabchange', function(e) {
    showInnerTab(e.detail.index === 0 ? 'pp' : 'work');
  });

  map = L.map('map', {center:[46.5,-120.5], zoom:7, doubleClickZoom:false});
  L.control.scale({imperial:true, metric:true, position:'bottomright'}).addTo(map);

  // Zoom level display (bottom-right, above scale)
  var zoomDisplay = L.Control.extend({
    options: {position: 'bottomright'},
    onAdd: function() {
      var div = L.DomUtil.create('div','');
      div.style.cssText = 'background:rgba(30,83,134,0.9);color:rgba(255,255,255,0.75);font-size:11px;padding:2px 7px;border-radius:3px;margin-bottom:2px;pointer-events:none';
      div.id = 'zoom-display';
      div.textContent = 'Zoom: '+map.getZoom();
      map.on('zoomend', function(){ div.textContent = 'Zoom: '+map.getZoom(); });
      return div;
    }
  });
  new zoomDisplay().addTo(map);

  // NAIP imagery-year display (bottom-right, above zoom/scale) — only shown while
  // the USGS NAIP basemap is active. See updateNaipYearDisplay() for the fetch.
  var naipYearDisplayCtl = L.Control.extend({
    options: {position: 'bottomright'},
    onAdd: function() {
      var div = L.DomUtil.create('div','');
      div.style.cssText = 'background:rgba(30,83,134,0.9);color:rgba(255,255,255,0.9);font-size:11px;padding:2px 7px;border-radius:3px;margin-bottom:2px;pointer-events:none;display:none';
      div.id = 'naip-year-display';
      return div;
    }
  });
  new naipYearDisplayCtl().addTo(map);
  map.on('moveend', updateNaipYearDisplay);

  // Search box using Nominatim (OpenStreetMap geocoder)
  var searchControl = L.Control.extend({
    options: {position:'topleft'},
    onAdd: function() {
      var div = L.DomUtil.create('div','map-search-control');
      div.innerHTML =
        '<div style="display:flex;gap:4px;align-items:center;background:#fff;border:1px solid #dcdcdc;border-radius:4px;padding:4px 6px;box-shadow:0 2px 8px rgba(0,0,0,.15)">' +
        '<input id="map-search-input" type="text" placeholder="Search location..." aria-label="Search for a location" style="background:transparent;border:none;outline:none;color:#3d3d3d;font-size:12px;width:180px;" />' +
        '<button id="map-search-btn" aria-label="Search" style="background:#1e5386;border:none;color:#fff;border-radius:3px;padding:3px 8px;cursor:pointer;font-size:11px;white-space:nowrap">&#128269;</button>' +
        '</div>' +
        '<div id="map-search-results" style="display:none;background:#fff;border:1px solid #dcdcdc;border-top:none;border-radius:0 0 4px 4px;max-height:200px;overflow-y:auto;box-shadow:0 4px 8px rgba(0,0,0,.12)"></div>';
      L.DomEvent.disableClickPropagation(div);
      L.DomEvent.disableScrollPropagation(div);
      return div;
    }
  });
  new searchControl().addTo(map);

  // Wire up search after map is ready
  setTimeout(function() {
    var input = document.getElementById('map-search-input');
    var btn   = document.getElementById('map-search-btn');
    var results = document.getElementById('map-search-results');
    if (!input) return;
    function doSearch() {
      var q = input.value.trim(); if (!q) return;
      btn.textContent = '…';
      fetch('https://nominatim.openstreetmap.org/search?format=json&limit=5&q=' + encodeURIComponent(q))
        .then(function(r){return r.json();})
        .then(function(data) {
          btn.textContent = '🔍';
          results.innerHTML = '';
          if (!data.length) {
            results.innerHTML = '<div style="padding:6px 10px;font-size:11px;color:#7c7c7c">No results found</div>';
            results.style.display = 'block'; return;
          }
          data.forEach(function(item) {
            var row = document.createElement('div');
            row.style.cssText = 'padding:6px 10px;font-size:11px;color:#3d3d3d;cursor:pointer;border-bottom:1px solid #efefef';
            row.textContent = item.display_name;
            row.onmouseover = function(){this.style.background='#f3f7fc';};
            row.onmouseout  = function(){this.style.background='';};
            row.onclick = function() {
              map.fitBounds([[parseFloat(item.boundingbox[0]),parseFloat(item.boundingbox[2])],[parseFloat(item.boundingbox[1]),parseFloat(item.boundingbox[3])]]);
              results.style.display = 'none';
              input.value = item.display_name.split(',')[0];
            };
            results.appendChild(row);
          });
          results.style.display = 'block';
        })
        .catch(function(){ btn.textContent = '🔍'; });
    }
    btn.onclick = doSearch;
    input.onkeydown = function(e){ if(e.key==='Enter') doSearch(); if(e.key==='Escape'){results.style.display='none';} };
    document.addEventListener('click', function(e){ if(!e.target.closest('.map-search-control')) results.style.display='none'; });
  }, 500);
  // ── Basemaps ──────────────────────────────────────────────────────────────
  var basemaps = {
    'Street map': L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap contributors'}),
    'Satellite':  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom:19, attribution:'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community'}),
    'USGS NAIP':  L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', {maxZoom:19, maxNativeZoom:16, attribution:'USDA/USGS NAIP'}),
    'Topo':       L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {maxZoom:17, attribution:'© OpenTopoMap'})
  };

  // ── Overlay layers ─────────────────────────────────────────────────────────
  var overlays = {
    'NHD streams': L.tileLayer(
      'https://basemap.nationalmap.gov/arcgis/rest/services/USGSHydroCached/MapServer/tile/{z}/{y}/{x}',
      {maxZoom: 20, maxNativeZoom: 16, attribution: '© USGS 3DHP/NHD', opacity: 1.0}
    ),
    // The old www.fws.gov/wetlands/arcgis WMS address now 404s; NWI is served from
    // the same USGS WIM host the Auto-detect query uses. It only renders at
    // 1:236k and closer (about zoom 12+) — further out its tiles come back blank.
    'NWI wetlands': L.tileLayer.wms('https://fwspublicservices.wim.usgs.gov/wetlandsmapservice/services/Wetlands/MapServer/WMSServer', {
      layers: '0', format: 'image/png', transparent: true, attribution: '© USFWS NWI', opacity: 0.7
    }),
    'USGS hillshade': L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSShadedReliefOnly/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16, attribution: '© USGS', opacity: 0.5
    }),
    'NLCD land cover': L.tileLayer.wms('https://www.mrlc.gov/geoserver/mrlc_display/NLCD_2021_Land_Cover_L48/wms', {
      layers: 'NLCD_2021_Land_Cover_L48', format: 'image/png', transparent: true, attribution: '© MRLC NLCD', opacity: 0.5
    })
  };

  // StreamNet has no tile cache or WMS, so each 256px tile is a MapServer export of the
  // selected species layer (options.layerId) for that tile's Web Mercator extent.
  var StreamNetLayer = L.TileLayer.extend({
    getTileUrl: function(coords) {
      var ts = this.getTileSize();
      var nwPx = coords.scaleBy(ts);
      var a = L.CRS.EPSG3857.project(this._map.unproject(nwPx, coords.z));
      var b = L.CRS.EPSG3857.project(this._map.unproject(nwPx.add(ts), coords.z));
      return STREAMNET_URL + '/export?bbox=' + [a.x, b.y, b.x, a.y].join(',')
        + '&bboxSR=3857&imageSR=3857&size=' + ts.x + ',' + ts.y
        + '&format=png32&transparent=true&dpi=96&layers=show:' + this.options.layerId + '&f=image';
    }
  });
  streamnetLayer = new StreamNetLayer('', {layerId: STREAMNET_ALL_ID, opacity: 0.9, maxZoom: 20, attribution: 'StreamNet / PSMFC'});
  overlays['StreamNet fish distribution'] = streamnetLayer;

  // NWI tiles hit the same instant-503 load shedding as the Auto-detect query
  // (see fetchNwiWithRetry) — in testing 7 of 12 tiles failed on first load and
  // left holes in the overlay. Re-request a failed tile a few times with backoff;
  // the cache-buster makes the browser actually re-fetch the same URL.
  overlays['NWI wetlands'].on('tileerror', function(e) {
    var tile = e.tile, n = (tile._nwiRetries || 0) + 1;
    if (n > 5) return;
    tile._nwiRetries = n;
    var base = tile.src.replace(/&_retry=\d+$/, '');
    setTimeout(function(){ tile.src = base + '&_retry=' + n; }, 800 * n);
  });

  basemaps['Street map'].addTo(map);
  overlays['NHD streams'].addTo(map);

  // Layer control — topright
  var LayerControl = L.Control.extend({
    options: {position: 'topright'},
    onAdd: function() {
      var container = L.DomUtil.create('div', 'layer-control-container');
      container.style.position = 'relative';
      container.innerHTML =
        '<button class="zoom-we-btn" style="margin-top:0;margin-right:4px" onclick="zoomToActiveWE()">&#8982; Zoom to project</button>' +
        '<button class="zoom-we-btn" style="margin-top:0;margin-right:4px" id="label-toggle-btn" onclick="toggleLabels()">Hide labels</button>' +
        '<button class="layer-control-btn" aria-haspopup="true" aria-expanded="false" id="layer-toggle-btn">&#9864; Layers</button>' +
        '<div class="layer-control-panel" id="layer-panel" style="display:none;position:absolute;right:0;top:32px;z-index:1000;min-width:170px"></div>';
      container.style.display = 'flex';
      container.style.alignItems = 'center';
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.disableScrollPropagation(container);
      return container;
    }
  });
  new LayerControl().addTo(map);

  // Populate layer panel after DOM is ready
  setTimeout(function() {
    var panel = document.getElementById('layer-panel');
    var btn   = document.getElementById('layer-toggle-btn');
    if (!panel || !btn) return;

    // Build panel content
    function buildLayerPanel() {
      panel.innerHTML = '';
      var h1 = document.createElement('div'); h1.className='layer-section-title'; h1.textContent='Basemap'; panel.appendChild(h1);
      Object.keys(basemaps).forEach(function(name) {
        var row = document.createElement('label'); row.className='layer-row';
        var radio = document.createElement('input'); radio.type='radio'; radio.name='basemap'; radio.checked=(name===activeBasemap);
        radio.onchange = function() {
          Object.keys(basemaps).forEach(function(n){ map.removeLayer(basemaps[n]); });
          basemaps[name].addTo(map);
          activeBasemap = name;
          // Re-add any active overlays on top of new basemap
          Object.keys(overlays).forEach(function(n){
            if (map.hasLayer(overlays[n])) {
              map.removeLayer(overlays[n]);
              overlays[n].addTo(map);
            }
          });
          updateNaipYearDisplay();
        };
        row.appendChild(radio); row.appendChild(document.createTextNode(' '+name)); panel.appendChild(row);
      });
      var h2 = document.createElement('div'); h2.className='layer-section-title'; h2.textContent='Overlays'; h2.style.marginTop='8px'; panel.appendChild(h2);
      Object.keys(overlays).forEach(function(name) {
        var row = document.createElement('label'); row.className='layer-row';
        var cb = document.createElement('input'); cb.type='checkbox';
        var slider = document.createElement('esa-range-slider');
        slider.className = 'layer-opacity-slider';
        slider.setAttribute('min', '0'); slider.setAttribute('max', '100'); slider.setAttribute('step', '5');
        slider.setAttribute('size', 'sm');
        slider.value = Math.round((overlays[name].options.opacity || 0.7) * 100);
        slider.style.display='none';
        if (name === 'NHD streams') { cb.checked = true; slider.style.display='block'; }
        slider.addEventListener('change', function(e){ overlays[name].setOpacity(e.detail.value / 100); });
        var speciesSel = null;
        if (overlays[name] === streamnetLayer) {
          // One StreamNet layer at a time; the legend names the species shown.
          speciesSel = document.createElement('esa-select');
          speciesSel.className = 'layer-species-select';
          speciesSel.setAttribute('size', 'sm');
          speciesSel.options = STREAMNET_SPECIES.map(function(sp){ return {label: sp.label, value: String(sp.id)}; });
          speciesSel.value = String(streamnetLayer.options.layerId);
          speciesSel.style.display = 'none';
          speciesSel.addEventListener('change', function() {
            streamnetLayer.options.layerId = +speciesSel.value;
            streamnetLayer.redraw();
            map.closePopup();
            renderLegend();
          });
          revealSelectList(speciesSel, panel);
        }
        cb.onchange = function() {
          if(cb.checked){ overlays[name].addTo(map); slider.style.display='block'; } else { map.removeLayer(overlays[name]); slider.style.display='none'; }
          if (speciesSel) { speciesSel.style.display = cb.checked ? 'block' : 'none'; if (!cb.checked) map.closePopup(); renderLegend(); }
          fitLayerPanel();
        };
        row.appendChild(cb); row.appendChild(document.createTextNode(' '+name)); panel.appendChild(row);
        if (speciesSel) panel.appendChild(speciesSel);
        panel.appendChild(slider);
      });

      var refWrap = document.createElement('div'); refWrap.id = 'ref-image-section';
      panel.appendChild(refWrap);
      renderRefImageSection();
    }
    buildLayerPanel();

    // Cap the panel at the map's remaining height so it scrolls instead of running
    // off the bottom of the map — each reference image adds a full entry to it.
    function fitLayerPanel() {
      if (panel.style.display === 'none') return;
      var bottom = document.getElementById('map').getBoundingClientRect().bottom;
      var avail = Math.max(160, bottom - panel.getBoundingClientRect().top - 12);
      // Measure at natural height (an open species list is absolutely positioned,
      // so it doesn't count), and only scroll when the contents themselves don't fit.
      panel.classList.remove('layer-control-panel--scroll');
      panel.style.maxHeight = '';
      if (panel.offsetHeight > avail) {
        panel.classList.add('layer-control-panel--scroll');
        panel.style.maxHeight = avail + 'px';
      }
    }
    window.fitLayerPanel = fitLayerPanel;
    btn.onclick = function() {
      var open = panel.style.display !== 'none';
      panel.style.display = open ? 'none' : 'block';
      btn.setAttribute('aria-expanded', !open);
      fitLayerPanel();
    };
    map.on('resize', fitLayerPanel);
    document.addEventListener('click', function(e) {
      if (!e.target.closest('.layer-control-container')) panel.style.display='none';
    });
  }, 600);

  map.on('click', mapClick);
  map.on('mousemove', mapMove);
  map.on('dblclick', mapDbl);
  map.on('zoomend', refreshAllFlowArrows);
  renderLegend();
};

// ── WE helpers ────────────────────────────────────────────────────────────
function getWE(id) { for(var i=0;i<workElements.length;i++) if(workElements[i].id===id) return workElements[i]; return null; }
function getActiveWE() { return getWE(activeWEId); }

// A work element's designed reaches. The array is still called primaryChannels
// (getActivePC() and every per-channel wizard step key off it), but each entry is
// a reach of either kind: 'primary' or 'secondary'. The Draw reaches step adds as
// many of each as the design needs; every reach then gets the same per-channel
// step run (width, pools, metrics, gravel, floodplain, structures). Each reach
// keeps its own copy of everything those steps touch; getActivePC() resolves
// whichever one the wizard is currently on.
function newPrimaryChannel(n, kind) {
  return {
    id: 'pc-'+Date.now()+'-'+n,
    kind: kind === 'secondary' ? 'secondary' : 'primary',
    name: kind === 'secondary' ? 'Secondary channel' : 'Primary channel', // renumberChannels() adds numbers
    flowType: null,                    // secondaries only: 'Perennial' | 'Seasonal'
    substrate: null,                   // planned dominant substrate (same options as pre-project)
    sowLayers: {},                     // 'pc-reach','pc-area','pcw1/2/3','pc-bankht'
    inputVals: {},                     // 'pc-width','pc-bank-height','pc-excavation-vol'
    chuUnits: [],
    structures: {cms:[], mcs:[], css:[]},
    structs: [],
    gravelPlacements: [],
    ppData: {},                        // 'pc_fp' and 'pc_ch_width' (measured cross-sections)
    sowElev: null
  };
}
function channelKind(pc) { return (pc && pc.kind === 'secondary') ? 'secondary' : 'primary'; }
function channelsOfKind(we, kind) {
  return (we.primaryChannels || []).filter(function(pc){ return channelKind(pc) === kind; });
}
function channelDrawn(pc) { return !!(pc && pc.sowLayers['pc-reach'] && pc.sowLayers['pc-reach'].layer); }
// "Primary channel" while there's only one of a kind; "Primary channel 1", "… 2"
// once there are more.
function renumberChannels(we) {
  ['primary', 'secondary'].forEach(function(kind) {
    var list = channelsOfKind(we, kind);
    var base = kind === 'secondary' ? 'Secondary channel' : 'Primary channel';
    list.forEach(function(pc, i){ pc.name = list.length > 1 ? base + ' ' + (i + 1) : base; });
  });
}
function getActivePC(we) {
  return we.primaryChannels && we.primaryChannels.filter(function(c){return c.id===we.activePCId;})[0];
}
// pc-*/pcw1-3 sowLayers ids live on the active primary channel; every other id
// (fp-*/rr-*, including generated fpMulti draw ids) stays on the work element directly.
function sowOwner(we, id) {
  return (id && id.substring(0,2) === 'pc') ? getActivePC(we) : we;
}
// pc_fp (the "new floodplain" PP_DEFS entry) and pc_ch_width (a reach's measured
// width cross-sections) live on the active channel; every other PP_DEFS id
// (perimeter, reach_len, fp_poly, ...) stays on the work element.
function ppOwner(we, id) {
  return (id === 'pc_fp' || id === 'pc_ch_width') ? getActivePC(we) : we;
}

// Each reach's own color: a shade of blue for a primary channel, of green for a
// secondary one, by its position among reaches of its kind (see MAP_COLOR_ROLES).
function pcChannelColor(we, pcId) {
  var pc = (we.primaryChannels||[]).filter(function(c){ return c.id === pcId; })[0];
  var kind = channelKind(pc);
  var idx = Math.max(0, channelsOfKind(we, kind).indexOf(pc));
  return mapColor(kind + 'Reach' + (idx % REACH_COLOR_SLOTS + 1));
}

function newWEData() {
  var pc1 = newPrimaryChannel(1, 'primary');
  return {
    id: 'we-'+Date.now(),
    name: '',
    types: [],
    ppData: {},
    sowLayers: {},
    structures: {fps:[],scs:[]},
    channelReaches: [], // flat ordered list for channel structures (cms/mcs/css)
    inputVals: {},
    fpMulti: {grade:[], road:[], berm:[], revet:[], tailings:[], wood:[], pp_wetland:[], fp_wetland_enhance:[]}, // [{id, vol}] — id keys into sowLayers for the drawn geometry
    fpStructs: [],
    primaryChannels: [pc1], // designed reaches, primary and secondary: [{id, kind, name, flowType, sowLayers, inputVals, chuUnits, structures, structs, gravelPlacements, ppData, sowElev}]
    activePCId: pc1.id,
    ppChuUnits: [] // pre-project riffle/pool units — same shape as a primary channel's chuUnits, but reach-level (one set per work element, not per channel)
  };
}

// ── WE modal ──────────────────────────────────────────────────────────────
function openWEModal(editId) {
  weModalEditId = editId;
  var we = editId ? getWE(editId) : null;
  var dialog = document.getElementById('we-modal');
  dialog.heading = editId ? 'Edit work element' : 'New work element';
  var nameField = document.querySelector('#we-modal esa-text-field');
  if (nameField) nameField.value = we ? we.name : '';
  ['pc','fp','rr'].forEach(function(t) {
    var sel = we ? we.types.indexOf(t)>=0 : false;
    document.getElementById('chk-'+t).checked = sel;
    document.getElementById('opt-'+t).classList.toggle('selected', sel);
  });
  document.getElementById('we-modal-err').style.display = 'none';
  dialog.show();
  setTimeout(function(){if (nameField) nameField.focus();}, 50);
}

function closeWEModal() {
  document.getElementById('we-modal').close();
  // Restore focus to add button
  var btn = document.getElementById('add-we-btn');
  if (btn) btn.focus();
}

function toggleWEType(t) {
  var chk = document.getElementById('chk-'+t);
  chk.checked = !chk.checked;
  document.getElementById('opt-'+t).classList.toggle('selected', chk.checked);
}

function saveWEModal() {
  var nameField = document.querySelector('#we-modal esa-text-field');
  var name = (nameField ? nameField.value : '').trim();
  var types = ['pc','fp','rr'].filter(function(t){return document.getElementById('chk-'+t).checked;});
  if (!name || !types.length) { document.getElementById('we-modal-err').style.display='block'; return; }
  if (weModalEditId) {
    var we = getWE(weModalEditId);
    we.name = name; we.types = types;
    renderWEList();
    showActiveWELayers(); // refresh label with new name
    if (wizardMode && wizardStep === 0) {
      var vis = getVisibleSteps();
      var perimIdx = 0;
      vis.forEach(function(s,i){ if(s.id==='perimeter') perimIdx=i; });
      wizardStep = perimIdx;
      renderWizardStep(); wizardAutoActivate();
    } else if (wizardMode) renderWizardStep();
    if (activeWEId === weModalEditId) renderWorkSide();
  } else {
    var we2 = newWEData(); we2.name = name; we2.types = types;
    workElements.push(we2);
    wizardStep = 0; // always start at step 1 for a new work element
    renderWEList();
    setActiveWE(we2.id);
  }
  closeWEModal();
}

// Skips the WE settings modal entirely — auto-creates a single work element with
// all 3 types on and a placeholder name, since the WE selector/settings UI is
// hidden for now (see the commented-out toolbar block and this call site).
function createDefaultWE() {
  var we = newWEData();
  we.name = 'Work Element 1';
  we.types = ['pc','fp','rr'];
  workElements.push(we);
  wizardStep = 0;
  renderWEList();
  setActiveWE(we.id);
}

// ── WE list ───────────────────────────────────────────────────────────────
function renderWEList() {
  var el = document.getElementById('we-list');
  if (el) {
    if (!workElements.length) { el.innerHTML='<div class="we-empty">No work elements yet.<br/>Click + add to begin.</div>'; }
    else {
      el.innerHTML = '';
      workElements.forEach(function(we, i) {
        var div = document.createElement('div');
        div.className = 'we-item' + (we.id===activeWEId?' active':'');
        div.onclick = function(e) { if(e.target.classList.contains('we-item-gear')||e.target.classList.contains('we-item-del'))return; setActiveWE(we.id); };
        var chips = we.types.map(function(t){
          return '<span class="we-type-chip" style="background:'+TYPE_COLORS[t]+'">'+{pc:'PC',fp:'FP',rr:'RR'}[t]+'</span>';
        }).join('');
        div.innerHTML = '<div class="we-item-head"><span class="we-item-num">WE '+(i+1)+'</span><span class="we-item-name">'+we.name+'</span><span class="we-item-gear" onclick="openWEModal(\''+we.id+'\')">&#9881;</span><span class="we-item-del" title="Delete work element" onclick="deleteWE(\''+we.id+'\')">&#10005;</span></div><div class="we-item-types">'+chips+'</div>';
        el.appendChild(div);
      });
    }
  }
  renderWEDropdown();
}

function renderWEDropdown() {
  var sel = document.getElementById('msow-we-dropdown');
  var editBtn = document.getElementById('we-edit-btn');
  var delBtn  = document.getElementById('we-delete-btn');
  var hasActive = !!activeWEId;

  if (sel) {
    if (!workElements.length) {
      sel.innerHTML = '<option value="">— No work elements yet —</option>';
      sel.disabled = true;
    } else {
      sel.disabled = false;
      sel.innerHTML = workElements.map(function(we, i) {
        var typeLabels = we.types.map(function(t){ return {pc:'PC',fp:'FP',rr:'RR'}[t]; }).join('/');
        var label = 'WE ' + (i+1) + ': ' + we.name + (typeLabels ? ' ['+typeLabels+']' : '');
        return '<option value="'+we.id+'"'+(we.id===activeWEId?' selected':'')+'>'+label+'</option>';
      }).join('');
    }
  }

  if (editBtn) editBtn.disabled = !hasActive;
  if (delBtn)  delBtn.disabled  = !hasActive;
}

function selectWEFromDropdown(weId) {
  if (weId) setActiveWE(weId);
}

function deleteWE(id) {
  if (!confirm('Delete this work element and all its drawn features?')) return;
  var we = getWE(id); if (!we) return;
  if (we._labelMarker) map.removeLayer(we._labelMarker);
  allWELayers(we).forEach(function(l){ if(l&&l.remove) l.remove(); });
  workElements = workElements.filter(function(w){ return w.id !== id; });
  if (activeWEId === id) {
    activeWEId = workElements.length ? workElements[0].id : null;
  }
  renderWEList();
  if (activeWEId) {
    setActiveWE(activeWEId);
  } else {
    document.getElementById('sidebar-empty').style.display = 'flex';
    document.getElementById('inner-tabbar').style.display = 'none';
    document.getElementById('pp-side').innerHTML = '';
    document.getElementById('work-side').innerHTML = '';
  }
  renderLegend();
}

function setActiveWE(id) {
  // dim all layers of previous WE
  dimAllLayers();
  activeWEId = id;
  renderWEList();
  // show active WE layers at full opacity
  showActiveWELayers();
  if (activeInnerTab === 'work') {
    workElements.forEach(function(w){ setPPLayerVisibility(w, false); });
  }
  document.getElementById('sidebar-empty').style.display = 'none';
  document.getElementById('inner-tabbar').style.display = 'flex';
  showInnerTab(activeInnerTab);
  renderLegend();
  setTimeout(function(){map.invalidateSize();}, 50);
}

function dimAllLayers() {
  workElements.forEach(function(we) {
    allWELayers(we).forEach(function(l) { if(l&&l.setStyle) l.setStyle({opacity:.25,fillOpacity:.07}); else if(l&&l.setOpacity) l.setOpacity(.25); });
  });
}

var ppLayersVisible = true;

function setPPLayersVisible(show) {
  ppLayersVisible = show;
  // (The old "Hide pre-project" button is gone: the legend's Pre-project checkbox does this now.)
  var we = getActiveWE(); if (!we) return;
  var ALWAYS_VISIBLE_PP = {perimeter:1, pc_fp:1};
  PP_DEFS.forEach(function(m) {
    if (m.wizardOnly) return; // design-phase reach widths: shown/hidden via shapeKinds()
    if (ALWAYS_VISIBLE_PP[m.id]) {
      // Always keep these layers visible regardless of pre-project toggle
      var pd = ppOwner(we,m.id).ppData[m.id];
      if (pd && pd.layer) {
        if (!map.hasLayer(pd.layer)) map.addLayer(pd.layer);
        if (m.id === 'perimeter') pd.layer.setStyle({opacity:1, fillOpacity:0, weight:2, dashArray:'8 5'});
        else pd.layer.setStyle({opacity:1});
      }
      return;
    }
    var d = ppOwner(we,m.id).ppData[m.id]; if (!d) return;
    function tog(layer) {
      if (!layer) return;
      if (show && !map.hasLayer(layer)) map.addLayer(layer);
      else if (!show && map.hasLayer(layer)) map.removeLayer(layer);
    }
    tog(d.layer); tog(d.bufferLayer); tog(d.labelMarker);
    if (d._arrowMarkers) d._arrowMarkers.forEach(tog);
    if (d.lines) d.lines.forEach(function(l){ if(l) tog(l.layer); });
  });
  updatePPChuVisibility(we);
}

// we.ppChuUnits (pre-project pool/riffle) are a separate data structure from
// PP_DEFS, so the loop above never touched them — "Hide Pre-Project" removed the
// reach/channel/floodplain shapes but left every pre-project Pool/Riffle badge and
// polygon on the map regardless, which is exactly what made a copied-and-tweaked
// design reach unreadable against its own pre-project original. Shapes follow
// ppLayersVisible; labels additionally require labelsVisible, matching how
// setLabelsVisible already gates primary-channel (design-phase) CHU labels.
function updatePPChuVisibility(we) {
  we = we || getActiveWE(); if (!we) return;
  var showShapes = ppLayersVisible, showLabels = ppLayersVisible && labelsVisible;
  (we.ppChuUnits || []).forEach(function(u) {
    if (u.layer) { if (showShapes && !map.hasLayer(u.layer)) map.addLayer(u.layer); else if (!showShapes && map.hasLayer(u.layer)) map.removeLayer(u.layer); }
    if (u.labelMarker) { if (showLabels && !map.hasLayer(u.labelMarker)) map.addLayer(u.labelMarker); else if (!showLabels && map.hasLayer(u.labelMarker)) map.removeLayer(u.labelMarker); }
  });
}


// Existing Wetland Area shapes (drawn/auto-detected in the pp_wetland pre-project
// step) clutter the map through primary channel / floodplain work — hide them once
// the wizard moves past pre-project, and only show them again on the Wetland
// Enhancement step (fp_wetland_enhance), where the user needs to see the wetland
// extent to draw an enhancement polygon within it.
var WIZARD_STEP_ORDER_IDS = null;
function updateWetlandLayerVisibility(we, step) {
  if (!we) return;
  if (!WIZARD_STEP_ORDER_IDS) WIZARD_STEP_ORDER_IDS = WIZARD_STEPS.map(function(s){ return s.id; });
  var enhanceIdx = WIZARD_STEP_ORDER_IDS.indexOf('fp_wetland_enhance');
  var curIdx = step ? WIZARD_STEP_ORDER_IDS.indexOf(step.id) : -1;
  // 'buffers' (Review Areas) is crowded enough with channel/floodplain buffers —
  // hide the selected wetland shapes there too, even though it's still pre-project.
  var show = !step || (step.phase === 'pp' && step.id !== 'buffers') || (curIdx >= 0 && curIdx >= enhanceIdx);
  var items = (we.fpMulti && we.fpMulti['pp_wetland']) || [];
  items.forEach(function(item) {
    var d = we.sowLayers[item.id];
    if (!d) return;
    if (d.layer) { if (show && !map.hasLayer(d.layer)) map.addLayer(d.layer); else if (!show && map.hasLayer(d.layer)) map.removeLayer(d.layer); }
    if (d._labelMarker) { if (show && !map.hasLayer(d._labelMarker)) map.addLayer(d._labelMarker); else if (!show && map.hasLayer(d._labelMarker)) map.removeLayer(d._labelMarker); }
  });
}

// The floodplain polygon's green fill sits right behind the wetland step's NWI
// candidates/drawn areas and makes them hard to pick out — hide it just for that
// one step, restoring it afterward (unless the user has pre-project layers hidden
// entirely, in which case leave that alone).
function updateFpPolyVisibilityForStep(we, step) {
  if (!we) return;
  var d = we.ppData['fp_poly'];
  if (!d || !d.layer) return;
  var hide = !!(step && step.id === 'pp_wetland');
  if (hide) {
    if (map.hasLayer(d.layer)) { map.removeLayer(d.layer); d._hiddenForWetlandStep = true; }
  } else if (d._hiddenForWetlandStep) {
    d._hiddenForWetlandStep = false;
    if (ppLayersVisible && !map.hasLayer(d.layer)) map.addLayer(d.layer);
  }
}

var labelsVisible = true;

function setLabelsVisible(show) {
  labelsVisible = show;
  var btn = document.getElementById('label-toggle-btn');
  if (btn) btn.textContent = show ? 'Hide labels' : 'Show labels';
  workElements.forEach(function(we) {
    function tog(layer) {
      if (!layer) return;
      if (show && !map.hasLayer(layer)) map.addLayer(layer);
      else if (!show && map.hasLayer(layer)) map.removeLayer(layer);
    }
    tog(we._labelMarker);
    // Structure pins (floodplain/side-channel types live on the work element directly)
    Object.keys(we.structures||{}).forEach(function(t){
      (we.structures[t]||[]).forEach(function(s){ tog(s.marker); });
    });
    // Primary-channel CHU labels + structure pins (per channel)
    (we.primaryChannels||[]).forEach(function(pc){
      if (pc.chuUnits) pc.chuUnits.forEach(function(u){ tog(u.labelMarker); });
      Object.keys(pc.structures||{}).forEach(function(t){
        (pc.structures[t]||[]).forEach(function(s){ tog(s.marker); });
      });
    });
    // Pre-project Pool/Riffle labels (we.ppChuUnits) — separate from the
    // primary-channel CHU labels above; also gated by ppLayersVisible, so
    // re-derive both together rather than toggling just this one flag's effect.
    updatePPChuVisibility(we);
    enforceCHULabels(we);
  });
  applyShapeVisibility(); // labels of kinds hidden in the legend stay hidden
}

function toggleLabels() {
  setLabelsVisible(!labelsVisible);
}

function zoomToActiveWE() {
  var we = getActiveWE(); if (!we) return;
  // Prefer zooming to the drawn project boundary
  var perimD = we.ppData['perimeter'];
  if (perimD && perimD.layer) {
    try { map.fitBounds(perimD.layer.getBounds(), {padding:[30,30]}); return; } catch(e) {}
  }
  // Fall back to bounding box of all drawn features
  var bounds = null;
  function eb(layer) { try { var b=layer&&layer.getBounds&&layer.getBounds(); if(b&&b.isValid()) bounds=bounds?bounds.extend(b):b; } catch(e){} }
  PP_DEFS.forEach(function(m){ var d=ppOwner(we,m.id).ppData[m.id];if(!d)return; eb(d.layer); eb(d.bufferLayer); });
  Object.keys(we.sowLayers||{}).forEach(function(k){ if(we.sowLayers[k]&&we.sowLayers[k].layer) eb(we.sowLayers[k].layer); });
  (we.primaryChannels||[]).forEach(function(pc){
    Object.keys(pc.sowLayers||{}).forEach(function(k){ if(pc.sowLayers[k]&&pc.sowLayers[k].layer) eb(pc.sowLayers[k].layer); });
    if (pc.ppData['pc_fp']) eb(pc.ppData['pc_fp'].layer);
  });
  if (bounds && bounds.isValid()) map.fitBounds(bounds, {padding:[30,30]});
}

function showActiveWELayers() {
  var we = getActiveWE(); if (!we) return;
  workElements.forEach(function(w) {
    var isActive = w.id === activeWEId;
    allWELayers(w).forEach(function(l) {
      if (!l) return;
      if (l.setStyle) {
        l.setStyle({opacity:isActive?1:.25, fillOpacity:isActive?.2:.07});
      } else if (l.setOpacity) {
        l.setOpacity(isActive?1:.25);
      }
    });
    // Update WE name label marker
    updateWELabel(w, isActive);
  });
}

function updateWELabel(w, isActive) {
  if (w._labelMarker) { map.removeLayer(w._labelMarker); w._labelMarker = null; }
  // WE pill label hidden on the map for now — per request. Original logic below
  // preserved (just made unreachable) for easy restore.
  return;
  // eslint-disable-next-line no-unreachable
  if (!w.name) return;

  // Find bounding box of all drawn layers for this WE
  var bounds = null;
  function expandBounds(layer) {
    if (!layer) return;
    try {
      var b = layer.getBounds ? layer.getBounds() : null;
      if (b && b.isValid()) bounds = bounds ? bounds.extend(b) : b;
    } catch(e) {}
  }
  PP_DEFS.forEach(function(m) {
    var d = ppOwner(w,m.id).ppData[m.id]; if (!d) return;
    if (d.layer) expandBounds(d.layer);
    if (d.bufferLayer) expandBounds(d.bufferLayer);
    if (d.lines) d.lines.forEach(function(l){
      if (!l) return;
      if (l.layer) expandBounds(l.layer);
      else if (l.pts && l.pts.length) { try { var lb = L.polyline(l.pts).getBounds(); if(lb&&lb.isValid()) bounds = bounds ? bounds.extend(lb) : lb; } catch(e){} }
    });
  });
  Object.keys(w.sowLayers||{}).forEach(function(k){ if(w.sowLayers[k]&&w.sowLayers[k].layer) expandBounds(w.sowLayers[k].layer); });
  (w.primaryChannels||[]).forEach(function(pc){
    Object.keys(pc.sowLayers||{}).forEach(function(k){ if(pc.sowLayers[k]&&pc.sowLayers[k].layer) expandBounds(pc.sowLayers[k].layer); });
    if (pc.ppData['pc_fp'] && pc.ppData['pc_fp'].layer) expandBounds(pc.ppData['pc_fp'].layer);
  });

  if (!bounds || !bounds.isValid()) return;
  var pos = bounds.getCenter();

  var weNum = workElements.indexOf(w) + 1;
  var labelText = 'WE ' + weNum + ': ' + w.name;
  var opacity = isActive ? 1 : 0.6;
  var bg = isActive ? '#1a7abf' : '#445566';
  var icon = L.divIcon({
    className: '',
    iconSize: null,
    iconAnchor: null,
    html: '<div style="background:'+bg+';color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:12px;border:2px solid rgba(255,255,255,0.7);white-space:nowrap;box-shadow:0 1px 5px rgba(0,0,0,.5);pointer-events:none;transform:translate(-50%,-50%);opacity:'+opacity+'">'+labelText+'</div>'
  });
  w._labelMarker = L.marker(pos, {icon:icon, interactive:false, zIndexOffset:200});
  if (labelsVisible) w._labelMarker.addTo(map);
}

function allWELayers(we) {
  var out = [];
  Object.keys(we.sowLayers).forEach(function(k){
    var sl = we.sowLayers[k]; if (!sl) return;
    if (sl.layer) out.push(sl.layer);
    if (sl._labelMarker) out.push(sl._labelMarker);
    if (sl._arrowMarkers) sl._arrowMarkers.forEach(function(m){ if(m) out.push(m); });
  });
  PP_DEFS.forEach(function(m){ var d=ppOwner(we,m.id).ppData[m.id]; if(!d)return; if(d.layer)out.push(d.layer); if(d.bufferLayer)out.push(d.bufferLayer); if(d.labelMarker)out.push(d.labelMarker); if(d.lines)d.lines.forEach(function(l){if(l&&l.layer)out.push(l.layer);}); });
  Object.keys(we.structures).forEach(function(t){ we.structures[t].forEach(function(s){if(s.marker)out.push(s.marker);}); });
  // Every reach's own line/area/width/floodplain/structure/CHU/gravel layers.
  (we.primaryChannels||[]).forEach(function(pc){
    reachLayers(pc).forEach(function(l){ if (out.indexOf(l) < 0) out.push(l); });
  });
  return out;
}

// ── Inner tab ─────────────────────────────────────────────────────────────
function showInnerTab(t) {
  activeInnerTab = t;
  var tabbar = document.getElementById('inner-tabbar');
  if (tabbar) tabbar.activeIndex = (t === 'pp') ? 0 : 1;
  var ppEl  = document.getElementById('pp-side');
  var wkEl  = document.getElementById('work-side');
  if (t === 'pp') {
    ppEl.style.display = 'flex'; ppEl.style.flexDirection = 'column'; ppEl.style.flex = '1'; ppEl.style.overflow = 'hidden';
    wkEl.style.display = 'none';
    buildPPSide();
    workElements.forEach(function(w){ setPPLayerVisibility(w, true); });
  } else {
    ppEl.style.display = 'none';
    wkEl.style.display = 'flex'; wkEl.style.flexDirection = 'column'; wkEl.style.flex = '1'; wkEl.style.overflow = 'hidden';
    renderWorkSide();
    // In the wizard the legend's shape picker decides whether pre-project shapes
    // show. Fading them to opacity 0 here left them "on the map" but invisible, so
    // a ticked Stream reach showed only its arrows after any design step.
    workElements.forEach(function(w){ setPPLayerVisibility(w, !!wizardMode); });
  }
}

// Show or hide PP layers. When hiding, keep area_ch visible as map context.
function setPPLayerVisibility(we, show) {
  PP_DEFS.forEach(function(m) {
    var d = ppOwner(we,m.id).ppData[m.id]; if (!d) return;
    var keepVisible = ((m.id === 'area_ch') && (we.id === activeWEId))
      || m.id === 'perimeter' || m.id === 'pc_fp';
    // Perimeter always shows dotted outline; floodplain polygons stay visible as design reference
    var opacity     = (show || keepVisible) ? 1 : 0;
    var fillOpacity = (m.id==='perimeter') ? 0 : show ? 0.18 : keepVisible ? 0.15 : 0;
    function applyLayer(l) {
      if (!l) return;
      if (l.setStyle) l.setStyle({opacity: opacity, fillOpacity: fillOpacity});
      else if (l.setOpacity) l.setOpacity(opacity);
    }
    if (d.layer) applyLayer(d.layer);
    if (d.bufferLayer) applyLayer(d.bufferLayer);
    if (d.lines) d.lines.forEach(function(ln){ if(ln&&ln.layer) applyLayer(ln.layer); });
    // reach direction arrows
    if (m.id==='reach_len') setFlowArrowOpacity(d, opacity);
    // hide/show fp_left and fp_right label markers
    if (d.labelMarker) d.labelMarker.setOpacity(show ? 1 : 0);
  });
}

// ── PP side ───────────────────────────────────────────────────────────────
// ── Guided workflow: step indicators + smart hints ───────────────────────
var PP_STEPS = [
  { id:'perimeter', label:'Perimeter',
    check: function(we){ return !!(we.ppData['perimeter']&&we.ppData['perimeter'].layer); },
    hint: 'Start by drawing your <b>Project perimeter</b> polygon on the map.' },
  { id:'reach_len', label:'Reach',
    check: function(we){ return !!(we.ppData['reach_len']&&we.ppData['reach_len'].layer); },
    hint: 'Draw or auto-detect the <b>Reach length</b> — the stream centerline within your project.' },
  { id:'widths', label:'Widths',
    check: function(we){
      var ch=we.ppData['ch_width'], fp=we.ppData['fp_width'];
      return !!(ch&&ch.lines&&ch.lines.length&&fp&&fp.lines&&fp.lines.length);
    },
    hint: 'Measure at least one <b>Channel width</b> and one <b>Floodplain width</b> cross-section.' },
  { id:'buffers', label:'Buffers',
    check: function(we){
      var ch=we.ppData['area_ch'], fp=we.ppData['area_fp'];
      return !!((ch&&(ch.layer||ch.bufferLayer))&&(fp&&(fp.layer||fp.bufferLayer)));
    },
    hint: 'Channel and floodplain buffers auto-calculate from widths. Verify they look correct — edit if needed.' },
  { id:'fp_split', label:'L/R Split',
    check: function(we){ return !!(we.ppData['area_fp']&&we.ppData['area_fp'].fpSplit); },
    hint: 'Split the floodplain into <b>Left / Right</b> using the button under total active floodplain area.' },
  { id:'chu', label:'CHUs',
    check: function(we){ return !!(getActivePC(we).chuUnits&&getActivePC(we).chuUnits.length>1); },
    hint: 'Go to <b>Habitat work</b> tab and split the channel into riffles, pools, glides, and runs using the split line tool.' }
];

function updatePPSteps() {
  var stepsEl = document.getElementById('pp-steps');
  var hintEl  = document.getElementById('pp-hint');
  if (!stepsEl || !hintEl) return;
  var we = getActiveWE(); if (!we) return;

  // First incomplete step index
  var currentIdx = -1;
  PP_STEPS.forEach(function(s, i) { if (currentIdx===-1 && !s.check(we)) currentIdx=i; });

  // Build step pills
  stepsEl.innerHTML = '';
  PP_STEPS.forEach(function(s, i) {
    var done = s.check(we), isCurrent = (i===currentIdx);
    var pill = document.createElement('div');
    pill.style.cssText = 'display:flex;align-items:center;gap:3px;padding:3px 7px;border-radius:10px;font-size:11px;font-weight:600;white-space:nowrap;flex-shrink:0;cursor:default;' +
      (done      ? 'background:#f3f7fc;color:#0f6849;border:1px solid #dcdcdc;' :
       isCurrent ? 'background:#f3f7fc;color:#525252;border:1px solid #dcdcdc;' :
                   'background:#efefef;color:#7c7c7c;border:1px solid #efefef;');
    pill.innerHTML = (done?'&#10003; ':isCurrent?'&#9654; ':'')+(i+1)+'. '+s.label;
    stepsEl.appendChild(pill);
    if (i < PP_STEPS.length-1) {
      var sep = document.createElement('div');
      sep.style.cssText = 'color:#dcdcdc;font-size:11px;flex-shrink:0;align-self:center';
      sep.textContent = '›';
      stepsEl.appendChild(sep);
    }
  });

  // Smart hint
  if (currentIdx >= 0) {
    hintEl.innerHTML = '<div style="background:#f3f7fc;border-left:3px solid #2770b2;padding:5px 8px;border-radius:0 4px 4px 0;font-size:11px;color:#2770b2;line-height:1.5">&#8594; '+PP_STEPS[currentIdx].hint+'</div>';
  } else {
    hintEl.innerHTML = '<div style="background:#f3f7fc;border-left:3px solid #1e5386;padding:5px 8px;border-radius:0 4px 4px 0;font-size:11px;color:#0f6849;line-height:1.5">&#10003; All pre-project steps complete!</div>';
  }
}

function buildPPSide() {
  var we = getActiveWE(); if (!we) return;
  var ppEl = document.getElementById('pp-side');
  ppEl.innerHTML =
    '<div class="pp-progress">' +
      '<div class="sbt"><span class="sbt-dot"></span>Pre-project conditions</div>' +
      '<div class="pp-prog-row"><div class="pp-prog-wrap"><div class="pp-prog-bar" id="pp-prog" style="width:0%"></div></div><span class="pp-prog-pct" id="pp-prog-pct">0%</span></div>' +
      '<div style="font-size:10px;color:var(--msow-muted-text,#8aaccc);margin-top:4px">Hover to highlight. Click row to zoom.</div>' +
    '</div>' +
    '<div id="pp-metrics-list"></div>';
  buildPPMetricsList();
  updatePPSteps();
}

function buildPPMetricsList() {
  var listEl = document.getElementById('pp-metrics-list');
  PP_DEFS.forEach(function(m) {
    if (m.wizardOnly) return;
    var row = document.createElement('div');
    row.id = 'pm-row-'+m.id;
    listEl.appendChild(row);
    renderPMRow(m);
  });
  updatePPProgress();
}

function renderPMRow(m) {
  var row = document.getElementById('pm-row-'+m.id); if (!row) return;
  var we = getActiveWE(); if (!we) return;
  var d = ppOwner(we,m.id).ppData[m.id] || {};
  var isDrawing = ppDrawing && ppDrawing.metricId===m.id && ppDrawing.weId===activeWEId;
  var isDone = pmIsDone(we, m);
  row.className = 'pm-row'+(isDrawing?' active-draw':isDone?' complete':'');
  var h = '<div class="pm-head"><span class="pm-label">'+m.label+'</span></div><div class="pm-desc">'+m.desc+'</div>';
  if (m.method==='entered') {
    var val = d.value||'';
    if (m.inputType==='select') {
      h+='<esa-select class="pm-input" size="sm" onchange="ppSetVal(\''+m.id+'\',this.value)"></esa-select>';
    } else {
      h+='<esa-text-field type="'+m.inputType+'" class="pm-input" value="'+(val||'')+'" placeholder="Enter value..." size="sm" onchange="ppSetVal(\''+m.id+'\',this.value)"></esa-text-field>';
    }
    if (val) h+='<span class="pm-result">&#10003; '+val+'</span>';
  } else if (m.method==='measured') {
    // ── Prerequisite guard ────────────────────────────────────────────────
    var hasReach = !!(we.ppData['reach_len'] && we.ppData['reach_len'].layer);
    var hasChArea = !!(we.ppData['area_ch'] && (we.ppData['area_ch'].layer || we.ppData['area_ch'].bufferLayer));
    var prereqMsg = null;
    if ((m.id==='ch_width') && !hasReach) {
      prereqMsg = '&#128207; Draw your reach line first before measuring channel widths.';
    } else if ((m.id==='fp_left' || m.id==='fp_right') && !hasReach) {
      prereqMsg = '&#128207; Draw your reach line first before drawing floodplain boundaries.';
    } else if ((m.id==='fp_left' || m.id==='fp_right') && !hasChArea) {
      prereqMsg = '&#128207; Measure channel widths first — the channel area is needed to auto-complete the floodplain polygon.';
    }
    if (prereqMsg) {
      h += '<div class="pm-meas-row"><span class="pm-waiting">'+prereqMsg+'</span></div>';
    } else
    if (m.multi>0) {
      for (var i=0;i<m.multi;i++) {
        var lines=d.lines||[],ln=lines[i];
        var bc='pm-draw-btn'+(isDrawing&&ppDrawing.idx===i?' active':'');
        var res=ln?'<span class="pm-result">'+Math.round(ln.lengthM*3.28084).toLocaleString()+' ft <span class="pm-redraw" onclick="clearPPLine(\''+m.id+'\','+i+')">redo</span></span>':'<span class="pm-not-drawn">not drawn</span>';
        h+='<div class="pm-meas-row"><button class="'+bc+'" onclick="startPPDraw(\''+m.id+'\','+i+')">&#128207; Meas. '+(i+1)+'</button>'+res+'</div>';
        if (ln) {
          h+='<div class="pm-meas-row" style="gap:6px"><label style="font-size:11px;color:var(--color-text-muted);white-space:nowrap">Bank ht (ft):</label>';
          h+='<input type="number" min="0" step="0.1" value="'+(ln.bankHt||'')+'" placeholder="0.0" style="width:70px;border:1px solid var(--color-border);border-radius:3px;padding:2px 5px;font-size:11px;font-family:var(--font-sans)" oninput="ppSetBankHt('+i+',this.value)"></div>';
        }
      }
      var avg=ppMultiAvgFt(we,m.id);
      h+='<div><span class="pm-result" style="min-width:110px;display:inline-block">'+(avg!==null?'Avg: '+Math.round(avg).toLocaleString()+' ft':'Avg: —')+'</span></div>';
    } else {
      var bl = m.geo==='polygon' ? '&#9646; Draw polygon'
             : m.id==='fp_left'  ? '&#128207; Draw left edge'
             : m.id==='fp_right' ? '&#128207; Draw right edge'
             : '&#128207; Draw line';
      var bc2='pm-draw-btn'+(isDrawing?' active':'');
      var isEditing = lineEditing && lineEditing.type==='pp' && lineEditing.id===m.id;
      // special handling for area_ch: may have buffer estimate
      if (m.id==='area_ch') {
        var bufId = m.id;
        var isEditingPoly = lineEditing && lineEditing.type==='pp-poly' && lineEditing.id===bufId;
        var hasUserPoly = d.layer && d.userDrawn;
        var hasBuffer = d.bufferLayer && d.valueM && !hasUserPoly;
        var srcNote = 'from reach &times; avg channel width';
        var vs = hasUserPoly ? (d.valueM*0.000247105).toFixed(2)+' acres (digitized)'
                 : hasBuffer ? (d.valueM*0.000247105).toFixed(2)+' acres (estimated)'
                 : null;
        var editLink = (hasUserPoly || hasBuffer) ? ' <span class="pm-redraw" onclick="startPolyEdit(\''+bufId+'\')">'+(isEditingPoly?'editing…':'edit')+'</span>' : '';
        var redoBtn2 = hasUserPoly ? ' <span class="pm-redraw" onclick="clearPPGeom(\''+bufId+'\')">redo</span>' : '';
        var drawnResult = hasUserPoly ? '<span class="pm-result">&#10003; '+vs+editLink+redoBtn2+'</span>' : '';
        var estResult = hasBuffer ? '<div style="margin-top:3px"><span class="pm-result" style="background:#e8f4fd;border-color:#7ab8df;color:#1a5a8c">~ '+vs+'</span><span style="font-size:10px;color:var(--msow-helper-text,#7a96b0);margin-left:5px">'+srcNote+'</span>'+editLink+'</div>' : '';
        var drawPrompt = !hasUserPoly ? '<div class="pm-meas-row" style="margin-top:4px"><button class="'+bc2+'" onclick="startPPDraw(\''+bufId+'\',0)" style="font-size:10px">&#9646; Draw from scratch</button></div>' : '';
        if (!vs) {
          h += '<div class="pm-meas-row"><button class="'+bc2+'" onclick="startPPDraw(\''+bufId+'\',0)">&#9646; Draw polygon</button><span class="pm-not-drawn" style="margin-left:6px">or draw reach length &amp; channel width</span></div>';
        } else {
          h += drawnResult + estResult + drawPrompt;
        }
      } else {
        var vs2=(d.layer||(d._pts&&d.valueM))?(m.geo==='line'?Math.round((d.valueM||0)*3.28084).toLocaleString()+' ft':((d.valueM||0)*0.000247105).toFixed(2)+' acres'):null;
        // fp_left/fp_right are lines that produce polygons — show acres
        if ((m.id==='fp_left'||m.id==='fp_right') && d.layer && d.valueM) {
          vs2 = ((d.valueM||0)*0.000247105).toFixed(2)+' acres';
        }
        var editBtn = (vs2 && m.geo==='line') ? ' <span class="pm-redraw" onclick="startLineEdit(\'pp\',\''+m.id+'\')">'+(isEditing?'editing…':'edit')+'</span>' : '';
        var redoBtn = vs2 ? ' <span class="pm-redraw" onclick="clearPPGeom(\''+m.id+'\')">redo</span>' : '';
        if (m.id === 'reach_len') {
          h+='<div class="pm-meas-row"><button class="'+bc2+'" onclick="startPPDraw(\'reach_len\',0)">&#128207; Draw line</button>';
          h+='<button class="pm-draw-btn'+(d._autoDetecting?' active':'')+'" onclick="startReachAutoDetect()">&#127760; Auto-detect</button>';
          h+=(vs2?'<span class="pm-result">&#10003; '+vs2+editBtn+redoBtn+'</span>':'<span class="pm-not-drawn">not drawn</span>')+'</div>';
          // Pre-trim step panel
          if (d._preTrim && !vs2) {
            var ext = d._preTrimExtending;
            h += '<div style="background:#f3f7fc;border-radius:4px;padding:8px;margin-top:6px;border:1px solid #dcdcdc">';
            h += '<div style="font-size:11px;color:#0f6849;margin-bottom:6px">&#10003; Stream selected — extend if needed, then pick your endpoints.</div>';
            h += '<div style="display:flex;gap:6px;flex-wrap:wrap">';
            h += '<button class="pm-draw-btn'+(ext?' active':'')+'" onclick="'+(ext?'cancelPreTrimExtend()':'startPreTrimExtend()')+'">&#8633; '+(ext?'Cancel extend':'Add more stream')+'</button>';
            h += '<button class="pm-draw-btn" onclick="proceedToTrim()">&#9135; Pick endpoints</button>';
            h += '<button class="pm-draw-btn" onclick="redetectReach()" title="Wrong stream highlighted? Click to try again">&#127760; Re-detect</button>';
            h += '<button class="pm-draw-btn" style="background:#ef4444" onclick="cancelPreTrimStep()">&#10005; Cancel</button>';
            h += '</div></div>';
          }
          if (vs2) {
            h+='<div style="margin-top:4px"><button class="pm-draw-btn'+(d._extendMode?' active':'')+'" onclick="'+(d._extendMode?'cancelReachExtend()':'startReachExtend()')+'">&#8633; '+(d._extendMode?'Cancel extend':'Extend reach')+'</button>';
            if (d._extendMode) h+='<span style="font-size:11px;color:#c07820;margin-left:8px">Click a stream to append it</span>';
            h+='</div>';
          }
          if (d._autoDetecting) h+='<div style="font-size:11px;color:#2770b2;margin-top:3px">Click on a stream on the map to detect it</div>';
          if (d._autoResults && d._autoResults.length && !vs2 && !d._preTrim) {
            var displayR = d._displayResults || d._autoResults;
            h+='<div id="reach-auto-results" style="margin-top:4px;display:flex;flex-direction:column;gap:3px">';
            displayR.forEach(function(r,i){
              var fullIdx = d._autoResults.indexOf(r);
              if (fullIdx < 0) fullIdx = i;
              h+='<div style="display:flex;align-items:center;gap:6px;background:#f3f7fc;border:1px solid #dcdcdc;padding:4px 7px;border-radius:3px;font-size:11px">';
              h+='<span style="color:#3d3d3d;flex:1">'+r.name+'</span>';
              h+='<button class="pm-draw-btn" onclick="acceptAutoReach('+fullIdx+')">Use this</button>';
              h+='</div>';
            });
            h+='</div>';
          }
        } else {
          var isEditingPoly2 = lineEditing && lineEditing.type==='pp-poly' && lineEditing.id===m.id;
          var polyEditBtn = (vs2 && m.geo==='polygon') ? ' <span class="pm-redraw" onclick="startPolyEdit(\''+m.id+'\')">'+(isEditingPoly2?'editing…':'edit')+'</span>' : '';
          h+='<div class="pm-meas-row"><button class="'+bc2+'" onclick="startPPDraw(\''+m.id+'\',0)">'+bl+'</button>'+(vs2?'<span class="pm-result">&#10003; '+vs2+(m.geo==='line'?editBtn:polyEditBtn)+redoBtn+'</span>':'<span class="pm-not-drawn">not drawn</span>')+'</div>';
        }
      }
    }
  } else if (m.method === 'auto') {
    var autoVal = (d && d.valueM) ? (d.valueM*0.000247105).toFixed(2)+' acres' : null;
    if (autoVal) {
      h += '<span class="pm-result">&#10003; '+autoVal+'</span>';
      h += '<div style="font-size:10px;color:var(--msow-helper-text,#7a96b0);margin-top:2px">Auto-calculated from floodplain split</div>';
    } else {
      h += '<span class="pm-waiting">Split total floodplain area to calculate</span>';
    }
  } else {
    var res2=ppCalc(we,m.id);
    if (m.id === 'avg_slope') {
      // Special rendering: show elevation profile chart + auto-fetch button
      if (res2 !== null) {
        h += '<span class="pm-result">'+parseFloat(res2).toFixed(2)+'°</span>';
        h += '<button class="pm-draw-btn" style="font-size:10px;margin-left:6px" onclick="fetchElevationProfile(getActiveWE())">&#8635; Refresh</button>';
      } else {
        h += '<span class="pm-waiting">';
        var sd = we.ppData['avg_slope']||{};
        if (sd._elevLoading) h += 'Fetching from USGS…';
        else if (sd._elevError) h += sd._elevError;
        else h += 'Draw a reach line to auto-calculate';
        h += '</span>';
      }
      h += buildElevChartHTML(we.id);
    } else if (m.id === 'fp_width') {
      if (res2 !== null) {
        h += '<span class="pm-result">'+Math.round(res2*3.28084)+' ft</span>';
        h += '<span style="font-size:10px;color:var(--msow-helper-text,#7a96b0);margin-left:5px">total area ÷ reach length</span>';
      } else {
        h += '<span class="pm-waiting">Draw floodplain polygons and reach length to calculate</span>';
      }
    } else if (m.id === 'bank_ht') {
      if (res2 !== null) {
        h += '<span class="pm-result">'+res2.toFixed(1)+' ft (avg)</span>';
      } else {
        h += '<span class="pm-waiting">Enter bank height with each channel width measurement</span>';
      }
    } else if (m.id === 'area_fp') {
      // Show total as acres (left + right), with swap button
      if (res2 !== null) {
        var fpAcres = (res2 * 0.000247105).toFixed(2);
        h += '<span class="pm-result">'+fpAcres+' acres</span>';
        h += '<span style="font-size:10px;color:var(--msow-helper-text,#7a96b0);margin-left:5px">Left + Right</span>';
      } else {
        h += '<span class="pm-waiting">Draw left and/or right floodplain polygons</span>';
      }
      // Swap button
      var hasLeft = we.ppData['fp_left'] && we.ppData['fp_left'].layer;
      var hasRight = we.ppData['fp_right'] && we.ppData['fp_right'].layer;
      if (hasLeft || hasRight) {
        h += '<div style="margin-top:5px"><button class="pm-draw-btn" style="font-size:10px;background:transparent;border-color:var(--color-border-strong);color:var(--color-text-secondary)" onclick="swapFpLeftRight()">&#8646; Swap left / right</button></div>';
      }
    } else {
      // Generic calc display — valley_len (metres→feet) and sinuosity (dimensionless ratio)
      if (res2 !== null) {
        var display = m.id === 'valley_len' ? Math.round(res2 * 3.28084).toLocaleString() + ' ft' : String(res2);
        h += '<span class="pm-result">&#10003; ' + display + '</span>';
      } else {
        h += '<span class="pm-waiting">Draw a reach line to auto-calculate</span>';
      }
    }
  }
  row.innerHTML=h;
  if (m.method==='entered' && m.inputType==='select') {
    var pmSel = row.querySelector('esa-select.pm-input');
    if (pmSel) {
      pmSel.options = (m.opts||[]).map(function(o){ return {label:o, value:o}; });
      pmSel.value = d.value||'';
    }
  }
  // Draw elevation chart immediately after DOM update (canvas exists now)
  if (m.id === 'avg_slope') {
    var sd2 = we.ppData['avg_slope'] || {};
    if (sd2._elevProfile) {
      drawElevChart('elev-chart-'+we.id, sd2._elevProfile);
    }
  }
  row.onmouseenter=function(){highlightPP(m.id);};
  row.onmouseleave=function(){unhighlightPP();};
  row.onclick=function(e){var tag=e.target.tagName.toUpperCase();if(tag==='BUTTON'||tag==='INPUT'||tag==='SELECT')return;zoomToPP(m.id);};
}

function pmIsDone(we,m) {
  var d=ppOwner(we,m.id).ppData[m.id]||{};
  if(m.method==='entered'){
    // select fields always have a valid value — check if user has interacted or if it's a select type
    if(m.inputType==='select') return !!d.value;
    return !!d.value;
  }
  if(m.method==='calc')return ppCalc(we,m.id)!==null;
  if(m.method==='auto'){var da=ppOwner(we,m.id).ppData[m.id]||{};return !!(da.valueM&&da.layer);}
  if(m.method==='measured'){
    if(m.id==='area_ch'){var d2=we.ppData[m.id]||{};return !!(d2.userDrawn&&d2.layer)||(!!d2.bufferLayer&&!!d2.valueM);}
    if(m.id==='area_fp'){return ppCalc(we,'area_fp')!==null;}
    if(m.multi>0){var lines=d.lines||[];return lines.filter(function(l){return l&&l.lengthM;}).length===m.multi;}
    return !!(d.layer || (d.valueM && d._pts));
  }
  return false;
}

function ppSetBankHt(idx, val) {
  var we = getActiveWE(); if (!we) return;
  if (!we.ppData['ch_width'] || !we.ppData['ch_width'].lines) return;
  var line = we.ppData['ch_width'].lines[idx]; if (!line) return;
  line.bankHt = parseFloat(val) || null;
  rerenderCalcs();
  // No wizardRefreshIfActive() here: nothing in the ch_width wizard step's markup
  // depends on bankHt, and the debounced refresh it schedules can land mid-mousedown
  // on whatever the user clicks next (e.g. the following measurement's "draw" button),
  // detaching that button before mouseup fires and swallowing the click.
}

function ppCalc(we,id) {
  if(id==='bank_ht'){
    var cw = we.ppData['ch_width'];
    if(!cw || !cw.lines) return null;
    var heights = cw.lines.filter(function(l){ return l && l.bankHt; }).map(function(l){ return l.bankHt; });
    return heights.length ? heights.reduce(function(a,b){return a+b;},0)/heights.length : null;
  }
  if(id==='valley_len'){
    var rd=we.ppData['reach_len'];
    if(!rd||!rd.layer)return null;
    var pts=rd.layer.getLatLngs();
    if(pts.length&&Array.isArray(pts[0]))pts=pts[0];
    if(!pts||pts.length<2)return null;
    var p1=pts[0],p2=pts[pts.length-1];
    // Straight-line distance between first and last reach point in metres
    var R=6378137,toRad=function(d){return d*Math.PI/180;};
    var dLat=toRad(p2.lat-p1.lat);
    var dLng=toRad(p2.lng-p1.lng);
    var a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(toRad(p1.lat))*Math.cos(toRad(p2.lat))*Math.sin(dLng/2)*Math.sin(dLng/2);
    var distM=R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
    return distM;
  }
  if(id==='fp_width'){
    var fpM2=ppCalc(we,'area_fp');
    var reachM=we.ppData['reach_len']&&we.ppData['reach_len'].valueM;
    return (fpM2&&reachM)?(fpM2/reachM):null;
  }
  if(id==='area_fp'){
    var fpPoly=we.ppData['fp_poly'];
    if(fpPoly && typeof fpPoly.valueM==='number') return fpPoly.valueM;
    var leftD=we.ppData['fp_left'], rightD=we.ppData['fp_right'];
    var leftM2=(leftD&&leftD.layer&&leftD.valueM)?leftD.valueM:0;
    var rightM2=(rightD&&rightD.layer&&rightD.valueM)?rightD.valueM:0;
    return (leftM2||rightM2)?(leftM2+rightM2):null;
  }
  if(id==='avg_slope'){var sd=we.ppData['avg_slope'];return(sd&&sd._slopeDeg!==undefined)?sd._slopeDeg:null;}
  if(id==='sinuosity'){var rl=ppLenFt(we,'reach_len'),vl=ppCalcFt(we,'valley_len');return(rl&&vl&&vl>0)?(rl/vl).toFixed(2):null;}
  return null;
}

function ppCalcFt(we,id){var v=ppCalc(we,id);return v?v*3.28084:null;}

// Core cross-sectional width calculation: given a reach layer and polygon points, returns
// the width (metres) of the polygon perpendicular to the reach at arc-length parameter t.
function calcCrossWidthCore(reachLayer, fpPts, t) {
  var rPts = reachLayer.getLatLngs();
  if (rPts.length && Array.isArray(rPts[0])) rPts = rPts[0];
  if (!rPts || rPts.length < 2) return null;
  var totalLen = 0, segLens = [];
  for (var i = 0; i < rPts.length - 1; i++) { var sl = geoLen([rPts[i],rPts[i+1]]); segLens.push(sl); totalLen += sl; }
  if (totalLen === 0) return null;
  var target = totalLen * t, cum = 0, pt = null, segA = null, segB = null;
  for (var j = 0; j < segLens.length; j++) {
    if (cum + segLens[j] >= target || j === segLens.length - 1) {
      var frac = segLens[j] > 0 ? Math.min(1, (target - cum) / segLens[j]) : 0;
      pt = {lat: rPts[j].lat + frac*(rPts[j+1].lat-rPts[j].lat), lng: rPts[j].lng + frac*(rPts[j+1].lng-rPts[j].lng)};
      segA = rPts[j]; segB = rPts[j+1]; break;
    }
    cum += segLens[j];
  }
  if (!pt) return null;
  var midLat = (segA.lat+segB.lat)/2;
  var cosLat = Math.cos(midLat*Math.PI/180);
  var dLat = segB.lat-segA.lat, dLng = (segB.lng-segA.lng)*cosLat;
  var sLen = Math.sqrt(dLat*dLat+dLng*dLng); if (sLen < 1e-10) return null;
  var pLat = -dLng/sLen, pLng = dLat/sLen/cosLat;
  // The perpendicular line through `pt` is infinite, so if fpPts no longer
  // corresponds to the reach here (floodplain drawn before the reach was later
  // edited/extended), a crossing from an unrelated part of the polygon could be
  // taken as "the floodplain edge". That's ruled out by requiring `pt` to be inside
  // the polygon: then the nearest crossing on each side (below) always bounds the
  // stretch of floodplain `pt` is in, however wide (even-odd, so this holds for
  // concave shapes too).
  //
  // This replaced a 1,000 m cap on each half-width, which wrongly blanked real
  // widths: across a tight meander the perpendicular runs through the inside of the
  // bend, so one floodplain edge was legitimately >1 km away and got dropped — a
  // floodplain covering 99% of its channel showed "—" from 25% to 75% of the reach.
  if (!ptOnOrInsidePoly(L.latLng(pt.lat, pt.lng), fpPts)) return null;
  var hits = [];
  var n = fpPts.length;
  for (var k = 0; k < n; k++) {
    var A = fpPts[k], B = fpPts[(k+1)%n];
    var edgeLat = B.lat-A.lat, edgeLng = B.lng-A.lng;
    var cross = pLat*edgeLng - pLng*edgeLat;
    if (Math.abs(cross) < 1e-14) continue;
    var s = ((A.lat-pt.lat)*edgeLng - (A.lng-pt.lng)*edgeLat) / cross;
    var u = ((A.lat-pt.lat)*pLng    - (A.lng-pt.lng)*pLat)    / cross;
    if (u >= 0 && u <= 1) hits.push(s);
  }
  if (hits.length < 2) return null;
  hits.sort(function(a,b){return a-b;});
  var neg = null, pos = null;
  for (var h = 0; h < hits.length; h++) {
    if (hits[h] <= 0 && (neg === null || hits[h] > neg)) neg = hits[h];
    if (hits[h] >= 0 && (pos === null || hits[h] < pos)) pos = hits[h];
  }
  // Every crossing on one side means the polygon doesn't straddle the reach here
  // (e.g. a floodplain drawn along one bank only): there is no cross-section, so
  // report none. This used to fall back to the first and last crossings, which
  // measured across whatever part of the polygon the line happened to hit — a
  // floodplain beside the reach showed 1,373 ft at the start and "—" elsewhere.
  if (neg === null || pos === null) return null;
  return Math.abs(pos - neg) * 111320;
}

// Cross-sectional floodplain width perpendicular to the reach at arc-length parameter t (0–1).
// Finds all crossings of a perpendicular ray with the fp_poly outer boundary and returns the
// distance between the two crossings that bracket the reach centre-line.
function calcFpCrossWidth(we, t) {
  var reachD = we.ppData['reach_len']; if (!reachD || !reachD.layer) return null;
  var fpD = we.ppData['fp_poly']; if (!fpD) return null;
  var fpPts = null;
  if (fpD.layer) { var ll = fpD.layer.getLatLngs(); fpPts = (ll.length && Array.isArray(ll[0])) ? ll[0] : ll; }
  if (!fpPts || fpPts.length < 3) fpPts = fpD._pts;
  if (!fpPts || fpPts.length < 3) return null;
  return calcCrossWidthCore(reachD.layer, fpPts, t);
}
function calcFpCrossWidthFt(we, t) { var v = calcFpCrossWidth(we, t); return v ? Math.round(v*3.28084) : null; }

// Same calculation for the new (designed) floodplain against the primary channel.
function calcPCFPCrossWidth(we, t) {
  var pcReach = getActivePC(we).sowLayers['pc-reach']; if (!pcReach || !pcReach.layer) return null;
  var fpD = getActivePC(we).ppData['pc_fp']; if (!fpD || !fpD.layer) return null;
  var fpPts = fpD._pts; // the outline as drawn: the layer is what's left after trimming, maybe in pieces
  if (!fpPts || fpPts.length < 3) return null;
  return calcCrossWidthCore(pcReach.layer, fpPts, t);
}
function calcPCFPCrossWidthFt(we, t) { var v = calcPCFPCrossWidth(we, t); return v ? Math.round(v*3.28084) : null; }

// Point at arc-length fraction t (0–1) along a polyline layer — the same point
// calcCrossWidthCore measures across.
function reachPtAt(reachLayer, t) {
  var pts = reachLayer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  if (!pts || pts.length < 2) return null;
  var total = geoLen(pts), target = total * t, cum = 0;
  for (var i = 0; i < pts.length - 1; i++) {
    var s = geoLen([pts[i], pts[i+1]]);
    if (cum + s >= target || i === pts.length - 2) {
      var f = s > 0 ? Math.min(1, (target - cum) / s) : 0;
      return L.latLng(pts[i].lat + f*(pts[i+1].lat - pts[i].lat), pts[i].lng + f*(pts[i+1].lng - pts[i].lng));
    }
    cum += s;
  }
  return null;
}

// One "Cross-sectional widths" row. A blank width used to show a bare "—" whatever
// the reason; when it's because the floodplain doesn't reach that part of the
// channel, say so — a floodplain covering only part of the reach otherwise looks
// like a calculation bug ("At reach start —" next to real mid and end widths).
function fpWidthRowHtml(label, widthFt, reachLayer, fpD, t) {
  var val = '—';
  if (widthFt) {
    val = widthFt.toLocaleString() + ' ft';
  } else if (reachLayer && fpD) {
    var ring = fpD._pts;
    var p = reachPtAt(reachLayer, t);
    if (p && ring && ring.length >= 3 && !ptOnOrInsidePoly(p, ring)) val = 'outside floodplain';
  }
  return '<div class="wz-metric-row"><span class="wz-metric-label">' + label + '</span><span class="wz-metric-val ' + (widthFt ? '' : 'missing') + '">' + val + '</span></div>';
}

function ppLenFt(we,id){var d=we.ppData[id];return(d&&d.valueM)?d.valueM*3.28084:null;}
function ppAcres(we,id){var d=we.ppData[id];return(d&&d.valueM)?d.valueM*0.000247105:null;}
function ppMultiAvgFt(we,id){var d=we.ppData[id];if(!d||!d.lines)return null;var lines=d.lines.filter(function(l){return l&&l.lengthM;});return lines.length?lines.reduce(function(a,l){return a+l.lengthM;},0)/lines.length*3.28084:null;}
function ppMultiAvgM(we,id){var d=we.ppData[id];if(!d||!d.lines)return null;var lines=d.lines.filter(function(l){return l&&l.lengthM;});return lines.length?lines.reduce(function(a,l){return a+l.lengthM;},0)/lines.length:null;}

// Drop vertices closer to either end of a reach than its half width, keeping the end
// points themselves. A buffer squares its end cap to the last segment, so a tiny stub
// there (a double-click that drifted a pixel, a sliver left by clipping) would turn the
// cap sideways and notch the polygon.
function dropReachEndStubs(pts, halfWidthM) {
  if (!pts || pts.length < 3) return pts;
  var first = pts[0], last = pts[pts.length-1];
  var from = 1, to = pts.length - 2;
  while (from <= to && map.distance(first, pts[from]) < halfWidthM) from++;
  while (to >= from && map.distance(last, pts[to]) < halfWidthM) to--;
  return [first].concat(pts.slice(from, to + 1), [last]);
}

// Build an approximate rectangular buffer polygon around a polyline
// halfWidthM = metres to offset perpendicular on each side
function buildBufferPoly(pts, halfWidthM) {
  if (!pts || pts.length < 2) return null;
  pts = dropReachEndStubs(pts, halfWidthM);
  var R = 6378137;
  var toRad = function(d){ return d * Math.PI / 180; };

  function offsetPt(lat, lng, dLatM, dLngM) {
    var dLatDeg = (dLatM / R) * (180 / Math.PI);
    var dLngDeg = (dLngM / R) * (180 / Math.PI) / Math.cos(toRad(lat));
    return L.latLng(lat + dLatDeg, lng + dLngDeg);
  }

  // Left-hand unit perpendicular of segment a→b
  function segPerp(a, b) {
    var midLat = (a.lat + b.lat) / 2;
    var dLat = b.lat - a.lat;
    var dLng = (b.lng - a.lng) * Math.cos(toRad(midLat));
    var len = Math.sqrt(dLat * dLat + dLng * dLng);
    if (len === 0) return {pLat: 0, pLng: 0};
    return {pLat: -dLng / len, pLng: dLat / len};
  }

  var n = pts.length;
  var left = [], right = [];

  for (var i = 0; i < n; i++) {
    var lat = pts[i].lat, lng = pts[i].lng;
    var perp, pLat, pLng, len2, scale;

    if (i === 0) {
      perp = segPerp(pts[0], pts[1]);
      left.push(offsetPt(lat, lng,  perp.pLat * halfWidthM,  perp.pLng * halfWidthM));
      right.push(offsetPt(lat, lng, -perp.pLat * halfWidthM, -perp.pLng * halfWidthM));
    } else if (i === n - 1) {
      perp = segPerp(pts[n-2], pts[n-1]);
      left.push(offsetPt(lat, lng,  perp.pLat * halfWidthM,  perp.pLng * halfWidthM));
      right.push(offsetPt(lat, lng, -perp.pLat * halfWidthM, -perp.pLng * halfWidthM));
    } else {
      var p1 = segPerp(pts[i-1], pts[i]);
      var p2 = segPerp(pts[i],   pts[i+1]);
      // Average perpendicular direction
      pLat = (p1.pLat + p2.pLat) / 2;
      pLng = (p1.pLng + p2.pLng) / 2;
      len2 = Math.sqrt(pLat * pLat + pLng * pLng);
      if (len2 < 0.001) { pLat = p1.pLat; pLng = p1.pLng; len2 = 1; }
      // Normalize to unit vector
      var uLat = pLat / len2, uLng = pLng / len2;
      // Cross product to determine turn direction
      var d1Lat = pts[i].lat - pts[i-1].lat, d1Lng = pts[i].lng - pts[i-1].lng;
      var d2Lat = pts[i+1].lat - pts[i].lat, d2Lng = pts[i+1].lng - pts[i].lng;
      var turnCross = d1Lat * d2Lng - d1Lng * d2Lat;
      // Miter scale corrects for the averaged direction length
      // But cap it: outside max 1.5x, inside max 1.0x halfWidthM
      var miterCorrect = halfWidthM / len2; // proper miter distance
      var distL = turnCross > 0 ? Math.min(miterCorrect, halfWidthM * 1.5) : Math.min(miterCorrect, halfWidthM);
      var distR = turnCross > 0 ? Math.min(miterCorrect, halfWidthM)       : Math.min(miterCorrect, halfWidthM * 1.5);
      left.push(offsetPt(lat, lng,  uLat * distL,  uLng * distL));
      right.push(offsetPt(lat, lng, -uLat * distR, -uLng * distR));
    }
  }

  // Filter out any points that are clearly degenerate (NaN or more than 10× halfWidth from their source)
  var maxDegM = halfWidthM * 10;
  var maxDegDeg = (maxDegM / R) * (180 / Math.PI) * 2;
  left = left.filter(function(p, i){
    if (!isFinite(p.lat) || !isFinite(p.lng)) return false;
    var srcLat = pts[Math.min(i, n-1)].lat, srcLng = pts[Math.min(i, n-1)].lng;
    return Math.abs(p.lat - srcLat) < maxDegDeg * 2 && Math.abs(p.lng - srcLng) < maxDegDeg * 2;
  });
  right = right.filter(function(p, i){
    if (!isFinite(p.lat) || !isFinite(p.lng)) return false;
    var srcLat = pts[Math.min(i, n-1)].lat, srcLng = pts[Math.min(i, n-1)].lng;
    return Math.abs(p.lat - srcLat) < maxDegDeg * 2 && Math.abs(p.lng - srcLng) < maxDegDeg * 2;
  });

  function dedupe(arr) {
    return arr.filter(function(p, i) {
      if (i === 0) return true;
      return !(Math.abs(p.lat - arr[i-1].lat) < 1e-8 && Math.abs(p.lng - arr[i-1].lng) < 1e-8);
    });
  }
  left  = dedupe(left);
  right = dedupe(right);
  if (left.length < 2 || right.length < 2) return null;
  var ring = left.concat(right.slice().reverse());
  // Where the reach turns sharply within its own width (a small jog, a tight hairpin),
  // the two offset sides cross and the polygon folds over itself.
  if (ringCrossesItself(ring)) {
    var clean = lineBuffer(pts, halfWidthM);
    if (clean) {
      var o = clean[0], kLng = 111320 * Math.cos(toRad(o.lat));
      // Round corners come as many short edges: thin them, so "edit" stays usable.
      var thin = L.LineUtil.simplify(clean.concat([o]).map(function(p){ return L.point((p.lng - o.lng) * kLng, (p.lat - o.lat) * 111320); }), halfWidthM * 0.03);
      ring = thin.slice(0, -1).map(function(p){ return L.latLng(o.lat + p.y / 111320, o.lng + p.x / kLng); });
    }
  }
  return ring;
}

// Extend reach pts slightly at both ends to prevent buffer cutoff at clipped boundaries
function extendReachPts(arr, halfWidthM) {
  if (!arr || arr.length < 2) return arr;
  arr = dropReachEndStubs(arr, halfWidthM); // before extending, so the ends extend along the reach
  var ext = 0.00002; // ~2m in degrees — just enough to close end caps
  function extPt(from, toward) {
    var dLat=from.lat-toward.lat, dLng=from.lng-toward.lng;
    var len=Math.sqrt(dLat*dLat+dLng*dLng); if(len<1e-10) return from;
    return L.latLng(from.lat+(dLat/len)*ext, from.lng+(dLng/len)*ext);
  }
  var extended = arr.slice();
  extended.unshift(extPt(arr[0], arr[1]));
  extended.push(extPt(arr[arr.length-1], arr[arr.length-2]));
  return extended;
}

function clearReachDependents(we) {
  // Clear CHU splits
  if (getActivePC(we).chuUnits && getActivePC(we).chuUnits.length) {
    getActivePC(we).chuUnits.forEach(function(u){
      if(u.layer) map.removeLayer(u.layer);
      if(u.labelMarker) map.removeLayer(u.labelMarker);
    });
    getActivePC(we).chuUnits = [];
    getActivePC(we)._chuUndo = null;
    var chuEl = document.getElementById('chu-units-list');
    if (chuEl) chuEl.innerHTML = '';
    var chuSum = document.getElementById('chu-summary');
    if (chuSum) chuSum.innerHTML = '';
  }
  // Clear fp left/right split
  clearFpSplit(we);
}

function confirmReachChange(we) {
  // Returns true if safe to proceed (no dependents, or user confirmed)
  var hasCHU = getActivePC(we).chuUnits && getActivePC(we).chuUnits.length > 0;
  var hasFpSplit = we.ppData['area_fp'] && we.ppData['area_fp'].fpSplit;
  if (!hasCHU && !hasFpSplit) return true;
  var msg = 'Changing the reach line will clear:\n';
  if (hasCHU) msg += '  • Channel habitat unit splits (' + getActivePC(we).chuUnits.length + ' units)\n';
  if (hasFpSplit) msg += '  • Left/right floodplain split\n';
  msg += '\nContinue?';
  if (confirm(msg)) { clearReachDependents(we); return true; }
  return false;
}

// Returns true if every interior angle of the polygon is the same sign (convex).
function isConvexPolygon(pts) {
  var n = pts.length; if (n < 3) return false;
  var sign = 0;
  for (var i = 0; i < n; i++) {
    var a=pts[i], b=pts[(i+1)%n], c=pts[(i+2)%n];
    var cross=(b.lat-a.lat)*(c.lng-b.lng)-(b.lng-a.lng)*(c.lat-b.lat);
    if (Math.abs(cross)<1e-12) continue;
    var s=cross>0?1:-1;
    if (!sign) sign=s; else if (s!==sign) return false;
  }
  return true;
}

// Standalone point-in-polygon (ray-casting)
function ptInsidePoly(p, poly) {
  var inside=false;
  for(var i=0,j=poly.length-1;i<poly.length;j=i++){
    var xi=poly[i].lng,yi=poly[i].lat,xj=poly[j].lng,yj=poly[j].lat;
    if(((yi>p.lat)!==(yj>p.lat))&&(p.lng<(xj-xi)*(p.lat-yi)/(yj-yi)+xi))inside=!inside;
  }
  return inside;
}

// Nearest point on segment a→b to point p
function nearestPtOnSeg(p, a, b) {
  var dx=b.lng-a.lng, dy=b.lat-a.lat, lenSq=dx*dx+dy*dy;
  if(lenSq<1e-16) return {lat:a.lat,lng:a.lng};
  var t=Math.max(0,Math.min(1,((p.lng-a.lng)*dx+(p.lat-a.lat)*dy)/lenSq));
  return {lat:a.lat+t*dy, lng:a.lng+t*dx};
}

// If latlng falls outside the project perimeter, snap it to the nearest boundary point.
function snapToPerimeter(we, latlng) {
  var perimD=we&&we.ppData['perimeter'];
  if(!perimD||!perimD.layer) return latlng;
  var pp=perimD.layer.getLatLngs();
  if(pp.length&&Array.isArray(pp[0])) pp=pp[0];
  if(!pp||pp.length<3) return latlng;
  if(ptInsidePoly(latlng,pp)) return latlng;
  var best=null, bestD=Infinity;
  for(var i=0;i<pp.length;i++){
    var s=nearestPtOnSeg(latlng,pp[i],pp[(i+1)%pp.length]);
    var d=(s.lat-latlng.lat)*(s.lat-latlng.lat)+(s.lng-latlng.lng)*(s.lng-latlng.lng);
    if(d<bestD){bestD=d;best=s;}
  }
  return best?L.latLng(best.lat,best.lng):latlng;
}

// Sutherland-Hodgman polygon clipping — clips subject ring to clip polygon.
// Handles CW and CCW winding automatically. Works correctly for convex clip
// polygons; for concave clip polygons it may over-clip but won't crash.
function clipPolygonToPolygon(subject, clip) {
  function cross2D(o, a, b) {
    return (a.lat-o.lat)*(b.lng-o.lng)-(a.lng-o.lng)*(b.lat-o.lat);
  }
  var clipArea = 0;
  for (var k=0; k<clip.length; k++) { var nk=(k+1)%clip.length; clipArea+=clip[k].lat*clip[nk].lng-clip[nk].lat*clip[k].lng; }
  var clipSign = clipArea >= 0 ? 1 : -1;
  function inside(p, a, b) { return cross2D(a,b,p)*clipSign >= 0; }
  function lineIntersect(a, b, c, d) {
    var r={lat:b.lat-a.lat,lng:b.lng-a.lng}, s={lat:d.lat-c.lat,lng:d.lng-c.lng};
    var denom=r.lat*s.lng-r.lng*s.lat; if(Math.abs(denom)<1e-14) return null;
    var t=((c.lat-a.lat)*s.lng-(c.lng-a.lng)*s.lat)/denom;
    return {lat:a.lat+t*r.lat, lng:a.lng+t*r.lng};
  }
  var output = subject.slice();
  for (var i=0; i<clip.length; i++) {
    if (!output.length) return null;
    var input=output; output=[];
    var A=clip[i], B=clip[(i+1)%clip.length];
    for (var j=0; j<input.length; j++) {
      var curr=input[j], prev=input[(j+input.length-1)%input.length];
      if (inside(curr,A,B)) { if(!inside(prev,A,B)){ var ix=lineIntersect(prev,curr,A,B); if(ix)output.push(ix); } output.push(curr); }
      else if (inside(prev,A,B)) { var ix2=lineIntersect(prev,curr,A,B); if(ix2)output.push(ix2); }
    }
  }
  return output.length>=3 ? output : null;
}

// Weiler-Atherton polygon clipping (subject ∩ clip) — unlike clipPolygonToPolygon()
// above (Sutherland-Hodgman), this is correct for a CONCAVE clip polygon too, e.g. a
// project perimeter that bends along a winding creek. Returns an array of output
// rings (usually 1; can be >1 if the subject crosses the clip in genuinely disjoint
// places, or 0 if they don't overlap at all), or null if the geometry looks
// degenerate — callers should keep their existing fallback behavior in that case.
function distToPolyRing(p, poly) {
  var best = Infinity;
  for (var i=0;i<poly.length;i++) {
    var a=poly[i], b=poly[(i+1)%poly.length];
    var dx=b.lng-a.lng, dy=b.lat-a.lat, lenSq=dx*dx+dy*dy;
    var t = lenSq<1e-16 ? 0 : Math.max(0,Math.min(1,((p.lng-a.lng)*dx+(p.lat-a.lat)*dy)/lenSq));
    var cx=a.lng+t*dx, cy=a.lat+t*dy;
    var d=Math.sqrt((p.lng-cx)*(p.lng-cx)+(p.lat-cy)*(p.lat-cy));
    if (d<best) best=d;
  }
  return best;
}
function ptOnOrInsidePoly(p, poly, eps) {
  eps = eps || 1e-7;
  return ptInsidePoly(p, poly) || distToPolyRing(p, poly) < eps;
}
// difference=true returns subject MINUS clip instead of their intersection:
// same Weiler-Atherton walk, but it starts on subject runs that lie OUTSIDE the
// clip and follows the clip boundary backwards (clockwise) between crossings.
// With no crossings it returns [] if subject is inside clip, else [subject] —
// a clip wholly inside subject can't be cut out as a plain ring, so callers
// handle that case themselves (as a hole).
function clipConcave(subjectIn, clipIn, difference) {
  if (!subjectIn || subjectIn.length < 3 || !clipIn || clipIn.length < 3) return null;
  function ensureCCW(pts) {
    var area=0;
    for (var i=0;i<pts.length;i++){ var j=(i+1)%pts.length; area += pts[i].lat*pts[j].lng - pts[j].lat*pts[i].lng; }
    return area < 0 ? pts.slice().reverse() : pts.slice();
  }
  function segSegIntersect(a,b,c,d) {
    var r={lat:b.lat-a.lat,lng:b.lng-a.lng}, s={lat:d.lat-c.lat,lng:d.lng-c.lng};
    var denom = r.lat*s.lng - r.lng*s.lat;
    if (Math.abs(denom) < 1e-14) return null;
    var ca = {lat:c.lat-a.lat, lng:c.lng-a.lng};
    var t = (ca.lat*s.lng - ca.lng*s.lat) / denom;
    var u = (ca.lat*r.lng - ca.lng*r.lat) / denom;
    var EPS = 1e-9;
    // Exclude endpoint-touching (t/u ~0 or ~1) — handled by the containment fallback instead,
    // and excluding them avoids degenerate near-zero-length splits at shared/snapped vertices.
    if (t < EPS || t > 1-EPS || u < EPS || u > 1-EPS) return null;
    return {t:t, u:u, pt:{lat:a.lat+t*r.lat, lng:a.lng+t*r.lng}};
  }
  // Break exact coordinate alignment between subject and clip (e.g. a drawn polygon
  // that happens to share an exact lat/lng bound with the clip polygon, which is
  // common for axis-ish rectangles) by nudging the subject a tiny, deterministic
  // amount — ~1e-9 deg is ~0.1mm, far below any meaningful acreage precision, but
  // enough to stop crossings from landing exactly on a clip vertex, which the
  // endpoint-exclusion above would otherwise misclassify as a degenerate touch and
  // silently drop, producing a false "no overlap" result.
  function jitter(pts) {
    return pts.map(function(p, i){
      return {lat: p.lat + (((i*97+13)%23)-11)*1e-9, lng: p.lng + (((i*61+7)%19)-9)*1e-9};
    });
  }
  // Also collapse consecutive (near-)duplicate vertices — e.g. this app's
  // double-click-to-finish drawing leaves a trailing repeated point — since a
  // real but non-jittered zero-length edge produces the same false-negative.
  function dedupeRing(pts) {
    var out = [];
    for (var i=0;i<pts.length;i++) {
      var p = pts[i], prev = out[out.length-1];
      if (!prev || Math.abs(prev.lat-p.lat) > 1e-11 || Math.abs(prev.lng-p.lng) > 1e-11) out.push(p);
    }
    while (out.length > 1) {
      var f = out[0], l = out[out.length-1];
      if (Math.abs(f.lat-l.lat) < 1e-11 && Math.abs(f.lng-l.lng) < 1e-11) out.pop(); else break;
    }
    return out;
  }
  var subjectDeduped = dedupeRing(subjectIn), clipDeduped = dedupeRing(clipIn);
  if (subjectDeduped.length < 3 || clipDeduped.length < 3) return null;
  var subject = ensureCCW(jitter(subjectDeduped));
  var clip = ensureCCW(clipDeduped);
  var ns = subject.length, nc = clip.length;

  var sInserts = []; for (var i=0;i<ns;i++) sInserts.push([]);
  var cInserts = []; for (var i2=0;i2<nc;i2++) cInserts.push([]);
  var found = false;

  for (var si=0; si<ns; si++) {
    var a=subject[si], b=subject[(si+1)%ns];
    for (var ci=0; ci<nc; ci++) {
      var c=clip[ci], d=clip[(ci+1)%nc];
      var hit = segSegIntersect(a,b,c,d);
      if (!hit) continue;
      found = true;
      sInserts[si].push({t:hit.t, pt:hit.pt});
      cInserts[ci].push({t:hit.u, pt:hit.pt});
    }
  }

  if (!found) {
    if (difference) return subject.every(function(p){ return ptOnOrInsidePoly(p, clip); }) ? [] : [subject];
    if (subject.every(function(p){ return ptOnOrInsidePoly(p, clip); })) return [subject];
    if (clip.every(function(p){ return ptOnOrInsidePoly(p, subject); })) return [clip];
    return [];
  }

  function buildList(poly, inserts) {
    var list = [];
    for (var i=0;i<poly.length;i++) {
      list.push({pt:poly[i], isX:false});
      var ins = inserts[i].slice().sort(function(p,q){return p.t-q.t;});
      ins.forEach(function(x){ list.push({pt:x.pt, isX:true}); });
    }
    return list;
  }
  var sList = buildList(subject, sInserts);
  var cList = buildList(clip, cInserts);

  function keyOf(pt){ return pt.lat.toFixed(9)+','+pt.lng.toFixed(9); }
  var cIndexByKey = {};
  cList.forEach(function(node, idx){ if (node.isX) { var k=keyOf(node.pt); (cIndexByKey[k]=cIndexByKey[k]||[]).push(idx); } });
  var unpaired = 0;
  sList.forEach(function(node, idx){
    if (!node.isX) return;
    var k = keyOf(node.pt);
    var arr = cIndexByKey[k];
    if (arr && arr.length) { node.cIdx = arr.shift(); cList[node.cIdx].sIdx = idx; }
    else unpaired++;
  });
  if (unpaired > 0) return null; // degenerate pairing — let the caller fall back

  var nS = sList.length;
  for (var i3=0;i3<nS;i3++) {
    if (!sList[i3].isX) continue;
    var next = sList[(i3+1)%nS];
    var mid = {lat:(sList[i3].pt.lat+next.pt.lat)/2, lng:(sList[i3].pt.lng+next.pt.lng)/2};
    sList[i3].entry = difference ? !ptInsidePoly(mid, clip) : ptInsidePoly(mid, clip);
  }

  var results = [];
  for (var start=0; start<nS; start++) {
    if (!sList[start].isX || sList[start].visited || !sList[start].entry) continue;
    var ring = [];
    var curList = sList, curIdx = start, isFirst = true, dir = 1;
    var loopGuard = 0;
    while (loopGuard++ < 5000) {
      var node = curList[curIdx];
      if (node.visited && !isFirst) break;
      node.visited = true;
      if (node.isX) {
        if (curList===sList && node.cIdx!==undefined) cList[node.cIdx].visited = true;
        if (curList===cList && node.sIdx!==undefined) sList[node.sIdx].visited = true;
      }
      ring.push(node.pt);
      if (node.isX && !isFirst) {
        if (curList===sList) { curIdx = node.cIdx; curList = cList; dir = difference ? -1 : 1; }
        else { curIdx = node.sIdx; curList = sList; dir = 1; }
      }
      isFirst = false;
      curIdx = (curIdx + dir + curList.length) % curList.length;
      if (curList===sList && curIdx===start) break;
    }
    if (ring.length>=3) results.push(ring);
  }
  return results;
}

// Clip a polygon ring to the project perimeter using simple point-in-poly filter
// (keeps only vertices inside perimeter, inserts crossing points)
function clipRingToPerimeter(ring, perimPts) {
  if (!perimPts || perimPts.length < 3) return ring;
  // Use the clipLineToPolygon algorithm on the closed ring
  var closed = ring.concat([ring[0]]); // close the ring
  var clipped = clipLineToPolygon(closed.map(function(p){ return L.latLng(p.lat, p.lng); }), perimPts);
  if (!clipped || clipped.length < 3) return ring; // fallback to original
  return clipped;
}

// Clip drawn points to the project perimeter (if one exists).
// geo: 'line'|'segment' → clipLineToPolygon; 'polygon' → clipRingToPerimeter.
// Returns original pts unchanged when no perimeter is drawn yet. Returns null when the
// drawn shape is genuinely entirely outside the perimeter — callers must reject that
// rather than committing whatever this function returns.
function clipPtsToPerimeter(we, pts, geo) {
  var perimD = we && we.ppData['perimeter'];
  if (!perimD || !perimD.layer) return pts;
  var perimLLs = perimD.layer.getLatLngs();
  if (perimLLs.length && Array.isArray(perimLLs[0])) perimLLs = perimLLs[0];
  if (!perimLLs || perimLLs.length < 3) return pts;

  // Check this BEFORE attempting to clip — clipRingToPerimeter in particular falls back
  // to returning the original (unclipped) ring internally when it can't produce a clean
  // result, which would otherwise mask a shape that's genuinely entirely outside.
  var anyInside = pts.some(function(p){ return ptOnOrInsidePoly(p, perimLLs); });
  if (!anyInside) return null;

  if (geo === 'polygon') {
    var cp = clipRingToPerimeter(pts, perimLLs);
    return (cp && cp.length >= 3) ? cp : pts;
  } else {
    var cl = clipLineToPolygon(pts, perimLLs);
    return (cl && cl.length >= 2) ? cl : pts;
  }
}

// Point placements (structures, gravel, etc.) can't be clipped like a line/polygon —
// there's nothing to trim to, so reject the click outright instead. Returns true when
// there's no perimeter drawn yet (nothing to bound against).
function isPtInsidePerimeter(we, latlng) {
  var perimD = we && we.ppData['perimeter'];
  if (!perimD || !perimD.layer) return true;
  var perimLLs = perimD.layer.getLatLngs();
  if (perimLLs.length && Array.isArray(perimLLs[0])) perimLLs = perimLLs[0];
  if (!perimLLs || perimLLs.length < 3) return true;
  return ptOnOrInsidePoly(latlng, perimLLs);
}

// Re-clip the primary channel (pc-reach SOW layer) to the current perimeter.
function reClipPCReach(we) {
  var sl = we && getActivePC(we).sowLayers['pc-reach'];
  if (!sl || !sl.layer) return;
  var pts = sl.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  var clipped = clipPtsToPerimeter(we, pts, 'line');
  if (!clipped || clipped.length < 2) return;
  sl.layer.setLatLngs(clipped);
  sl.valueM = geoLen(clipped);
  addPCReachArrow(we);
  updatePCBuffer(we);
  updateSOWCalcs();
}

// Re-clip the reach line to the current perimeter.
// Called after perimeter is drawn or edited so an existing reach snaps to the new boundary.
function reClipReachToPerimeter(we) {
  var rd = we && we.ppData['reach_len'];
  if (!rd || !rd.layer) return;
  var pts = rd.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  var clipped = clipPtsToPerimeter(we, pts, 'line');
  if (!clipped || clipped.length < 2) return;
  rd.layer.setLatLngs(clipped);
  rd.valueM = geoLen(clipped);
  addReachArrow(we);
  updateAreaChBuffer(we);
  updateAreaFpBuffer(we);
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  if (m) renderPMRow(m);
  rerenderCalcs(); updatePPProgress(); updateSOWCalcs();
}

// Re-clip the pre-project floodplain polygon to the current perimeter.
// Called after perimeter is drawn or edited so an existing floodplain snaps to the new boundary.
function reClipFpPolyToPerimeter(we) {
  var d = we && we.ppData['fp_poly'];
  if (!d || !d.layer) return;
  var pts = d._pts || d.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  commitFpPoly(we, pts);
}

// Re-clip the primary channel's new-floodplain polygon to the current perimeter.
function reClipPCFPToPerimeter(we) {
  if (!we) return;
  var savedPC = we.activePCId;
  (we.primaryChannels || []).forEach(function(pc){
    var d = pc.ppData['pc_fp'];
    if (!d || !d._pts) return;
    we.activePCId = pc.id;
    commitPCFP(we, d._pts);
  });
  we.activePCId = savedPC;
}

function updateAreaChBuffer(we) {
  if (!we) return;
  var d = we.ppData['area_ch'];
  if (!d) { we.ppData['area_ch'] = {}; d = we.ppData['area_ch']; }
  // if user has drawn their own polygon, don't touch anything
  if (d.userDrawn && d.layer) return;
  // remove existing buffer layer
  if (d.bufferLayer) { map.removeLayer(d.bufferLayer); d.bufferLayer = null; }
  // check inputs
  var reachD = we.ppData['reach_len'];
  if (!reachD || !reachD.layer || !reachD.valueM) return;
  var avgWidthM = ppMultiAvgM(we, 'ch_width');
  if (!avgWidthM) return;
  var halfW = avgWidthM / 2;
  var pts = reachD.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  pts = extendReachPts(pts, halfW);
  var ring = buildBufferPoly(pts, halfW);
  if (!ring) return;
  // No perimeter clipping — S-H fails on non-convex subject polygons (bent reach
  // buffers have an indent at the inner corner). The buffer may extend slightly
  // past the boundary at endpoints but will never be truncated mid-reach.
  d.bufferLayer = L.polygon(ring, {
    color: PP_COLOR.buffer, fillColor: PP_COLOR.buffer,
    fillOpacity: 0.15, weight: 2, dashArray: PRE_PROJECT_DASH, interactive: true
  }).bindTooltip('Area of channel (estimated)').addTo(map);
  // Respect the pre-project visibility toggle
  if (!ppLayersVisible && map.hasLayer(d.bufferLayer)) map.removeLayer(d.bufferLayer);
  d.valueM = geoAreaM2(ring);
  // re-render the row if visible
  var m = PP_DEFS.filter(function(x){return x.id==='area_ch';})[0];
  renderPMRow(m); updatePPProgress();
  addReachArrow(we); // channel width just changed — re-fan flow arrows if now wide enough
}

function swapFpLeftRight() {
  var we = getActiveWE(); if (!we) return;
  var leftD = we.ppData['fp_left'] || {};
  var rightD = we.ppData['fp_right'] || {};
  // Swap all data
  we.ppData['fp_left'] = rightD;
  we.ppData['fp_right'] = leftD;
  // Update tooltip labels
  if (we.ppData['fp_left'].layer) we.ppData['fp_left'].layer.unbindTooltip().bindTooltip('Left floodplain area');
  if (we.ppData['fp_right'].layer) we.ppData['fp_right'].layer.unbindTooltip().bindTooltip('Right floodplain area');
  // fp_left/fp_right now share the single 'floodplain' role (see MAP_COLOR_ROLES) —
  // nothing to actually swap, but keep restyling both in case a stale style lingers.
  var fpCol = mapColor('floodplain');
  if (we.ppData['fp_left'].layer) we.ppData['fp_left'].layer.setStyle({color:fpCol,fillColor:fpCol});
  if (we.ppData['fp_right'].layer) we.ppData['fp_right'].layer.setStyle({color:fpCol,fillColor:fpCol});
  var mL = PP_DEFS.filter(function(x){return x.id==='fp_left';})[0];
  var mR = PP_DEFS.filter(function(x){return x.id==='fp_right';})[0];
  var mT = PP_DEFS.filter(function(x){return x.id==='area_fp';})[0];
  renderPMRow(mL); renderPMRow(mR); renderPMRow(mT);
  updatePPProgress();
}

function buildFpFromOuterLine(we, outerPts) {
  // Get channel buffer ring
  var chD = we.ppData['area_ch'];
  var chRing = null;
  if (chD) {
    var chLayer = chD.userDrawn ? chD.layer : chD.bufferLayer;
    if (chLayer) {
      var lls = chLayer.getLatLngs();
      chRing = (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
    }
  }
  if (!chRing || chRing.length < 3) {
    return {poly: outerPts, side: 'unknown'};
  }

  // Determine which side of the reach the outer line is on
  var reachD = we.ppData['reach_len'];
  var reachPts = null;
  if (reachD && reachD.layer) {
    reachPts = reachD.layer.getLatLngs();
    if (reachPts.length && Array.isArray(reachPts[0])) reachPts = reachPts[0];
  }
  var side = 'left';
  if (reachPts && reachPts.length >= 2) {
    var cLat = 0, cLng = 0;
    outerPts.forEach(function(p){ cLat += p.lat; cLng += p.lng; });
    cLat /= outerPts.length; cLng /= outerPts.length;
    var bestA = reachPts[0], bestB = reachPts[1], bestDist = Infinity;
    for (var i = 0; i < reachPts.length - 1; i++) {
      var a = reachPts[i], b = reachPts[i+1];
      var near = nearestOnSegment({lat:cLat,lng:cLng}, a, b);
      var d = Math.sqrt(Math.pow(cLat-near.lat,2)+Math.pow(cLng-near.lng,2));
      if (d < bestDist) { bestDist = d; bestA = a; bestB = b; }
    }
    var dx = bestB.lng - bestA.lng, dy = bestB.lat - bestA.lat;
    var cross = dx * (cLat - bestA.lat) - dy * (cLng - bestA.lng);
    side = cross > 0 ? 'left' : 'right';
  }

  // Find nearest points on channel buffer ring to each end of the outer line
  function nearestOnRing(ring, pt) {
    var bestIdx = 0, bestDist = Infinity;
    ring.forEach(function(p, i) {
      var d = Math.sqrt(Math.pow(p.lat-pt.lat,2)+Math.pow(p.lng-pt.lng,2));
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    });
    return bestIdx;
  }
  var startIdx = nearestOnRing(chRing, outerPts[0]);
  var endIdx   = nearestOnRing(chRing, outerPts[outerPts.length-1]);

  // Trace ring from endIdx to startIdx both directions, pick shorter
  var n = chRing.length;
  function traceArc(from, to, step) {
    var arc = [], idx = from;
    for (var j = 0; j <= n; j++) {
      arc.push(chRing[((idx % n) + n) % n]);
      if (((idx % n) + n) % n === to && j > 0) break;
      idx += step;
    }
    return arc;
  }
  var arcFwd = traceArc(endIdx, startIdx, 1);
  var arcRev = traceArc(endIdx, startIdx, -1);

  // Pick the arc that produces the SMALLER polygon area.
  // The correct arc (tracing the same-side bank) always creates a modest
  // floodplain polygon; the wrong arc wraps all the way around the channel
  // producing a huge polygon regardless of floodplain width or reach curvature.
  var polyFwd = outerPts.concat(arcFwd);
  var polyRev = outerPts.concat(arcRev);
  var arc  = geoAreaM2(polyFwd) <= geoAreaM2(polyRev) ? arcFwd : arcRev;
  var poly = geoAreaM2(polyFwd) <= geoAreaM2(polyRev) ? polyFwd : polyRev;
  return {poly: poly, side: side};
}

// A floodplain net of its channel: the drawn ring, minus only the part of the
// channel that lies INSIDE it. Both floodplain commits (fp_poly, pc_fp) use this.
//
// They used to subtract the WHOLE channel's area and cut the whole channel ring
// out as a hole, which assumed the channel sat entirely inside the floodplain.
// A floodplain drawn beside the channel instead (one bank only) broke all of it:
// gross minus the full channel area clamped to 0.00 ac, and the out-of-place
// "hole" rendered as a filled band hugging the reach. Now the hole(s) are the
// channel ∩ floodplain pieces, so area and map are right for any overlap. The
// layer keeps its shape — [outer ring, ...holes] — so everything that reads
// getLatLngs()[0] as the outer ring is unaffected; Leaflet's even-odd fill
// renders a hole that touches the outer edge correctly.
//
// channelCoverage (0–1, or null with no channel) is how much of the channel the
// floodplain overlaps. A floodplain doesn't have to surround its reach — it can sit
// on one bank or cover only part of it — so nothing warns on this any more.
function floodplainNetOfChannel(fpPts, chRing) {
  var grossM2 = geoAreaM2(fpPts);
  var res = {latlngs: [fpPts], netM2: grossM2, channelCoverage: null};
  if (!chRing || chRing.length < 3) return res;
  var channelM2 = geoAreaM2(chRing);
  var inside = clipConcave(chRing, fpPts); // channel ∩ floodplain
  if (inside === null) {
    // Degenerate geometry clipConcave won't resolve — fall back to all-or-nothing.
    inside = chRing.every(function(p){ return ptOnOrInsidePoly(p, fpPts); }) ? [chRing] : [];
  }
  inside = inside.filter(function(r){ return r && r.length >= 3; });
  var insideM2 = inside.reduce(function(sum, r){ return sum + geoAreaM2(r); }, 0);
  res.netM2 = Math.max(0, grossM2 - insideM2);
  res.latlngs = [fpPts].concat(inside.map(function(r){ return r.slice().reverse(); }));
  res.channelCoverage = channelM2 > 0 ? Math.min(1, insideM2 / channelM2) : null;
  return res;
}

function commitFpPoly(we, pts) {
  if (!we || !pts || pts.length < 3) return;
  // Clip to project perimeter. clipConcave() (Weiler-Atherton) is correct for
  // both convex and concave perimeters (e.g. one that bends along a winding
  // creek) — use it whenever it yields a single clean piece; if it bails
  // (degenerate geometry) or the subject crosses the perimeter in genuinely
  // disjoint places, fall back to the convex-only S-H clip so we still get
  // something reasonable for the common convex case.
  var perimD = we.ppData['perimeter'];
  if (perimD && perimD.layer) {
    var perimPts = perimD.layer.getLatLngs();
    if (perimPts.length && Array.isArray(perimPts[0])) perimPts = perimPts[0];
    var concaveClipped = clipConcave(pts, perimPts);
    if (concaveClipped && concaveClipped.length === 1 && concaveClipped[0].length >= 3) {
      pts = concaveClipped[0];
    } else if (isConvexPolygon(perimPts)) {
      var clipped = clipPolygonToPolygon(pts, perimPts);
      if (clipped && clipped.length >= 3) pts = clipped;
    }
  }
  var d = we.ppData['fp_poly'] || {};
  we.ppData['fp_poly'] = d;
  if (d.layer) { map.removeLayer(d.layer); d.layer = null; }
  d._pts = pts;
  // Check for any vertices that fell outside the perimeter (belt-and-suspenders)
  var perimD3 = we.ppData['perimeter'];
  if (perimD3 && perimD3.layer) {
    var pp3 = perimD3.layer.getLatLngs();
    if (pp3.length && Array.isArray(pp3[0])) pp3 = pp3[0];
    d._outsidePerim = pp3.length>=3 && pts.some(function(p){ return !ptOnOrInsidePoly(p, pp3); });
  } else { d._outsidePerim = false; }
  // Get channel buffer ring to subtract as a hole
  var achD = we.ppData['area_ch'];
  var chRing = null;
  if (achD) {
    var chLayer = achD.userDrawn ? achD.layer : achD.bufferLayer;
    if (chLayer) {
      var lls = chLayer.getLatLngs();
      chRing = (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
    }
  }
  // fp_poly is pre-project — every other pre-project shape (reach, channel
  // buffer, pre-project CHU units) renders dashed via PRE_PROJECT_DASH so the
  // design-phase counterpart (pc_fp, same floodplain hue, solid) reads apart
  // from it. This layer was missing that dash entirely, so the two looked
  // visually identical on the map — same color, same solid line.
  var col = mapColor('floodplain');
  var net = floodplainNetOfChannel(pts, chRing);
  d.layer = L.polygon(net.latlngs, {
    color:col, fillColor:col, fillOpacity:0.18, weight:2, dashArray:PRE_PROJECT_DASH, interactive:true
  }).bindTooltip('Existing floodplain area').addTo(map);
  d.valueM = net.netM2;
  d._channelCoverage = net.channelCoverage;
  var m = PP_DEFS.filter(function(x){return x.id==='fp_poly';})[0];
  if (m) renderPMRow(m);
}

function commitPCFP(we, pts) {
  if (!we || !pts || pts.length < 3) return;
  var perimD = we.ppData['perimeter'];
  if (perimD && perimD.layer) {
    var pp = perimD.layer.getLatLngs();
    if (pp.length && Array.isArray(pp[0])) pp = pp[0];
    var concaveClippedPCFP = clipConcave(pts, pp);
    if (concaveClippedPCFP && concaveClippedPCFP.length === 1 && concaveClippedPCFP[0].length >= 3) {
      pts = concaveClippedPCFP[0];
    } else if (isConvexPolygon(pp)) {
      var clipped = clipPolygonToPolygon(pts, pp);
      if (clipped && clipped.length >= 3) pts = clipped;
    }
  }
  var d = getActivePC(we).ppData['pc_fp'] || {};
  getActivePC(we).ppData['pc_fp'] = d;
  if (d.layer) { map.removeLayer(d.layer); d.layer = null; }
  d._pts = pts;
  // Drawn first keeps its area. Editing, redrawing and importing over it all keep its
  // place in line, so fixing a shape doesn't hand its overlap to another reach.
  if (!d._order) d._order = 1 + Math.max.apply(null, [0].concat((we.primaryChannels || []).map(function(pc){ return (pc.ppData['pc_fp'] || {})._order || 0; })));
  var perimD2 = we.ppData['perimeter'];
  if (perimD2 && perimD2.layer) {
    var pp2 = perimD2.layer.getLatLngs();
    if (pp2.length && Array.isArray(pp2[0])) pp2 = pp2[0];
    d._outsidePerim = pp2.length>=3 && pts.some(function(p){ return !ptOnOrInsidePoly(p, pp2); });
  } else { d._outsidePerim = false; }
  refreshDesignedFloodplains(we);
  var m = PP_DEFS.filter(function(x){return x.id==='pc_fp';})[0];
  if (m) renderPMRow(m);
}

function layerOuterRing(layer) {
  var lls = layer ? layer.getLatLngs() : [];
  return (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
}
function regionM2(parts) {
  return parts.reduce(function(sum, p){
    return sum + geoAreaM2(p.outer.map(L.latLng)) - p.holes.reduce(function(a, h){ return a + geoAreaM2(h.map(L.latLng)); }, 0);
  }, 0);
}
function regionLatLngs(parts) { return parts.map(function(p){ return [p.outer].concat(p.holes); }); }

// Work out every reach's designed floodplain again from the outlines as drawn (_pts):
// inside the project boundary, minus every reach's channel area, minus the outlines
// drawn before it. So no ground is counted for two reaches, or as both channel and
// floodplain, and an area freed by an edit goes to the next outline covering it.
function refreshDesignedFloodplains(we) {
  if (!we) return;
  var perimD = we.ppData['perimeter'];
  var perim = perimD && perimD.layer ? [layerOuterRing(perimD.layer)] : null;
  var channels = (we.primaryChannels || []).map(function(pc){ var a = pc.sowLayers['pc-area']; return [layerOuterRing(a && a.layer)]; });
  var all = (we.primaryChannels || []).filter(function(pc){ var d = pc.ppData['pc_fp']; return d && d._pts; })
    .sort(function(a, b){ return a.ppData['pc_fp']._order - b.ppData['pc_fp']._order; });
  // Net area of outline n; or, with k, the part of it that went to the earlier outline k.
  function net(n, k) {
    var before = all.slice(0, k === undefined ? n : k).map(function(pc){ return [pc.ppData['pc_fp']._pts]; });
    var must = [[all[n].ppData['pc_fp']._pts]].concat(perim ? [perim] : [], k === undefined ? [] : [[all[k].ppData['pc_fp']._pts]]);
    return mapRegion(must.concat(channels, before), function(inside){
      return inside.every(function(v, i){ return i < must.length ? v : !v; });
    });
  }
  all.forEach(function(pc){ pc.ppData['pc_fp']._lost = []; pc.ppData['pc_fp']._kept = []; });
  all.forEach(function(pc, n) {
    var d = pc.ppData['pc_fp'], parts = net(n);
    d.valueM = regionM2(parts);
    for (var k = 0; k < n; k++) {
      var m2 = regionM2(net(n, k)); if (m2 < REGION_MIN_M2) continue;
      d._lost.push({name: all[k].name, m2: m2});
      all[k].ppData['pc_fp']._kept.push({name: pc.name, m2: m2});
    }
    if (d._editingBoundary) return; // its outline is on the map with edit handles
    var hidden = d.layer && !map.hasLayer(d.layer), col = mapColor('floodplainDesigned');
    if (d.layer) map.removeLayer(d.layer);
    // Nothing left of it: show the bare outline, so there's something to edit.
    d.layer = L.polygon(parts.length ? regionLatLngs(parts) : d._pts.slice(), {
      color:col, fillColor:col, fillOpacity:parts.length ? 0.18 : 0, weight:2, interactive:true
    }).bindTooltip('Designed floodplain' + (we.primaryChannels.length > 1 ? ' (' + gisEscSafe(pc.name) + ')' : ''));
    if (!hidden) d.layer.addTo(map);
  });
}

function commitFpSide(we, id, poly, side) {
  var col = mapColor('floodplain'); // fp_left/fp_right share one role — see MAP_COLOR_ROLES
  // Respect the user's explicit choice (left or right button).
  // Use the Swap button if sides need correcting after drawing.
  var finalId = id;
  var label = finalId === 'fp_left' ? 'Left floodplain area' : 'Right floodplain area';
  if (!we.ppData[finalId]) we.ppData[finalId] = {};
  var d = we.ppData[finalId];
  if (d.layer) map.removeLayer(d.layer);
  // applyFpSide() (the auto-split path) stashes a colored label pin here — a manual
  // (re)draw of this side via the wizard's Redraw button only replaced d.layer,
  // leaving the auto-split's old label pin stranded on the map.
  if (d.labelMarker) { map.removeLayer(d.labelMarker); d.labelMarker = null; }
  d.layer = L.polygon(poly, {color:col, fillColor:col, fillOpacity:0.18, weight:2, interactive:true})
    .bindTooltip(label).addTo(map);
  d.valueM = geoAreaM2(poly);
  d.userDrawn = true;
  var m = PP_DEFS.filter(function(x){return x.id===finalId;})[0];
  renderPMRow(m);
  var otherId = finalId === 'fp_left' ? 'fp_right' : 'fp_left';
  var mO = PP_DEFS.filter(function(x){return x.id===otherId;})[0];
  renderPMRow(mO);
  var mT = PP_DEFS.filter(function(x){return x.id==='area_fp';})[0];
  renderPMRow(mT);
  updatePPProgress();
}

function updateAreaFpBuffer(we) {
  // area_fp is now auto-calculated from fp_left + fp_right via ppCalc
  // Just re-render the calc row
  if (!we) return;
  var m = PP_DEFS.filter(function(x){return x.id==='area_fp';})[0];
  renderPMRow(m);
}

function doFpSplit(weId) { try { var we=getWE(weId); if(we) splitFpByReach(we, we.ppData['area_fp']&&we.ppData['area_fp'].fpFlipped); } catch(e) { console.error('doFpSplit error:',e); alert('Split error: '+e.message); } }
function doFpFlip(weId)  { try { var we=getWE(weId); if(we) splitFpByReach(we, !(we.ppData['area_fp']&&we.ppData['area_fp'].fpFlipped)); } catch(e) { console.error('doFpFlip error:',e); alert('Flip error: '+e.message); } }
function doFpClear(weId) { try { var we=getWE(weId); if(we) clearFpSplit(we); } catch(e) { console.error('doFpClear error:',e); } }

function splitFpByReach(we, flip) {
  if (!we) return;
  var fpD = we.ppData['area_fp']; if (!fpD) return;

  var outerLeft     = fpD.outerLeft;
  var outerRight    = fpD.outerRight;
  var innerLeft     = fpD.innerLeft;
  var innerRight    = fpD.innerRight;
  var downstreamCap = fpD.downstreamCap;
  var innerDownCap  = fpD.innerDownstreamCap;

  if (!outerLeft || !outerRight || outerLeft.length < 2 || outerRight.length < 2) {
    setMapHint('Regenerate the floodplain buffer first — redraw a width measurement.');
    setTimeout(function(){setMapHint('');}, 3000); return;
  }

  var leftPts, rightPts;
  if (innerLeft && innerLeft.length >= 2 && innerRight && innerRight.length >= 2) {
    // Use outerLeft's proximity to determine which inner side belongs to left.
    // Then right always gets the opposite — prevents both sides picking the same inner edge.
    var oL0 = outerLeft[0], iL0 = innerLeft[0], iR0 = innerRight[0];
    var distLL = Math.pow(oL0.lat-iL0.lat,2)+Math.pow(oL0.lng-iL0.lng,2);
    var distLR = Math.pow(oL0.lat-iR0.lat,2)+Math.pow(oL0.lng-iR0.lng,2);
    var innerForLeft  = distLL < distLR ? innerLeft  : innerRight;
    var innerForRight = distLL < distLR ? innerRight : innerLeft;

    var oL = outerLeft.slice(0, outerLeft.length - 1);
    var iL = innerForLeft.slice(0, innerForLeft.length - 1);
    var oR = outerRight.slice(0, outerRight.length - 1);
    var iR = innerForRight.slice(0, innerForRight.length - 1);
    // Add explicit upstream cap: midpoint between outer and inner first points
    var upCapL = L.latLng((oL[0].lat+iL[0].lat)/2, (oL[0].lng+iL[0].lng)/2);
    var upCapR = L.latLng((oR[0].lat+iR[0].lat)/2, (oR[0].lng+iR[0].lng)/2);
    leftPts  = oL.concat(iL.slice().reverse()).concat([upCapL]);
    rightPts = oR.concat(iR.slice().reverse()).concat([upCapR]);
  } else {
    leftPts  = outerLeft.slice();
    rightPts = outerRight.slice();
  }

  if (flip) { var tmp = leftPts; leftPts = rightPts; rightPts = tmp; }

  // Clear any leftover debug layers
  if (window._debugLayers) { window._debugLayers.forEach(function(l){try{map.removeLayer(l);}catch(e){}}); }
  window._debugLayers = [];

  // fp_left/fp_right share one role — see MAP_COLOR_ROLES.floodplain — same
  // token commitFpSide()/swapFpLeftRight() use for a hand-drawn side.
  var colLeft = mapColor('floodplain'), colRight = mapColor('floodplain');
  function applyFpSide(id, pts, col, label) {
    var d = we.ppData[id]; if (!d) { we.ppData[id] = {}; d = we.ppData[id]; }
    if (d.layer) map.removeLayer(d.layer);
    if (d.labelMarker) { map.removeLayer(d.labelMarker); d.labelMarker = null; }
    d.layer = L.polygon(pts, {color:col, fillColor:col, fillOpacity:0.22, weight:2, interactive:true})
      .bindTooltip(label).addTo(map);
    d.valueM = geoAreaM2(pts);
    // Add a label marker at the polygon centroid
    // Use scan-line to find a point guaranteed inside the polygon
    var lats = pts.map(function(p){return p.lat;}), lngs = pts.map(function(p){return p.lng;});
    var minLat = Math.min.apply(null,lats), maxLat = Math.max.apply(null,lats);
    var bestLen = -1, cLat = (minLat+maxLat)/2, cLng = (Math.min.apply(null,lngs)+Math.max.apply(null,lngs))/2;
    for (var si = 1; si < 32; si++) {
      var y = minLat + (maxLat-minLat)*si/32;
      var xs = [];
      for (var pi = 0; pi < pts.length; pi++) {
        var pj = (pi+1)%pts.length;
        var y1=pts[pi].lat, y2=pts[pj].lat;
        if((y1<=y&&y2>y)||(y2<=y&&y1>y)) xs.push(pts[pi].lng+(y-y1)*(pts[pj].lng-pts[pi].lng)/(y2-y1));
      }
      xs.sort(function(a,b){return a-b;});
      for (var xi = 0; xi+1 < xs.length; xi+=2) {
        var xlen = xs[xi+1]-xs[xi];
        if (xlen > bestLen) { bestLen=xlen; cLat=y; cLng=(xs[xi]+xs[xi+1])/2; }
      }
    }
    var icon = L.divIcon({
      className:'', iconSize:null, iconAnchor:null,
      html:'<div style="background:'+col+';color:#fff;font-size:11px;font-weight:700;padding:3px 9px;border-radius:12px;border:1.5px solid rgba(255,255,255,0.6);white-space:nowrap;box-shadow:0 1px 5px rgba(0,0,0,.5);pointer-events:none;transform:translate(-50%,-50%)">'+label+'</div>'
    });
    d.labelMarker = L.marker(L.latLng(cLat, cLng), {icon:icon, interactive:false, zIndexOffset:100}).addTo(map);
  }
  applyFpSide('fp_left',  leftPts,  colLeft,  'Left floodplain');
  applyFpSide('fp_right', rightPts, colRight, 'Right floodplain');

  fpD.fpSplit = true; fpD.fpFlipped = !!flip;
  var mL = PP_DEFS.filter(function(x){return x.id==='fp_left';})[0];
  var mR = PP_DEFS.filter(function(x){return x.id==='fp_right';})[0];
  renderPMRow(mL); renderPMRow(mR); updatePPProgress(); updatePPSteps();
}

function clearFpSplit(we) {
  ['fp_left','fp_right'].forEach(function(id){
    var d = we.ppData[id]; if (!d) return;
    if (d.layer) { map.removeLayer(d.layer); d.layer = null; d.valueM = 0; }
    if (d.labelMarker) { map.removeLayer(d.labelMarker); d.labelMarker = null; }
  });
  if (we.ppData['area_fp']) we.ppData['area_fp'].fpSplit = false;
  var mL = PP_DEFS.filter(function(x){return x.id==='fp_left';})[0];
  var mR = PP_DEFS.filter(function(x){return x.id==='fp_right';})[0];
  renderPMRow(mL); renderPMRow(mR); updatePPProgress();
}

function updatePPProgress() {
  var we=getActiveWE();if(!we)return;
  var total=0,done=0;
  PP_DEFS.forEach(function(m){if(m.method==='calc'||m.wizardOnly)return;total++;if(pmIsDone(we,m))done++;});
  var pct=total?Math.round(done/total*100):0;
  var pb=document.getElementById('pp-prog'); if(pb)pb.style.width=pct+'%';
  var pp=document.getElementById('pp-prog-pct'); if(pp)pp.textContent=pct+'%';
  var tabbar=document.getElementById('inner-tabbar');
  if (tabbar) tabbar.tabs = [{label:'Pre-project', badge:done+'/'+total}, {label:'Habitat work'}];
  updatePPSteps();
  wizardRefreshIfActive();
}

function ppSetVal(id,val) {
  var we=getActiveWE();if(!we)return;
  if(!we.ppData[id])we.ppData[id]={};
  we.ppData[id].value=val;
  var m=PP_DEFS.filter(function(x){return x.id===id;})[0];
  renderPMRow(m); rerenderCalcs(); updatePPProgress(); updateSOWCalcs();
}

// ── Elevation Profile ─────────────────────────────────────────────────────
var ELEV_SAMPLES = 20;

function sampleReachPts(pts, n) {
  if (!pts || pts.length < 2) return [];
  var totalLen = 0;
  for (var i = 0; i < pts.length-1; i++)
    totalLen += Math.sqrt(Math.pow(pts[i+1].lat-pts[i].lat,2)+Math.pow(pts[i+1].lng-pts[i].lng,2));
  var result = [], step = totalLen/(n-1), cum = 0, seg = 0;
  result.push(pts[0]);
  for (var k = 1; k < n-1; k++) {
    var target = k * step;
    while (seg < pts.length-2) {
      var segLen = Math.sqrt(Math.pow(pts[seg+1].lat-pts[seg].lat,2)+Math.pow(pts[seg+1].lng-pts[seg].lng,2));
      if (cum + segLen >= target) {
        var frac = (target-cum)/segLen;
        result.push(L.latLng(pts[seg].lat+frac*(pts[seg+1].lat-pts[seg].lat), pts[seg].lng+frac*(pts[seg+1].lng-pts[seg].lng)));
        break;
      }
      cum += segLen; seg++;
    }
  }
  result.push(pts[pts.length-1]);
  return result;
}

function fetchElevation(lat, lng) {
  var url = 'https://epqs.nationalmap.gov/v1/json?x='+lng+'&y='+lat+'&wkid=4326&units=Meters&includeDate=false';
  return fetch(url, {headers: {'Accept': 'application/json'}})
    .then(function(r){ return r.json(); })
    .then(function(d){
      return (d.value !== undefined && d.value !== '-1000000') ? parseFloat(d.value) : null;
    });
}

function fetchElevationProfile(we) {
  if (!we) return;
  var reachD = we.ppData['reach_len'];
  if (!reachD || !reachD.layer) return;
  var pts = reachD.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  if (!pts || pts.length < 2) return;
  if (!we.ppData['avg_slope']) we.ppData['avg_slope'] = {};
  we.ppData['avg_slope']._elevLoading = true;
  we.ppData['avg_slope']._elevProfile = null;
  we.ppData['avg_slope']._elevError = null;
  var m = PP_DEFS.filter(function(x){return x.id==='avg_slope';})[0];
  renderPMRow(m);
  var samples = sampleReachPts(pts, ELEV_SAMPLES);
  var promises = samples.map(function(p){ return fetchElevation(p.lat, p.lng); });
  // USGS's elevation service occasionally 500s on individual points, and when that
  // error response lacks CORS headers the fetch throws outright rather than just
  // resolving null — Promise.all() would fail the ENTIRE profile over one bad
  // sample. Promise.allSettled() lets the profile still compute from whatever
  // samples do succeed, so a partial USGS hiccup doesn't take out the whole feature.
  Promise.allSettled(promises).then(function(results) {
    var rejectedCount = results.filter(function(r){ return r.status === 'rejected'; }).length;
    var elevs = results.map(function(r){ return r.status === 'fulfilled' ? r.value : null; });
    var valid = elevs.filter(function(e){ return e !== null && !isNaN(e) && e > -100; });
    if (valid.length < 2) {
      we.ppData['avg_slope']._elevLoading = false;
      we.ppData['avg_slope']._elevError = rejectedCount > 0
        ? 'USGS elevation service is currently having issues — try again in a bit.'
        : 'No elevation data returned — outside USGS coverage?';
      renderPMRow(m);
      return;
    }
    var upstreamElev = elevs[0] !== null ? elevs[0] : valid[0];
    var downstreamElev = elevs[elevs.length-1] !== null ? elevs[elevs.length-1] : valid[valid.length-1];

    // If downstream is higher than upstream, the line is backwards — reverse it
    if (downstreamElev > upstreamElev) {
      var reachD2 = we.ppData['reach_len'];
      if (reachD2 && reachD2.layer) {
        var rPts = reachD2.layer.getLatLngs();
        if (rPts.length && Array.isArray(rPts[0])) rPts = rPts[0];
        rPts = rPts.slice().reverse();
        map.removeLayer(reachD2.layer);
        reachD2.layer = L.polyline(rPts, {color:mapColor('reach'), weight:2.5, dashArray:PRE_PROJECT_DASH, interactive:true}).bindTooltip('Reach length').addTo(map);
        elevs = elevs.slice().reverse();
        var tmp = upstreamElev; upstreamElev = downstreamElev; downstreamElev = tmp;
        setMapHint('Reach direction reversed to flow downstream ↓');
        setTimeout(function(){setMapHint('');}, 3000);
        // Rebuild buffers with corrected direction. Note updateAreaChBuffer() bails
        // out early (before its own addReachArrow() call) when channel width hasn't
        // been measured yet — which is the common case here, since elevation loads
        // while the user is likely still on the Stream Reach step — so refresh the
        // flow arrows explicitly rather than relying on that call to do it.
        updateAreaChBuffer(we); updateAreaFpBuffer(we);
        addReachArrow(we);
      }
    }

    var reachLenM = reachD.valueM || 1;
    var elevChangeM = upstreamElev - downstreamElev;
    var slopePct = (elevChangeM / reachLenM) * 100;
    var slopeDeg = Math.atan(elevChangeM / reachLenM) * (180 / Math.PI);
    we.ppData['avg_slope']._elevLoading = false;
    we.ppData['avg_slope']._elevProfile = elevs;
    we.ppData['avg_slope']._upstreamElev = upstreamElev;
    we.ppData['avg_slope']._downstreamElev = downstreamElev;
    we.ppData['avg_slope']._elevChangeM = elevChangeM;
    we.ppData['avg_slope']._slopePct = slopePct;
    we.ppData['avg_slope']._slopeDeg = slopeDeg;
    we.ppData['avg_slope'].value = slopeDeg.toFixed(3);
    renderPMRow(m); rerenderCalcs(); updatePPProgress(); wizardRefreshIfActive();
  }).catch(function() {
    we.ppData['avg_slope']._elevLoading = false;
    we.ppData['avg_slope']._elevError = 'Could not reach USGS elevation service — check connection.';
    renderPMRow(m); wizardRefreshIfActive();
  });
}

// Manual override for reach flow direction — elevation data isn't always available
// (USGS outage) or reliable (very flat reaches), so let the user flip it themselves
// rather than being stuck with whatever direction it happened to be drawn/detected in.
function flipReachDirection(weArg) {
  var we = weArg || getActiveWE();
  var rd = we && we.ppData['reach_len'];
  if (!rd || !rd.layer) return;
  var pts = rd.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  pts = pts.slice().reverse();
  map.removeLayer(rd.layer);
  rd.layer = L.polyline(pts, {color:mapColor('reach'), weight:2.5, dashArray:PRE_PROJECT_DASH, interactive:true}).bindTooltip('Reach length').addTo(map);

  // Keep an already-computed elevation profile in sync with the new direction
  // rather than leaving stale upstream/downstream stats from the old orientation.
  var sd = we.ppData['avg_slope'];
  if (sd && sd._elevProfile) {
    sd._elevProfile = sd._elevProfile.slice().reverse();
    var tmp = sd._upstreamElev; sd._upstreamElev = sd._downstreamElev; sd._downstreamElev = tmp;
    sd._elevChangeM = sd._upstreamElev - sd._downstreamElev;
    var reachLenM = rd.valueM || 1;
    sd._slopePct = (sd._elevChangeM / reachLenM) * 100;
    sd._slopeDeg = Math.atan(sd._elevChangeM / reachLenM) * (180 / Math.PI);
    sd.value = sd._slopeDeg.toFixed(3);
  }

  updateAreaChBuffer(we); updateAreaFpBuffer(we);
  addReachArrow(we);

  // Keep any already-drawn primary channel reach(es) oriented to match, same as
  // when they're first drawn (see orientPtsLikeReach in finishSOWDraw).
  var savedActivePCId = we.activePCId;
  we.primaryChannels.forEach(function(pc) {
    var sl = pc.sowLayers['pc-reach'];
    if (!sl || !sl.layer) return;
    var pcPts = sl.layer.getLatLngs();
    if (pcPts.length && Array.isArray(pcPts[0])) pcPts = pcPts[0];
    var oriented = orientPtsLikeReach(pcPts, pts);
    if (oriented !== pcPts) {
      sl.layer.setLatLngs(oriented);
      we.activePCId = pc.id;
      addPCReachArrow(we);
    }
  });
  we.activePCId = savedActivePCId;

  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  renderPMRow(m); rerenderCalcs(); updatePPProgress(); updateSOWCalcs();
}

// Manual override for the primary (designed) channel's own flow direction — same
// rationale as flipReachDirection() above, but for the pc-reach line drawn in the
// Primary Channel section rather than the pre-project reach.
function flipPCReachDirection(weArg) {
  var we = weArg || getActiveWE();
  var pc = we && getActivePC(we);
  var sl = pc && pc.sowLayers['pc-reach'];
  if (!sl || !sl.layer) return;
  var pts = sl.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  pts = pts.slice().reverse();
  map.removeLayer(sl.layer);
  var col = pcChannelColor(we, we.activePCId);
  var tipLabel = pc.name;
  sl.layer = L.polyline(pts, {color:col, weight:2.5, interactive:true}).bindTooltip(tipLabel).addTo(map);

  // Keep an already-computed elevation profile in sync with the new direction.
  var sd = pc.sowElev;
  if (sd && sd._profile) {
    sd._profile = sd._profile.slice().reverse();
    var tmp = sd._upstreamElev; sd._upstreamElev = sd._downstreamElev; sd._downstreamElev = tmp;
    sd._elevChangeM = sd._upstreamElev - sd._downstreamElev;
    var reachLenM = sl.valueM || 1;
    sd._slopePct = (sd._elevChangeM / reachLenM) * 100;
    sd._slopeDeg = Math.atan(sd._elevChangeM / reachLenM) * (180 / Math.PI);
    if (!pc.sowLayers['pc-slope']) pc.sowLayers['pc-slope'] = {};
    pc.sowLayers['pc-slope'].value = sd._slopeDeg.toFixed(3);
  }

  addPCReachArrow(we);
  updatePCBuffer(we);
  rerenderCalcs(); updateSOWCalcs();
  if (wizardMode) wizardRefreshIfActive();
}

function drawElevChart(canvasId, elevs) {
  var canvas = document.getElementById(canvasId);
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var w = canvas.offsetWidth || 280;
  canvas.width = w; canvas.height = 90;
  var h = canvas.height;
  // Convert metres → feet for display
  var elevsFt = elevs.map(function(e){ return (e !== null && !isNaN(e)) ? e * 3.28084 : null; });
  var valid = elevsFt.filter(function(e){ return e !== null; });
  if (!valid.length) return;
  var minE = Math.min.apply(null,valid), maxE = Math.max.apply(null,valid);
  var range = maxE - minE || 1;
  var pad = 4, labelW = 40;
  var chartW = w - labelW - pad, chartH = h - pad*2;

  ctx.clearRect(0, 0, w, h);

  // Y-axis labels (ft)
  ctx.fillStyle = '#5a7a9a'; ctx.font = '8px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(Math.round(maxE)+'ft', labelW-2, pad+8);
  ctx.fillText(Math.round(minE)+'ft', labelW-2, h-pad);

  // Grid lines
  ctx.strokeStyle = 'rgba(74,122,170,.35)'; ctx.lineWidth = 0.5;
  for (var g = 0; g <= 3; g++) {
    var gy = pad + (g/3)*chartH;
    ctx.beginPath(); ctx.moveTo(labelW, gy); ctx.lineTo(w-pad, gy); ctx.stroke();
  }

  // Gradient fill
  var grad = ctx.createLinearGradient(0, pad, 0, h-pad);
  grad.addColorStop(0, 'rgba(74,176,239,0.5)');
  grad.addColorStop(1, 'rgba(74,176,239,0.05)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  elevsFt.forEach(function(e, i) {
    var x = labelW + (i/(elevsFt.length-1))*chartW;
    var y = pad + (1 - ((e||minE)-minE)/range)*chartH;
    if (i===0) { ctx.moveTo(x, h-pad); ctx.lineTo(x,y); }
    else ctx.lineTo(x,y);
  });
  ctx.lineTo(labelW+chartW, h-pad); ctx.closePath(); ctx.fill();

  // Line
  ctx.strokeStyle = '#4ab0ef'; ctx.lineWidth = 1.5; ctx.lineJoin='round';
  ctx.beginPath();
  elevsFt.forEach(function(e, i) {
    var x = labelW + (i/(elevsFt.length-1))*chartW;
    var y = pad + (1 - ((e||minE)-minE)/range)*chartH;
    if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.stroke();

  // Upstream / downstream dots
  ctx.fillStyle = '#5ddba5';
  [[0, elevsFt[0]], [elevsFt.length-1, elevsFt[elevsFt.length-1]]].forEach(function(pair) {
    var x = labelW + (pair[0]/(elevsFt.length-1))*chartW;
    var y = pad + (1 - ((pair[1]||minE)-minE)/range)*chartH;
    ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2); ctx.fill();
  });
}

// Build elevation profile HTML for the primary channel (we.sowElev).
// Uses a wz-scoped canvas ID so it coexists with the expert-panel chart.
function buildSOWElevChartHTML(we) {
  if (!we) return '';
  var sd = getActivePC(we).sowElev || {};
  var canvasId = 'sow-elev-chart-wz-' + we.id;
  var h = '<div class="elev-panel">';
  h += '<div class="elev-title">&#9650; Elevation profile';
  if (sd._loading) {
    h += ' <span class="elev-loading">Querying USGS…</span></div>';
  } else if (sd._error) {
    h += '</div><div style="font-size:10px;color:var(--msow-error-soft,#c05050);padding:4px 0">'+sd._error+'</div>';
    h += '<button class="wz-action-btn secondary" style="margin-top:4px" onclick="fetchSOWElevationProfile(getActiveWE())">&#8635; Retry</button>';
  } else if (sd._profile) {
    h += '</div>';
    h += '<canvas id="'+canvasId+'" class="elev-chart" style="width:100%;height:90px;display:block"></canvas>';
    h += '<div class="elev-stats">';
    h += '<div class="elev-stat"><div class="elev-stat-label">Upstream</div><div class="elev-stat-val">'+Math.round((sd._upstreamElev||0)*3.28084)+' ft</div></div>';
    h += '<div class="elev-stat"><div class="elev-stat-label">Downstream</div><div class="elev-stat-val">'+Math.round((sd._downstreamElev||0)*3.28084)+' ft</div></div>';
    h += '<div class="elev-stat"><div class="elev-stat-label">Drop</div><div class="elev-stat-val">'+Math.round(Math.abs(sd._elevChangeM||0)*3.28084)+' ft</div></div>';
    h += '<div class="elev-stat"><div class="elev-stat-label">Slope</div><div class="elev-stat-val">'+(sd._slopeDeg||0).toFixed(2)+'° / '+(sd._slopePct||0).toFixed(2)+'%</div></div>';
    h += '</div>';
  } else {
    h += '</div><div class="elev-loading">Fetching elevation profile…</div>';
  }
  h += '</div>';
  return h;
}

function buildElevChartHTML(weId) {
  var we = getWE(weId); if (!we) return '';
  var sd = we.ppData['avg_slope'] || {};
  var canvasId = 'elev-chart-'+weId;
  var h = '<div class="elev-panel">';
  h += '<div class="elev-title">&#9650; Elevation profile';
  if (sd._elevLoading) {
    h += ' <span class="elev-loading">Querying USGS elevation service…</span></div>';
  } else if (sd._elevError) {
    h += '</div><div style="font-size:10px;color:var(--msow-error-soft,#c05050);padding:4px 0">'+sd._elevError+'</div>';
    h += '<button class="pm-draw-btn" style="font-size:10px;margin-top:4px" onclick="fetchElevationProfile(getWE(\''+weId+'\'))">&#8635; Retry</button>';
  } else if (sd._elevProfile) {
    h += '</div>';
    h += '<canvas id="'+canvasId+'" class="elev-chart" style="width:100%;height:90px;display:block"></canvas>';
    h += '<div class="elev-stats">';
    h += '<div class="elev-stat"><div class="elev-stat-label">Upstream</div><div class="elev-stat-val">'+Math.round((sd._upstreamElev||0)*3.28084)+' ft</div></div>';
    h += '<div class="elev-stat"><div class="elev-stat-label">Downstream</div><div class="elev-stat-val">'+Math.round((sd._downstreamElev||0)*3.28084)+' ft</div></div>';
    h += '<div class="elev-stat"><div class="elev-stat-label">Drop</div><div class="elev-stat-val">'+Math.round(Math.abs(sd._elevChangeM||0)*3.28084)+' ft</div></div>';
    h += '<div class="elev-stat"><div class="elev-stat-label">Slope</div><div class="elev-stat-val">'+(sd._slopeDeg||0).toFixed(2)+'° / '+(sd._slopePct||0).toFixed(2)+'%</div></div>';
    h += '</div>';
    var profileSnap = sd._elevProfile;
    // Chart drawn synchronously in renderPMRow after innerHTML is set
  } else {
    h += '</div>';
    h += '<div class="elev-loading">Fetching elevation profile…</div>';
  }
  h += '</div>';
  return h;
}

function rerenderCalcs(){
  PP_DEFS.forEach(function(m){if(m.method==='calc')renderPMRow(m);});
  // Re-render prerequisite-gated measured metrics so their draw buttons
  // appear/disappear immediately when reach or area_ch changes.
  ['ch_width','fp_left','fp_right'].forEach(function(id){
    var m=PP_DEFS.filter(function(x){return x.id===id;})[0];
    if(m) renderPMRow(m);
  });
}

// ── PP drawing ────────────────────────────────────────────────────────────
function startPPDraw(metricId,idx) {
  var we=getActiveWE();if(!we)return;
  // Guard: if editing vertices on a shape, confirm before discarding unsaved edits
  if(lineEditing) {
    if(!confirm('You have unsaved vertex edits. Discard them and start a new drawing?')) return;
    cancelLineEdit();
  }
  // Guard: if vertices are already placed for a different metric, confirm before discarding
  if(drawPts.length > 0 && ppDrawing && ppDrawing.metricId !== metricId) {
    if(!confirm('You have an active drawing in progress. Cancel it and start a new one?')) return;
  }
  // Un-highlight any metric whose button is currently yellow before switching
  var prevDrawing = ppDrawing;
  if(reachAutoDetecting){cancelReachAutoDetect();}
  if(reachTrimming){cancelReachTrimMode();}
  if(reachExtending){cancelReachExtend();}
  ppDrawing={metricId:metricId,idx:idx,weId:activeWEId};
  if(prevDrawing && prevDrawing.metricId !== metricId) {
    var prevM = PP_DEFS.filter(function(x){return x.id===prevDrawing.metricId;})[0];
    if(prevM) renderPMRow(prevM);
  }
  sowDrawing=null; pendingStructPoint=null; drawPts=[];clearPreview();
  document.getElementById('mapwrap').classList.add('drawing');
  var m=PP_DEFS.filter(function(x){return x.id===metricId;})[0];
  var msg=m.geo==='polygon'?'Click vertices — double-click to close':(m.multi>0||m.segment)?'Click start then end point':'Click vertices — double-click to finish';
  if(WIDTH_PERP_METRICS[m.id] && widthRefReachPts(we, m.id)) msg='Click one bank of the channel — the measurement is drawn perpendicular to the reach';
  if(m.id==='fp_left'||m.id==='fp_right') msg='Click along the <b>outer edge</b> of the floodplain — double-click to finish. Inner edge auto-completes along channel buffer.';
  setMapHint(msg); renderPMRow(m);
}

// Called by the "Done" button on the map — routes to the active draw finisher
// Leave a design (sowDrawing) draw without finishing it. startSOWDraw() takes the
// existing shape off the map (its data stays in sowLayers), so put it back —
// with its label and, for the primary channel, its flow arrows — instead of
// leaving a shape that's still in the data but missing from the map. No wizard
// refresh here; callers do that (cancelAllDrawModes runs mid-render).
function cancelSOWDraw() {
  var d = sowDrawing; if (!d) return;
  sowDrawing = null; drawPts = []; clearPreview();
  document.getElementById('mapwrap').classList.remove('drawing');
  document.querySelectorAll('.draw-btn').forEach(function(b){ b.classList.remove('active'); });
  setMapHint('');
  var we = getWE(d.weId); if (!we) return;
  var sl = sowOwner(we, d.id).sowLayers[d.id];
  if (!sl || !sl.layer) return;
  if (!map.hasLayer(sl.layer)) map.addLayer(sl.layer);
  if (sl._labelMarker && labelsVisible && !map.hasLayer(sl._labelMarker)) map.addLayer(sl._labelMarker);
  if (d.id === 'pc-reach') addPCReachArrow(we);
}

// Done with too few points used to do nothing at all (both finish functions just
// return), leaving the user stuck in drawing mode — and Esc had no case for a
// design draw either. Now: no points yet = cancel (keeps any existing shape);
// some points = say how many more are needed.
function drawTooFewPts() {
  var geo = ppDrawing ? (PP_DEFS.filter(function(x){ return x.id === ppDrawing.metricId; })[0] || {}).geo
          : sowDrawing ? sowDrawing.geo : null;
  var need = geo === 'polygon' ? 3 : (geo === 'line' || geo === 'segment') ? 2 : 0;
  return need && drawPts.length < need ? need : 0;
}

function finishActiveDraw() {
  var need = (ppDrawing || sowDrawing) ? drawTooFewPts() : 0;
  if (need) {
    if (!drawPts.length) {
      if (sowDrawing) cancelSOWDraw();
      else { ppDrawing = null; clearPreview(); document.getElementById('mapwrap').classList.remove('drawing'); setMapHint(''); }
      if (wizardMode) wizardRefreshIfActive();
    } else {
      setMapHint('Place at least ' + need + ' points to finish — or press Esc to cancel');
    }
    return;
  }
  if (structStamp) { stopStructStamp(); }
  else if (ppDrawing)   { finishPPDraw(); }
  else if (sowDrawing)  { finishSOWDraw(); }
  else if (chuDrawing)  { commitCHUSplit(); }
  else if (crDrawing)   { finishCRDraw(); }
  // The reach pre-trim "extend" step (Step 2) shows the generic #draw-done-btn pill
  // via the same .drawing class as everything above, but had no case here — clicking
  // it silently did nothing, and "Pick endpoints" in the sidebar was the only working
  // way out. Route Done to the same place Pick endpoints goes.
  else if (preReachExtend) { proceedToTrim(); }
}

function finishPPDraw() {
  if(!ppDrawing)return;
  var m=PP_DEFS.filter(function(x){return x.id===ppDrawing.metricId;})[0];if(!m)return;
  if(m.geo==='line'&&drawPts.length<2)return;
  if(m.geo==='polygon'&&drawPts.length<3)return;
  // Don't clearPreview() here — defer it until after the final layer is on the map
  // so there's no visible frame gap where nothing is shown.
  var we=getWE(ppDrawing.weId);if(!we)return;
  var pts=drawPts.slice();drawPts=[];
  var NO_CLIP_PP = {perimeter:1, ch_width:1, pc_ch_width:1};
  if(!NO_CLIP_PP[m.id]) pts=clipPtsToPerimeter(we,pts,m.geo);
  if (!pts) {
    ppDrawing=null;
    clearPreview();
    document.getElementById('mapwrap').classList.remove('drawing');
    setMapHint('That falls entirely outside your project boundary — not saved. Try drawing again inside the boundary.');
    renderPMRow(m);
    if (wizardMode) wizardRefreshIfActive();
    return;
  }
  var col=PP_COLOR[m.geo]||'#c07820';
  // perimeter/area_ch otherwise fall through to the generic PP_COLOR[m.geo]
  // polygon fallback and would collide (both 'polygon'-geo, same hex) — give
  // each its own role. fp_left/fp_right share the plain floodplain role (see
  // MAP_COLOR_ROLES) — this branch itself is dead today (fp_left/fp_right
  // are never reached from WIZARD_STEPS), kept only as a defensive fallback.
  if(m.id==='perimeter') col=mapColor('boundary');
  if(m.id==='area_ch') col=mapColor('channel');
  if(m.id==='fp_left') col=mapColor('floodplain');
  if(m.id==='fp_right') col=mapColor('floodplain');
  if(!ppOwner(we,m.id).ppData[m.id])ppOwner(we,m.id).ppData[m.id]={};
  // fp_poly/pc_fp are geo:'polygon' but need their own channel-subtraction commit path
  // rather than the generic polygon handling below — check them before the geo branch.
  if (m.id === 'fp_poly') {
    ppDrawing=null;
    document.getElementById('mapwrap').classList.remove('drawing');
    setMapHint('');
    clearPreview();
    commitFpPoly(we, pts);
    rerenderCalcs(); updatePPProgress(); updateSOWCalcs();
    if (wizardMode) wizardRefreshIfActive();
    return;
  }
  if (m.id === 'pc_fp') {
    ppDrawing=null;
    document.getElementById('mapwrap').classList.remove('drawing');
    setMapHint('');
    clearPreview();
    commitPCFP(we, pts);
    rerenderCalcs(); updatePPProgress(); updateSOWCalcs();
    if (wizardMode) wizardRefreshIfActive();
    return;
  }
  if(m.multi>0) {
    var mOwner = ppOwner(we, m.id).ppData[m.id];
    if(!mOwner.lines)mOwner.lines=[];
    // Remove old layer if it exists, keeping a bank height already entered for it
    var oldLine = mOwner.lines[ppDrawing.idx];
    if(oldLine&&oldLine.layer) map.removeLayer(oldLine.layer);
    mOwner.lines[ppDrawing.idx]={layer:widthLineLayer(we, m.id, pts, ppDrawing.idx), pts:pts, lengthM:geoLen(pts), bankHt: oldLine ? oldLine.bankHt : undefined};
    if (m.id === 'pc_ch_width') {
      clearPreview(); ppDrawing=null;
      document.getElementById('mapwrap').classList.remove('drawing');
      setMapHint('');
      syncPCWidthFromLines(we);
      return;
    }
  } else if(m.geo==='line') {
    if(m.id==='reach_len' && we.ppData[m.id] && we.ppData[m.id].layer && !confirmReachChange(we)) {
      ppDrawing=null; document.getElementById('mapwrap').classList.remove('drawing'); setMapHint(''); return;
    }
    // fp_left / fp_right: build closed polygon from outer line + channel buffer arc
    if (m.id === 'fp_left' || m.id === 'fp_right') {
      ppDrawing=null;
      document.getElementById('mapwrap').classList.remove('drawing');
      setMapHint('');
      var fpResult = buildFpFromOuterLine(we, pts);
      clearPreview();
      commitFpSide(we, m.id, fpResult.poly, fpResult.side);
      rerenderCalcs(); updateSOWCalcs();
      return;
    }
    if(we.ppData[m.id].layer)map.removeLayer(we.ppData[m.id].layer);
    we.ppData[m.id].layer=L.polyline(pts,{color:col,weight:2,dashArray:'4,3',interactive:true}).bindTooltip(m.label).addTo(map);
    we.ppData[m.id].valueM=geoLen(pts);
  } else {
    if(we.ppData[m.id].layer)map.removeLayer(we.ppData[m.id].layer);
    var polyStyle = m.id==='perimeter'
      ? {color:col, fillOpacity:0, weight:2, dashArray:'8 5', interactive:false}
      : {color:col, fillColor:col, fillOpacity:.18, weight:2, interactive:true};
    we.ppData[m.id].layer=L.polygon(pts,polyStyle).bindTooltip(m.label).addTo(map);
    we.ppData[m.id].valueM=geoAreaM2(pts);
    // if this is area_ch or area_fp, mark as user-drawn and hide the buffer
    if(m.id==='area_ch'||m.id==='area_fp'){
      we.ppData[m.id].userDrawn=true;
      if(we.ppData[m.id].bufferLayer){map.removeLayer(we.ppData[m.id].bufferLayer);we.ppData[m.id].bufferLayer=null;}
      if(m.id==='area_ch') updateAreaFpBuffer(getWE(we.id));
      if(m.id==='area_fp') {
        // Store boundary and rebuild as donut (minus channel)
        we.ppData[m.id]._fpBoundaryDrawn = true;
        we.ppData[m.id]._fpBoundaryPts = pts;
        // Remove the raw polygon — donut will replace it
        if(we.ppData[m.id].layer){map.removeLayer(we.ppData[m.id].layer);we.ppData[m.id].layer=null;}
        we.ppData[m.id].userDrawn = false; // donut layer is the display layer
        updateAreaFpBuffer(getWE(we.id));
      }
    }
  }
  clearPreview(); // deferred from top of function — final layer is on the map now, no gap
  ppDrawing=null;
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
  renderPMRow(m);rerenderCalcs();updatePPProgress();updateSOWCalcs();
  updateAreaChBuffer(getWE(we.id));
  updateAreaFpBuffer(getWE(we.id));
  if(m.id==='reach_len') addReachArrow(getWE(we.id));
  if(m.id==='perimeter') { reClipReachToPerimeter(getWE(we.id)); reClipPCReach(getWE(we.id)); reClipFpPolyToPerimeter(getWE(we.id)); reClipPCFPToPerimeter(getWE(we.id)); }
  if(m.id==='reach_len') {
    updateWELabel(getWE(we.id), true);
    setTimeout(function(){ fetchElevationProfile(getWE(we.id)); }, 300);
  }
}

// ── Reach direction arrow(s) ──────────────────────────────────────────────
// At each of 25/50/75% along the reach, place one arrow — or, if the channel/
// buffer polygon there is wide enough on screen at the current zoom, a row of
// evenly-spaced arrows fanned across that width instead (all same bearing).
// Re-run on zoomend (see refreshAllFlowArrows) since "wide enough" is judged
// in screen pixels, which changes with zoom even though the geometry doesn't.
function widthPolyPts(d) {
  if (!d) return null;
  var layer = d.layer || d.bufferLayer;
  if (!layer) return null;
  var pts = layer.getLatLngs();
  return (pts.length && Array.isArray(pts[0])) ? pts[0] : pts;
}

// Position + bearing + perpendicular unit vector + real-world width (meters) at
// arc-length fraction t along reachPts, measured against widthPts if given.
function flowArrowCrossSection(reachPts, widthPts, t) {
  var cumLen = [0];
  for (var i = 1; i < reachPts.length; i++) {
    var dlat = reachPts[i].lat - reachPts[i-1].lat, dlng = reachPts[i].lng - reachPts[i-1].lng;
    cumLen.push(cumLen[i-1] + Math.sqrt(dlat*dlat + dlng*dlng));
  }
  var total = cumLen[cumLen.length-1];
  if (total === 0) return null;
  var target = total * t, seg = 0;
  for (var k = 1; k < cumLen.length; k++) { if (cumLen[k] >= target) { seg = k-1; break; } }
  var segLen = cumLen[seg+1] - cumLen[seg];
  var segT = segLen > 0 ? (target - cumLen[seg]) / segLen : 0;
  var p1 = reachPts[seg], p2 = reachPts[seg+1];
  var pos = {lat: p1.lat + segT*(p2.lat-p1.lat), lng: p1.lng + segT*(p2.lng-p1.lng)};

  var lat1 = p1.lat*Math.PI/180, lat2 = p2.lat*Math.PI/180, dLngRad = (p2.lng-p1.lng)*Math.PI/180;
  var y = Math.sin(dLngRad)*Math.cos(lat2);
  var x = Math.cos(lat1)*Math.sin(lat2) - Math.sin(lat1)*Math.cos(lat2)*Math.cos(dLngRad);
  var brgDeg = Math.atan2(y,x)*180/Math.PI;

  // Perpendicular unit vector (degree-equivalent space) + width via raycast
  // against widthPts, mirroring calcCrossWidthCore's approach — kept separate
  // from that function since it also needs the direction vector, not just width.
  //
  // The raycast tests the PERPENDICULAR LINE through `pos`, unbounded in both
  // directions — it has no idea "the channel edge" should be near `pos`, only that
  // some edge of widthPts crosses that infinite line somewhere. If widthPts no
  // longer actually corresponds to the reach at this point (channel width was
  // measured/drawn before the reach was later edited, extended, or reshaped —
  // ordinary and easy to hit in practice, no self-intersection required), a hit can
  // land hundreds of meters away and still get accepted as "the near bank." Confirmed
  // directly: a stale width polygon ~300–400m off produced an 800m "channel width,"
  // fanning flow arrows out into open ground far from the actual reach.
  // MAX_HALF_WIDTH_M bounds how far a hit may be from `pos` before it's discarded —
  // generous enough for any real channel this tool measures, but small enough that a
  // mismatched/stale width polygon reliably fails the check. A rejected hit just
  // means widthM stays null, which buildFlowArrowMarkers already treats as "draw one
  // arrow centered on the reach" — the safe fallback, never a wrongly-fanned one.
  var MAX_HALF_WIDTH_M = 300;
  var widthM = null, pLat = 0, pLng = 0;
  var midLat = (p1.lat+p2.lat)/2, cosLat = Math.cos(midLat*Math.PI/180);
  var dLat = p2.lat-p1.lat, dLngC = (p2.lng-p1.lng)*cosLat;
  var sLen = Math.sqrt(dLat*dLat+dLngC*dLngC);
  if (sLen > 1e-10 && widthPts && widthPts.length >= 3) {
    pLat = -dLngC/sLen; pLng = dLat/sLen/cosLat;
    var hits = [], n = widthPts.length;
    var maxHalfWidthDeg = MAX_HALF_WIDTH_M / 111320;
    for (var wi = 0; wi < n; wi++) {
      var A = widthPts[wi], B = widthPts[(wi+1)%n];
      var edgeLat = B.lat-A.lat, edgeLng = B.lng-A.lng;
      var cross = pLat*edgeLng - pLng*edgeLat;
      if (Math.abs(cross) < 1e-14) continue;
      var s = ((A.lat-pos.lat)*edgeLng - (A.lng-pos.lng)*edgeLat) / cross;
      var u = ((A.lat-pos.lat)*pLng - (A.lng-pos.lng)*pLat) / cross;
      if (u >= 0 && u <= 1 && Math.abs(s) <= maxHalfWidthDeg) hits.push(s);
    }
    if (hits.length >= 2) {
      hits.sort(function(a,b){return a-b;});
      var neg=null, pos2=null;
      for (var h=0; h<hits.length; h++) {
        if (hits[h] <= 0 && (neg===null || hits[h] > neg)) neg = hits[h];
        if (hits[h] >= 0 && (pos2===null || hits[h] < pos2)) pos2 = hits[h];
      }
      if (neg !== null && pos2 !== null) widthM = Math.abs(pos2-neg) * 111320;
    }
  }
  return {pos:pos, brgDeg:brgDeg, pLat:pLat, pLng:pLng, widthM:widthM};
}

// `hollow` draws the arrow as an outline only (no fill) instead of solid —
// needed once 'reach' became the single color role shared by the pre-project
// reach line and the design channel (see MAP_COLOR_ROLES): with color no
// longer telling the two phases' arrows apart, this does. A dashed outline
// was tried first (matching PRE_PROJECT_DASH's polygon/line convention) but
// at the arrow's actual ~18px on-map size the dashes were too fine to read —
// confirmed by rendering both at real size side by side. An open vs. filled
// triangle reads clearly even that small.
function makeFlowArrowIcon(brgDeg, colorHex, hollow) {
  var fill = hollow ? 'none' : colorHex;
  var stroke = hollow ? colorHex : '#fff';
  var strokeWidth = hollow ? 2 : 1.5;
  var html = '<div style="transform:rotate('+brgDeg+'deg);width:22px;height:22px;display:flex;align-items:center;justify-content:center;margin-left:-11px;margin-top:-11px">' +
    '<svg width="18" height="18" viewBox="0 0 18 18"><polygon points="9,0 17,18 9,12 1,18" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+strokeWidth+'" stroke-linejoin="round"/></svg></div>';
  return L.divIcon({ className: '', html: html, iconSize: [0, 0], iconAnchor: [0, 0] });
}

var FLOW_ARROW_SPACING_PX = 28;
var FLOW_ARROW_MAX_COUNT = 5;
var FLOW_ARROW_MIN_FAN_PX = 50; // below this on-screen width, just one centered arrow

function buildFlowArrowMarkers(reachLayer, widthD, colorHex, hollow) {
  if (!reachLayer) return [];
  var reachPts = reachLayer.getLatLngs();
  if (reachPts.length && Array.isArray(reachPts[0])) reachPts = reachPts[0];
  if (!reachPts || reachPts.length < 2) return [];
  var wPts = widthPolyPts(widthD);
  var markers = [];
  [0.25, 0.5, 0.75].forEach(function(t) {
    var cs = flowArrowCrossSection(reachPts, wPts, t);
    if (!cs) return;
    var metersPerPixel = 156543.03392 * Math.cos(cs.pos.lat*Math.PI/180) / Math.pow(2, map.getZoom());
    var pixelWidth = cs.widthM ? cs.widthM / metersPerPixel : 0;
    var count = pixelWidth < FLOW_ARROW_MIN_FAN_PX ? 1 : Math.min(FLOW_ARROW_MAX_COUNT, Math.max(2, Math.floor(pixelWidth / FLOW_ARROW_SPACING_PX)));
    if (count <= 1) {
      markers.push(L.marker([cs.pos.lat, cs.pos.lng], {icon: makeFlowArrowIcon(cs.brgDeg, colorHex, hollow), interactive:false}).addTo(map));
      return;
    }
    // Evenly space `count` arrows across [-widthM/2, +widthM/2] around the centerline point.
    for (var i = 0; i < count; i++) {
      var frac = (i / (count - 1)) - 0.5; // -0.5..0.5
      var offsetM = frac * cs.widthM;
      var offsetUnits = offsetM / 111320;
      var lat = cs.pos.lat + cs.pLat * offsetUnits;
      var lng = cs.pos.lng + cs.pLng * offsetUnits;
      markers.push(L.marker([lat, lng], {icon: makeFlowArrowIcon(cs.brgDeg, colorHex, hollow), interactive:false}).addTo(map));
    }
  });
  return markers;
}

// Flow-direction arrows are stashed on their owning shape two ways: the full
// array (_arrowMarkers, the actual Leaflet layers on the map) and a single
// legacy reference (_arrowMarker) some older call sites still read. The same
// bug — clearing one but not the other, leaving arrows stranded on the map —
// recurred three times (commits 5ce5bef, 624b15e) before landing here as the
// one place that owns both fields together. Safe to call on any holder,
// including one that never had arrows (no-op).
function clearFlowArrows(holder) {
  if (!holder) return;
  if (holder._arrowMarkers) { holder._arrowMarkers.forEach(function(m){ if(m) map.removeLayer(m); }); holder._arrowMarkers = null; }
  if (holder._arrowMarker) { map.removeLayer(holder._arrowMarker); holder._arrowMarker = null; }
}

// Fans a shape's already-built flow arrows to a given opacity without rebuilding
// them — for hiding them during vertex-drag edits (0) and restoring afterward (1),
// or fading with the rest of the pre-project layers (any value in between).
function setFlowArrowOpacity(holder, opacity) {
  if (holder && holder._arrowMarkers) holder._arrowMarkers.forEach(function(a){ if(a) a.setOpacity(opacity); });
}

function addReachArrow(we) {
  var rd = we && we.ppData['reach_len'];
  clearFlowArrows(rd);
  if(!rd || !rd.layer) return;
  var markers = buildFlowArrowMarkers(rd.layer, we.ppData['area_ch'], mapColor('reach'), true);
  if (!markers.length) return;
  // Match the reach LINE's own actual displayed state, not the global ppLayersVisible
  // flag directly — the Draw reaches wizard step re-adds the line to the map as a design
  // reference even while ppLayersVisible is false (see wizardAutoActivate's 'reaches'
  // case), and refreshAllFlowArrows() rebuilds every reach's arrows on every zoom/pan
  // regardless of wizard step. Checking the flag directly meant that re-added
  // reference line's arrows got silently hidden again by the very next zoom or pan —
  // confirmed live: fixing wizardAutoActivate's one-time re-add wasn't enough, the
  // arrows vanished again the moment the map moved. Checking the line's own map
  // membership instead makes the arrows self-correct against whatever actually
  // governs the line's visibility, one-time re-add or otherwise.
  if (!map.hasLayer(rd.layer)) markers.forEach(function(mk){ map.removeLayer(mk); });
  rd._arrowMarkers = markers;
  rd._arrowMarker = markers[Math.floor(markers.length/2)]; // keep reference for legacy code
}

function addPCReachArrow(we) {
  var sl = we && getActivePC(we).sowLayers['pc-reach'];
  clearFlowArrows(sl);
  if (!sl || !sl.layer) return;
  sl._arrowMarkers = buildFlowArrowMarkers(sl.layer, getActivePC(we).sowLayers['pc-area'], pcChannelColor(we, we.activePCId));
  // As for addReachArrow: a reach hidden in the legend keeps its arrows hidden, and a
  // faded one keeps them faded, when a zoom rebuilds them.
  var op = sl.layer.options.opacity;
  sl._arrowMarkers.forEach(function(mk){ if (!map.hasLayer(sl.layer)) map.removeLayer(mk); else if (op < 1) mk.setOpacity(op); });
}

// Pixel width depends on zoom even when the geometry hasn't changed — re-fan
// every work element's/primary channel's flow arrows whenever the zoom changes.
function refreshAllFlowArrows() {
  workElements.forEach(function(w) {
    if (w.ppData['reach_len'] && w.ppData['reach_len'].layer) addReachArrow(w);
    (w.primaryChannels||[]).forEach(function(pc) {
      if (pc.sowLayers['pc-reach'] && pc.sowLayers['pc-reach'].layer) {
        var savedActivePCId = w.activePCId;
        w.activePCId = pc.id;
        addPCReachArrow(w);
        w.activePCId = savedActivePCId;
      }
    });
  });
}

function clearPPGeom(id) {
  var we=getActiveWE();if(!we)return;var d=ppOwner(we,id).ppData[id];if(!d)return;
  if(id==='reach_len' && d.layer && !confirmReachChange(we)) return;
  if(d.layer){map.removeLayer(d.layer);d.layer=null;d.valueM=0;}
  if(id==='reach_len') clearFlowArrows(d);
  if(id==='pc_fp'){d._pts=null;d._editingBoundary=false;refreshDesignedFloodplains(we);} // others may get ground back
  if(id==='area_ch'){d.userDrawn=false;updateAreaChBuffer(we);updateAreaFpBuffer(we);}
  if(id==='area_fp'){
    d.userDrawn=false;
    d._fpBoundaryDrawn=false;
    d._fpBoundaryPts=null;
    if(d._donutLayer){map.removeLayer(d._donutLayer);d._donutLayer=null;}
    updateAreaFpBuffer(we);
  }
  var m=PP_DEFS.filter(function(x){return x.id===id;})[0];
  renderPMRow(m);rerenderCalcs();updatePPProgress();
}

function clearPPLine(id,idx) {
  var we=getActiveWE();if(!we)return;var d=ppOwner(we,id).ppData[id];if(!d||!d.lines||!d.lines[idx])return;
  if(d.lines[idx].layer)map.removeLayer(d.lines[idx].layer);d.lines[idx]=null;
  var m=PP_DEFS.filter(function(x){return x.id===id;})[0];
  renderPMRow(m);rerenderCalcs();updatePPProgress();
  if (id === 'pc_ch_width') { syncPCWidthFromLines(we); return; }
  updateAreaChBuffer(we);
  updateAreaFpBuffer(we);
}

// ── PP highlight/zoom ─────────────────────────────────────────────────────
function ppLayersFor(id) {
  var we=getActiveWE();if(!we)return[];var d=ppOwner(we,id).ppData[id];if(!d)return[];
  var out=[];if(d.layer)out.push(d.layer);if(d.bufferLayer)out.push(d.bufferLayer);if(d.lines)d.lines.forEach(function(l){if(l&&l.layer)out.push(l.layer);});return out;
}
function highlightPP(id) {
  PP_DEFS.forEach(function(m){ppLayersFor(m.id).forEach(function(layer){if(!layer.setStyle)return;var active=m.id===id;if(m.geo==='polygon'){if(m.id==='perimeter'){layer.setStyle({weight:active?3:2,fillOpacity:active?0.2:0,opacity:active?1:.5});}else{layer.setStyle({weight:active?3:1,fillOpacity:active?.4:.18,opacity:active?1:.35});}}else layer.setStyle({weight:active?4:1.5,opacity:active?1:.35});});});
}
function unhighlightPP() {
  PP_DEFS.forEach(function(m){ppLayersFor(m.id).forEach(function(layer){if(!layer.setStyle)return;if(m.geo==='polygon'){if(m.id==='perimeter')layer.setStyle({weight:2,fillOpacity:0,opacity:1});else layer.setStyle({weight:2,fillOpacity:.18,opacity:1});}else layer.setStyle({weight:2,opacity:1});});});
}
function zoomToPP(id) {
  var layers=ppLayersFor(id);if(!layers.length)return;var bounds=null;
  layers.forEach(function(layer){try{var b=layer.getBounds?layer.getBounds():null;if(b)bounds=bounds?bounds.extend(b):b;}catch(e){}});
  if(bounds&&bounds.isValid())map.fitBounds(bounds,{padding:[50,50]});
}

// ── Work side ─────────────────────────────────────────────────────────────
function renderWorkSide() {
  var we=getActiveWE();if(!we)return;
  var el=document.getElementById('work-side');
  // Build tab bar from WE types
  var tabHtml='<div class="work-wt-tabs">';
  we.types.forEach(function(t,i){
    tabHtml+='<div class="work-wt-tab'+(i===0?' active':'')+'" id="wttab-'+t+'" onclick="showWorkTab(\''+t+'\')">'+'<span class="wt-dot-sm" style="background:'+TYPE_COLORS[t]+'"></span>'+{pc:'Primary channel',fp:'Floodplain',rr:'Riparian'}[t]+'</div>';
  });
  tabHtml+='</div><div id="work-content">';
  we.types.forEach(function(t,i){
    tabHtml+='<div class="wt-panel'+(i===0?' active':'')+'" id="panel-'+t+'">';
    tabHtml+=buildWorkPanelHTML(t,we);
    tabHtml+='</div>';
  });
  tabHtml+='</div>';
  el.innerHTML=tabHtml;
  // Attach events for highlight/zoom rows
  el.querySelectorAll('.f-row.has-draw').forEach(function(row){
    var id=row.getAttribute('data-draw-id');if(!id)return;
    row.onmouseenter=function(){highlightSOW(id);};
    row.onmouseleave=function(){unhighlightSOW();};
    row.onclick=function(e){var tag=e.target.tagName.toUpperCase();if(tag==='BUTTON'||tag==='INPUT'||tag==='SELECT')return;zoomToSOW(id);};
  });
  // Render existing structure lists
  ['cms','mcs','css'].forEach(function(t){renderStructures(t);});
  renderFPStructures();
  // Render CHU units if present
  var pcForRender = getActivePC(we);
  if (pcForRender.chuUnits && pcForRender.chuUnits.length) renderCHUUnits(we);
  updateSOWCalcs();
  restoreFInputValues(we);
  renderChannelReaches();
  // Restore elevation profile chart if already fetched
  if (pcForRender.sowElev && pcForRender.sowElev._profile) {
    setTimeout(function(){ updateSOWSlopePanel(we); }, 50);
  }
}

function showWorkTab(t) {
  var we=getActiveWE();if(!we)return;
  we.types.forEach(function(wt){
    var tab=document.getElementById('wttab-'+wt);var panel=document.getElementById('panel-'+wt);
    if(tab)tab.classList.toggle('active',wt===t);
    if(panel)panel.classList.toggle('active',wt===t);
  });
}

function buildWorkPanelHTML(t, we) {
  if(t==='pc') return buildPCPanelHTML(we);
  if(t==='fp') return buildFPPanelHTML(we);
  if(t==='rr') return buildRRPanelHTML(we);
  return '';
}

function fRow(label, id, geo, drawLabel) {
  return '<div class="f-row has-draw" data-draw-id="'+id+'"><label>'+label+'</label>' +
    '<button class="draw-btn" id="dbtn-'+id+'" onclick="startSOWDraw(\''+id+'\',\''+geo+'\',\''+label+'\')">'+drawLabel+'</button>' +
    '<div id="dr-'+id+'"></div></div>';
}
function fInput(label, id) {
  return '<div class="f-row"><esa-text-field label="'+label+'" type="number" id="f-'+id+'" placeholder="0" size="sm" onchange="onFInputChange(\''+id+'\',this.value)"></esa-text-field></div>';
}
function fCalc(label, id) {
  return '<div class="f-row"><label>'+label+'</label><div class="f-calc" id="calc-'+id+'">—</div></div>';
}
function secOpen(title) { return '<div class="wt-section"><div class="wt-sec-head" onclick="toggleSec(this)">'+title+' <span>&#9660;</span></div><div class="wt-sec-body open">'; }
function secClosed(title) { return '<div class="wt-section"><div class="wt-sec-head" onclick="toggleSec(this)">'+title+' <span>&#9660;</span></div><div class="wt-sec-body">'; }
function secEnd() { return '</div></div>'; }

function buildPCPanelHTML(we) {
  var h='';
  h+=secOpen('Wood structures');
  h+=fCalc('Total # large logs (>12&quot; dia, 15\' len)','large-logs');
  h+=fCalc('Total # small logs (&lt;12&quot; dia, 15\' len)','small-logs');
  h+='<div style="font-size:10px;color:var(--msow-helper-text,#7a96b0);margin-bottom:6px;font-style:italic">Totals calculated from structures below.</div>';
  h+='<div id="structs-list"></div>';
  h+='<button class="add-entry-btn" onclick="addStructure()">+ Add structure</button>';
  h+=secEnd();
  h+=secClosed('Channel habitat units');
  h+='<div id="chu-panel">';
  h+='<div class="f-row" style="flex-direction:column;align-items:flex-start;gap:6px">';
  h+='<div style="font-size:11px;color:var(--msow-helper-text,#7a96b0);line-height:1.5">Draw perpendicular split lines across the channel to divide it into channel habitat units (CHUs). Units follow a <b>riffle → pool → glide → run</b> sequence — click any unit type button to auto-assign the full sequence. Selecting a unit type on one unit sets all others relative to it.</div>';
  h+='<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px;font-size:10px;color:var(--msow-desc-text,#5a7a9a)">';
  h+='<span style="color:#7ab8df">&#9632; Riffle</span><span>— shallow, fast, turbulent water over coarse substrate</span>';
  h+='</div>';
  h+='<div style="display:flex;gap:4px;flex-wrap:wrap;font-size:10px;color:var(--msow-desc-text,#5a7a9a)">';
  h+='<span style="color:#b07bdf">&#9632; Pool</span><span>— deep, slow water; scoured by flow</span>';
  h+='</div>';
  h+='<div style="display:flex;gap:4px;flex-wrap:wrap;font-size:10px;color:var(--msow-desc-text,#5a7a9a)">';
  h+='<span style="color:#5ddba5">&#9632; Glide</span><span>— smooth laminar flow, moderate depth, low gradient</span>';
  h+='</div>';
  h+='<div style="display:flex;gap:4px;flex-wrap:wrap;font-size:10px;color:var(--color-text-muted);margin-bottom:8px">';
  h+='<span style="color:#c07820">&#9632; Run</span><span>— deeper than riffle, faster than glide, no surface turbulence</span>';
  h+='</div>';
  h+='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">';
  h+='<button class="draw-btn" id="chu-draw-btn" onclick="startCHUSplit()">&#9135; Draw split line</button>';
  h+='<button class="draw-btn" id="chu-undo-btn" onclick="undoCHUSplit()" style="background:transparent;border-color:var(--color-border-strong);color:var(--color-text-secondary)">&#8630; Undo last split</button>';
  h+='<button class="draw-btn" id="chu-reset-btn" onclick="resetCHU()" style="background:transparent;border-color:var(--color-danger,#ef4444);color:var(--color-danger,#ef4444)">&#10005; Reset all</button>';
  h+='</div></div>';
  h+='<div id="chu-units-list" style="margin-top:8px"></div>';
  h+='<div style="margin-top:10px;padding:8px;background:var(--color-primary-subtle);border-radius:4px;font-size:11px;color:var(--color-text-primary)" id="chu-summary"></div>';
  h+='</div>';
  h+=secEnd();
  h+=secClosed('Channel complexity metrics');
  h+='<div id="channel-reaches-list"></div>';
  h+='<button class="add-entry-btn" onclick="addChannelReach()">+ Add reach</button>';
  h+=secEnd();
  return h;
}

function buildFPPanelHTML(we) {
  var h='';
  h+=secOpen('Wood placement');
  h+='<div id="fp-structs-list"></div>';
  h+='<button class="add-entry-btn" onclick="addFPStructure()">+ Add structure</button>';
  h+=secEnd();
  h+=secClosed('Connectivity metrics');
  h+=fRow('Stream miles — improved FP connectivity','fp-conn-reach','line','&#128207; Draw line');
  h+=fRow('Avg floodplain width — meas. 1','fpw1','segment','&#128207; Draw');
  h+=fRow('Avg floodplain width — meas. 2','fpw2','segment','&#128207; Draw');
  h+=fRow('Avg floodplain width — meas. 3','fpw3','segment','&#128207; Draw');
  h+=fCalc('Avg floodplain width (calculated)','fp-width');
  h+=fRow('Left floodplain area','fp-left','polygon','&#9646; Draw polygon');
  h+=fRow('Right floodplain area','fp-right','polygon','&#9646; Draw polygon');
  h+=fRow('Acres of floodplain grading (cut)','fp-grade','polygon','&#9646; Draw polygon');
  h+=fRow('Miles of road removed/setback in FP','fp-road','line','&#128207; Draw line');
  h+=fInput('Volume (CY) road removed','fp-road-vol');
  h+=fRow('Miles of berm/levee removed','fp-berm','line','&#128207; Draw line');
  h+=fInput('Volume (CY) berm/levee removed','fp-berm-vol');
  h+=fRow('Miles of revetment removed','fp-revet','line','&#128207; Draw line');
  h+=fInput('Volume (CY) revetment removed','fp-revet-vol');
  h+=fRow('Acres of mine tailings removal','fp-tailings','polygon','&#9646; Draw polygon');
  h+=fInput('Volume (CY) tailings removed','fp-tailings-vol');
  h+=fRow('Miles perennial side channel constructed','fp-perensc','line','&#128207; Draw line');
  h+=fRow('Miles ephemeral side channel constructed','fp-ephsc','line','&#128207; Draw line');
  h+=fRow('Acres wetland constructed/restored/enhanced','fp-wetland','polygon','&#9646; Draw polygon');
  h+=secEnd();
  return h;
}

function buildRRPanelHTML(we) {
  var h='';
  h+=secOpen('Riparian protection');
  h+=fRow('Miles of fence installed','rr-fence','line','&#128207; Draw line');
  h+=fRow('Area of FP protected by fence','rr-fence-area','polygon','&#9646; Draw polygon');
  h+=secEnd();
  h+=secClosed('Riparian planting &amp; regeneration');
  h+=fInput('# Plants installed','rr-plants');
  h+=fRow('Area FP below bankfull planted','rr-plant-bf','polygon','&#9646; Draw polygon');
  h+=fRow('Area FP above bankfull planted','rr-plant-abf','polygon','&#9646; Draw polygon');
  h+=fRow('Area invasive species removed/treated','rr-invasive','polygon','&#9646; Draw polygon');
  h+=fRow('Bank length with riparian improvement','rr-bank','line','&#128207; Draw line');
  h+=fRow('Total area of riparian improvement','rr-total','polygon','&#9646; Draw polygon');
  h+=secEnd();
  return h;
}

// ── SOW draw ──────────────────────────────────────────────────────────────
function startSOWDraw(id,geo,label) {
  var we=getActiveWE();if(!we)return;
  var owner=sowOwner(we,id);
  if(lineEditing){cancelLineEdit();}
  if(wetlandAutoDetecting){cancelWetlandAutoDetect();}
  if(owner.sowLayers[id]&&owner.sowLayers[id].layer)map.removeLayer(owner.sowLayers[id].layer);
  if(owner.sowLayers[id]&&owner.sowLayers[id]._labelMarker)map.removeLayer(owner.sowLayers[id]._labelMarker);
  // addPCReachArrow() stashes pc-reach's flow-direction markers here — harmless
  // no-op for every other id, which never has them.
  clearFlowArrows(owner.sowLayers[id]);
  sowDrawing={id:id,geo:geo,label:label,weId:activeWEId};
  ppDrawing=null;pendingStructPoint=null;drawPts=[];clearPreview();
  document.getElementById('mapwrap').classList.add('drawing');
  document.querySelectorAll('.draw-btn').forEach(function(b){b.classList.remove('active');});
  var btn=document.getElementById('dbtn-'+id);if(btn)btn.classList.add('active');
  var msg=geo==='polygon'?'Click vertices — double-click to close':geo==='segment'?'Click start then end point':'Click vertices — double-click to finish';
  setMapHint(msg);
}

// The primary channel is a redesign of the same stream as the pre-project reach —
// its flow direction (and therefore its flow arrows) should match, but a hand-drawn
// line's point order only reflects whichever end the user happened to click first.
// Reverse the drawn points if that gives a better endpoint match to the reference
// reach than the as-drawn order does.
function orientPtsLikeReach(pts, refPts) {
  if (!pts || pts.length < 2 || !refPts || refPts.length < 2) return pts;
  var cosLat = Math.cos(refPts[0].lat*Math.PI/180);
  function d2(a,b){ var dlat=a.lat-b.lat, dlng=(a.lng-b.lng)*cosLat; return dlat*dlat+dlng*dlng; }
  var pStart=pts[0], pEnd=pts[pts.length-1], rStart=refPts[0], rEnd=refPts[refPts.length-1];
  var sameOrient = d2(pStart,rStart)+d2(pEnd,rEnd);
  var revOrient  = d2(pStart,rEnd)+d2(pEnd,rStart);
  return revOrient < sameOrient ? pts.slice().reverse() : pts;
}

// Existing wetlands as [outline, island, island…]; an island isn't wetland.
function existingWetlandShapes(we) {
  return ((we.fpMulti && we.fpMulti['pp_wetland']) || []).map(function(item){
    var d = we.sowLayers[item.id];
    return d && d.layer ? [layerOuterRing(d.layer)].concat(polyHoleRings(d.layer)) : [];
  });
}
// Split drawn outlines by the existing wetlands: enhancement is the part inside one,
// addition the part outside them all (an island in a wetland isn't wetland).
// Overlapping outlines, and overlapping existing wetlands, are counted once.
function splitByExistingWetlands(we, rings) {
  var shapes = rings.map(function(r){ return [r]; }).concat(existingWetlandShapes(we)), n = rings.length;
  function part(inWetland) {
    return mapRegion(shapes, function(inside){ return inside.slice(0, n).some(Boolean) && inside.slice(n).some(Boolean) === inWetland; });
  }
  return {enhance: part(true), add: part(false)};
}
function buildWetlandEnhancement(we, id, ring, label, num) {
  var s = splitByExistingWetlands(we, [ring]);
  function poly(parts, col) { return L.polygon(regionLatLngs(parts), {color:col, fillColor:col, fillOpacity:.2, weight:2, interactive:true}); }
  var polys = [];
  if (s.add.length) polys.push(poly(s.add, WETLAND_COLOR.add));
  if (s.enhance.length) polys.push(poly(s.enhance, WETLAND_COLOR.enhance));
  if (!polys.length) polys.push(L.polygon(ring.slice(), {color:WETLAND_COLOR.add, weight:2, fillOpacity:0}));
  var layer = L.featureGroup(polys).bindTooltip(label).addTo(map);
  var addM2 = regionM2(s.add), enhM2 = regionM2(s.enhance);
  we.sowLayers[id] = {layer:layer, valueM:addM2 + enhM2, acres:(addM2 + enhM2) * 0.000247105, addM2:addM2, enhM2:enhM2,
    geo:'polygon', label:label, _pts:null, _drawnPts: ring.slice()};
  we.sowLayers[id]._labelMarker = addFPMultiLabelMarker(layer, num, WETLAND_COLOR.enhance);
}
// Existing wetlands or the map colors changed: split every drawn area again.
function refreshWetlandWork(we) {
  ((we && we.fpMulti && we.fpMulti['fp_wetland_enhance']) || []).forEach(function(item, i){
    var d = we.sowLayers[item.id];
    if (!d || !d._drawnPts) return;
    var hidden = !map.hasLayer(d.layer), labelHidden = d._labelMarker && !map.hasLayer(d._labelMarker);
    map.removeLayer(d.layer);
    if (d._labelMarker) map.removeLayer(d._labelMarker);
    buildWetlandEnhancement(we, item.id, d._drawnPts, d.label, i + 1);
    d = we.sowLayers[item.id];
    if (hidden) map.removeLayer(d.layer);
    if (labelHidden && d._labelMarker) map.removeLayer(d._labelMarker);
  });
}
// Project totals, with ground covered by two drawn areas counted once.
function wetlandWorkTotals(we) {
  var rings = ((we.fpMulti && we.fpMulti['fp_wetland_enhance']) || []).map(function(item){ return (we.sowLayers[item.id] || {})._drawnPts; }).filter(Boolean);
  if (!rings.length) return null;
  var s = splitByExistingWetlands(we, rings), k = 0.000247105;
  return {add: regionM2(s.add) * k, enhance: regionM2(s.enhance) * k};
}

// Wood placement areas: scattered large and small pieces, not built structures.
function woodPerAcre(pieces, acres) {
  if (!(acres > 0)) return '—';
  var v = pieces / acres;
  return v > 0 && v < 0.1 ? 'less than 0.1' : v.toFixed(1); // "0.0" would read as no wood
}
function woodAreaTotals(we) {
  var t = {large:0, small:0, count:0}, rings = [];
  ((we.fpMulti && we.fpMulti['wood']) || []).forEach(function(item){
    var d = we.sowLayers[item.id];
    if (!d || !d.layer || !d.valueM) return;
    t.count++; t.large += +item.large || 0; t.small += +item.small || 0;
    rings.push([layerOuterRing(d.layer)]);
  });
  t.acres = regionM2(mapRegion(rings, function(inside){ return inside.some(Boolean); })) * 0.000247105;
  return t;
}
function setWoodCount(id, which, val) {
  var we = getActiveWE(), ref = we && findFPMultiRef(we, id); if (!ref) return;
  ref.item[which] = Math.max(0, Math.round(+val || 0));
  wizardRefreshIfActive();
}

function finishSOWDraw() {
  if(!sowDrawing)return;
  var d=sowDrawing;
  // Mirror finishPPDraw's vertex-count guard — without it, finishing a draw with too few
  // points (e.g. clicking Done right after starting, or right after a stray reset) falls
  // through to clipPtsToPerimeter with an empty/too-short array and throws.
  if((d.geo==='line'||d.geo==='segment')&&drawPts.length<2)return;
  if(d.geo==='polygon'&&drawPts.length<3)return;
  var we=getWE(sowDrawing.weId);if(!we)return;
  var col=SOW_COLOR[d.geo]||'#1a3a5c';
  // Color primary-channel geometry per channel so multiple channels stay distinguishable
  if (d.id && d.id.substring(0,2)==='pc') col = pcChannelColor(we, we.activePCId);
  // Wetlands get their own dedicated colors (see WETLAND_COLOR) rather than the
  // generic pre-project/habitat-work colors.
  var enhRef = findFPMultiRef(we, d.id);
  if (enhRef && enhRef.key === 'pp_wetland') col = WETLAND_COLOR.existing;
  else if (enhRef && enhRef.key === 'wood') col = mapColor('woodArea');
  var pts=drawPts.slice();drawPts=[];clearPreview();
  var NO_CLIP_SOW = {pcw1:1,pcw2:1,pcw3:1};
  if(!NO_CLIP_SOW[d.id]) pts=clipPtsToPerimeter(we,pts,d.geo);
  if (!pts) {
    sowDrawing=null;
    document.getElementById('mapwrap').classList.remove('drawing');
    setMapHint('That falls entirely outside your project boundary — not saved. Try drawing again inside the boundary.');
    if (we.sowLayers[d.id]) {
      // This was a "redo" of a previously-successful shape — startSOWDraw already
      // removed the old layer/marker from the map in anticipation of a new one, so
      // don't leave stale acreage/length sitting here referring to geometry that's
      // no longer actually on the map.
      delete we.sowLayers[d.id];
    } else if (enhRef) {
      // Brand-new multi-entry item (wetland, road removal, etc.) that never got real
      // geometry — undo the optimistic push from wizardAddFPMultiItem so no permanent
      // "not drawn" phantom row lingers and inflates every later item's number.
      we.fpMulti[enhRef.key] = we.fpMulti[enhRef.key].filter(function(x){ return x.id !== d.id; });
      renumberFPMultiLabels(we, enhRef.key);
    }
    if (wizardMode) wizardRefreshIfActive();
    return;
  }

  // Kept whole, and split into addition and enhancement by the existing wetlands.
  if (enhRef && enhRef.key === 'fp_wetland_enhance' && d.geo === 'polygon') {
    buildWetlandEnhancement(we, d.id, pts, d.label, enhRef.idx + 1);
    sowDrawing = null;
    document.getElementById('mapwrap').classList.remove('drawing');
    setMapHint('');
    updateSOWCalcs(); renderLegend();
    if (wizardMode) wizardRefreshIfActive();
    return;
  }

  // Primaries redesign the pre-project stream, so match its flow direction;
  // a secondary channel's ends needn't line up with it, so leave it as drawn.
  if (d.id === 'pc-reach' && channelKind(getActivePC(we)) === 'primary') {
    var refReachD = we.ppData['reach_len'];
    if (refReachD && refReachD.layer) {
      var refReachPts = refReachD.layer.getLatLngs();
      if (refReachPts.length && Array.isArray(refReachPts[0])) refReachPts = refReachPts[0];
      pts = orientPtsLikeReach(pts, refReachPts);
    }
  }
  var layer,valueM=0,acres=0;
  var NO_DISPLAY_IDS = {pcw1:1,pcw2:1,pcw3:1};
  // Disambiguate tooltips when a work element has more than one primary channel
  var tipLabel = d.label;
  if (d.id === 'pc-reach') tipLabel = getActivePC(we).name;
  else if (d.id && d.id.substring(0,2)==='pc' && we.primaryChannels.length > 1) {
    tipLabel = d.label + ' (' + getActivePC(we).name + ')';
  }
  if(d.geo==='segment'||d.geo==='line'){
    if(NO_DISPLAY_IDS[d.id]){
      layer=null; // store geometry but don't add to map
    } else {
      layer=L.polyline(pts,{color:col,weight:2.5,interactive:true}).bindTooltip(tipLabel).addTo(map);
    }
    valueM=geoLen(pts);
  }
  else{
    // This shared draw-finisher is used for both design-phase multi-entry items
    // (grading/road/berm/revetment/tailings/enhancement — correctly solid) and
    // the one pre-project item that reuses it, Existing Wetland Area (pp_wetland)
    // — which was rendering solid too, indistinguishable from a design shape.
    var polyStyle = {color:col,fillColor:col,fillOpacity:.2,weight:2,interactive:true};
    if (enhRef && enhRef.key === 'pp_wetland') polyStyle.dashArray = PRE_PROJECT_DASH;
    layer=L.polygon(pts,polyStyle).bindTooltip(tipLabel).addTo(map);acres=geoArea(pts);valueM=geoAreaM2(pts);
  }
  var owner=sowOwner(we,d.id);
  owner.sowLayers[d.id]={layer:layer,valueM:valueM,acres:acres,geo:d.geo,label:d.label,_pts:NO_DISPLAY_IDS[d.id]?pts:null};
  // Multi-entry FP items (grading/road/berm/revetment/tailings/wetland) get a numbered
  // map label so the list row and the drawn feature are identifiable at a glance.
  var fpRef = findFPMultiRef(we, d.id);
  if (fpRef && layer) {
    owner.sowLayers[d.id]._labelMarker = addFPMultiLabelMarker(layer, fpRef.idx + 1, col);
  }
  if (fpRef && fpRef.key === 'pp_wetland') refreshWetlandWork(we);
  var el=document.getElementById('dr-'+d.id);
  if(el){
    var val=d.geo==='polygon'?acres.toFixed(2)+' acres':Math.round(valueM*3.28084).toLocaleString()+' ft';
    var editLink=(d.geo==='line'||d.geo==='segment')?'<span class="drawn-redo" onclick="startLineEdit(\'sow\',\''+d.id+'\')">edit</span> ':'';
    el.innerHTML='<span class="drawn-result">&#10003; '+val+'</span> '+editLink+'<span class="drawn-redo" onclick="startSOWDraw(\''+d.id+'\',\''+d.geo+'\',\''+d.label+'\')">redo</span>';
  }
  var btn=document.getElementById('dbtn-'+d.id);if(btn)btn.classList.remove('active');
  sowDrawing=null;document.getElementById('mapwrap').classList.remove('drawing');setMapHint('');
  updateSOWCalcs();renderLegend();
  if(d.id==='pc-reach') { delete reachHidden[we.activePCId]; if (shapeVisOverride['d-channel'] === false) delete shapeVisOverride['d-channel']; } // show what was just drawn
  if(d.id==='pc-reach') { addPCReachArrow(getWE(d.weId)); updatePCBuffer(getWE(d.weId)); setTimeout(function(){ fetchSOWElevationProfile(getWE(d.weId)); }, 300); }
  if (wizardMode) wizardRefreshIfActive();
}

// Seeds the primary (designed) channel's centerline from the pre-project reach, for
// projects where the design follows the existing alignment — same storage shape and
// post-draw hooks as finishSOWDraw()'s 'pc-reach' branch (lines above), just skipping
// the manual draw since the geometry already exists on the map.
function copyPPReachToPrimaryChannel() {
  var we = getActiveWE(); if (!we) return;
  var refReachD = we.ppData['reach_len'];
  if (!refReachD || !refReachD.layer) return;
  var pts = refReachD.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  pts = pts.map(function(ll){ return L.latLng(ll.lat, ll.lng); }); // copy points, not a live reference to the pp layer
  var pc = getActivePC(we);
  if (pc.sowLayers['pc-reach'] && pc.sowLayers['pc-reach'].layer) map.removeLayer(pc.sowLayers['pc-reach'].layer);
  var col = pcChannelColor(we, we.activePCId);
  var layer = L.polyline(pts, {color:col, weight:2.5, interactive:true}).bindTooltip(pc.name).addTo(map);
  pc.sowLayers['pc-reach'] = {layer:layer, valueM:geoLen(pts), acres:0, geo:'line', label:pc.name, _pts:null, _copiedFromPP:true};
  // A design that follows the existing alignment usually keeps its width and bank
  // height too, so copy the pre-project width cross-sections (they sit across this
  // same line) as this reach's measurements — only when it has none yet: never
  // overwrite lines the user already drew.
  var ppCw = we.ppData['ch_width'];
  var ppLines = ((ppCw && ppCw.lines) || []).filter(function(l){ return l && l.pts && l.lengthM; });
  pc._copiedFromPP = {};
  var ppSub = we.ppData['substrate'] && we.ppData['substrate'].value;
  if (!pc.substrate && ppSub) { pc.substrate = ppSub; pc._copiedFromPP.substrate = true; }
  if (!pcWidthLines(pc).length && ppLines.length) {
    pc.ppData['pc_ch_width'] = {lines: ppLines.map(function(l, i){
      var lp = l.pts.map(function(ll){ return L.latLng(ll.lat, ll.lng); });
      return {layer: widthLineLayer(we, 'pc_ch_width', lp, i), pts: lp, lengthM: l.lengthM, bankHt: l.bankHt};
    })};
    pc._copiedFromPP.widthLines = true;
  }
  addPCReachArrow(we);
  syncPCWidthFromLines(we, true);
  updatePCBuffer(we);
  updateSOWCalcs();
  setTimeout(function(){ fetchSOWElevationProfile(we); }, 300);
  if (wizardMode) wizardRefreshIfActive();
}

// Pre-project average channel width (ft): the mean of the drawn width lines, as
// the Channel width step shows it. null until at least one line is drawn.
function ppAvgChannelWidthFt(we) {
  var cw = we && we.ppData['ch_width'];
  var lines = (cw && cw.lines || []).filter(function(l){ return l && l.lengthM; });
  if (!lines.length) return null;
  return lines.reduce(function(a, l){ return a + l.lengthM; }, 0) / lines.length * 3.28084;
}


// Seeds the designed floodplain from the existing one, for designs that keep the
// existing floodplain extent — the counterpart of copyPPReachToPrimaryChannel().
// commitPCFP() clips it to the boundary and subtracts the DESIGNED channel, so the
// net area reflects the design, not the pre-project channel.
function copyPPFloodplainToDesign() {
  var we = getActiveWE(); if (!we) return;
  var fp = we.ppData['fp_poly'];
  var pts = fp && fp._pts;
  if (!pts || pts.length < 3) return;
  commitPCFP(we, pts.map(function(ll){ return L.latLng(ll.lat, ll.lng); })); // copy points, not a live reference
  if (wizardMode) wizardRefreshIfActive();
}

// ── Channel width cross-sections (pre-project ch_width + per-reach pc_ch_width) ──
// Width is measured the same way in both phases: 3 lines drawn bank to bank,
// each snapped perpendicular to its reach (see mapClick/mapMove), each with an
// optional bank height. A designed reach's average then feeds its 'pc-width' and
// 'pc-bank-height', which drive the channel area buffer, pools and gravel volume.
var WIDTH_PERP_METRICS = {ch_width:1, pc_ch_width:1};

function widthLineLayer(we, id, pts, idx) {
  var opts = {color:mapColor('widthSegments'), weight:2.5, interactive:true};
  if (id === 'ch_width') opts.dashArray = PRE_PROJECT_DASH;
  var label = 'Width measurement ' + (idx + 1);
  var pc = id === 'pc_ch_width' && getActivePC(we);
  if (pc) label = pc.name + ': width measurement ' + (idx + 1);
  var layer = L.polyline(pts, opts).bindTooltip(label).addTo(map);
  if (id === 'ch_width' && !ppLayersVisible) map.removeLayer(layer);
  return layer;
}

// The reach a width line measures across: the pre-project reach for ch_width,
// the active designed reach for pc_ch_width.
function widthRefReachPts(we, metricId) {
  var layer;
  if (metricId === 'pc_ch_width') { var pc = getActivePC(we); layer = pc && pc.sowLayers['pc-reach'] && pc.sowLayers['pc-reach'].layer; }
  else layer = we.ppData['reach_len'] && we.ppData['reach_len'].layer;
  if (!layer) return null;
  var pts = layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  return (pts && pts.length >= 2) ? pts : null;
}

// Perpendicular axis through the reach point nearest `latlng`, in a local metre
// frame centred on `latlng`: origin (ox,oy) on the reach, unit normal (nx,ny).
var WIDTH_M_PER_DEG = 111320;
function reachNormalAt(reachPts, latlng) {
  var cosLat = Math.cos(latlng.lat * Math.PI / 180);
  function xy(p){ return {x:(p.lng - latlng.lng) * WIDTH_M_PER_DEG * cosLat, y:(p.lat - latlng.lat) * WIDTH_M_PER_DEG}; }
  var best = null;
  for (var i = 0; i < reachPts.length - 1; i++) {
    var a = xy(reachPts[i]), b = xy(reachPts[i+1]);
    var dx = b.x - a.x, dy = b.y - a.y, l2 = dx*dx + dy*dy;
    if (!l2) continue;
    var t = Math.max(0, Math.min(1, -(a.x*dx + a.y*dy) / l2));
    var px = a.x + t*dx, py = a.y + t*dy, d = px*px + py*py;
    if (!best || d < best.d) best = {d:d, px:px, py:py, dx:dx, dy:dy, len:Math.sqrt(l2)};
  }
  if (!best) return null;
  return {ox:best.px, oy:best.py, nx:-best.dy/best.len, ny:best.dx/best.len, ref:latlng, cosLat:cosLat};
}
// Signed distance (m) of `latlng`'s projection along the axis, from the reach.
function axisParam(ax, latlng) {
  var x = (latlng.lng - ax.ref.lng) * WIDTH_M_PER_DEG * ax.cosLat - ax.ox;
  var y = (latlng.lat - ax.ref.lat) * WIDTH_M_PER_DEG - ax.oy;
  return x*ax.nx + y*ax.ny;
}
function axisPoint(ax, s) {
  return L.latLng(ax.ref.lat + (ax.oy + ax.ny*s) / WIDTH_M_PER_DEG,
                  ax.ref.lng + (ax.ox + ax.nx*s) / (WIDTH_M_PER_DEG * ax.cosLat));
}

// Called from mapClick/mapMove while a width line is being drawn. Returns false
// when there's no reach to be perpendicular to, so the caller falls back to a
// free two-click line.
function widthPerpClick(we, latlng) {
  var reachPts = widthRefReachPts(we, ppDrawing.metricId);
  if (!reachPts) return false;
  if (!ppDrawing.axis) {
    var ax = reachNormalAt(reachPts, latlng);
    if (!ax) return false;
    ppDrawing.axis = ax;
    drawPts = [axisPoint(ax, axisParam(ax, latlng))];
    setMapHint('Click the opposite bank — the line stays perpendicular to the reach');
    redraw();
    return true;
  }
  drawPts.push(axisPoint(ppDrawing.axis, axisParam(ppDrawing.axis, latlng)));
  finishPPDraw();
  return true;
}
function widthPerpMove(we, latlng) {
  var reachPts = widthRefReachPts(we, ppDrawing.metricId);
  if (!reachPts) return false;
  clearPreview();
  var col = mapColor('widthSegments');
  if (ppDrawing.axis) {
    var p2 = axisPoint(ppDrawing.axis, axisParam(ppDrawing.axis, latlng));
    previewPL = L.polyline([drawPts[0], p2], {color:col, weight:2.5, dashArray:'5,4', interactive:false}).addTo(map);
  } else {
    // Before the first click: a guide across the reach at the cursor, so the
    // user can see the direction the measurement will take.
    var ax = reachNormalAt(reachPts, latlng);
    if (!ax) return true;
    var reach = Math.max(15, Math.abs(axisParam(ax, latlng)) * 1.5);
    previewPL = L.polyline([axisPoint(ax, -reach), axisPoint(ax, reach)], {color:col, weight:1.5, opacity:0.7, dashArray:'2,5', interactive:false}).addTo(map);
  }
  return true;
}

function pcWidthLines(pc) {
  var d = pc && pc.ppData['pc_ch_width'];
  return ((d && d.lines) || []).filter(function(l){ return l && l.lengthM; });
}
function pcAvgBankHt(pc) {
  var hts = pcWidthLines(pc).filter(function(l){ return l.bankHt > 0; }).map(function(l){ return l.bankHt; });
  return hts.length ? Math.round(hts.reduce(function(a,b){return a+b;},0) / hts.length * 10) / 10 : null;
}
// Numbers (from 1) of the width lines the reach no longer crosses, after it was
// edited or redrawn somewhere else.
function pcStrayWidthLines(pc) {
  if (!channelDrawn(pc)) return [];
  var reach = layerOuterRing(pc.sowLayers['pc-reach'].layer), out = [];
  function side(a, b, p) { return (b.lng - a.lng) * (p.lat - a.lat) - (b.lat - a.lat) * (p.lng - a.lng); }
  (((pc.ppData['pc_ch_width'] || {}).lines) || []).forEach(function(l, i){
    if (!l || !l.lengthM || !l.pts) return;
    var a = l.pts[0], b = l.pts[l.pts.length - 1];
    var crosses = reach.some(function(p, j){
      var q = reach[j + 1];
      return q && side(a, b, p) * side(a, b, q) <= 0 && side(p, q, a) * side(p, q, b) <= 0;
    });
    if (!crosses) out.push(i + 1);
  });
  return out;
}
// Average the active reach's measured cross-sections into its width/bank height.
// skipRefresh: bank-height edits update in place (see pcSetBankHt).
function syncPCWidthFromLines(we, skipRefresh) {
  var pc = we && getActivePC(we); if (!pc) return;
  var lines = pcWidthLines(pc);
  var avgFt = lines.length ? lines.reduce(function(a,l){ return a + l.lengthM; }, 0) / lines.length * 3.28084 : null;
  var prevW = pc.inputVals['pc-width'];
  pc.inputVals['pc-width'] = avgFt ? Math.round(avgFt * 10) / 10 : null;
  pc.inputVals['pc-bank-height'] = pcAvgBankHt(pc);
  if (pc.inputVals['pc-width'] !== prevW) {
    if (!pc.inputVals['pc-width']) {
      var oldArea = pc.sowLayers['pc-area'];
      if (oldArea && oldArea._auto) { if (oldArea.layer) map.removeLayer(oldArea.layer); delete pc.sowLayers['pc-area']; }
      refreshDesignedFloodplains(we);
      addPCReachArrow(we);
    } else updatePCBuffer(we);
  }
  updateSOWCalcs();
  if (!skipRefresh && wizardMode) wizardRefreshIfActive();
}
function pcSetBankHt(idx, val) {
  var we = getActiveWE(); var pc = we && getActivePC(we); if (!pc) return;
  var d = pc.ppData['pc_ch_width']; var line = d && d.lines && d.lines[idx]; if (!line) return;
  line.bankHt = parseFloat(val) || null;
  syncPCWidthFromLines(we, true);
  // Same reason as ppSetBankHt: no full refresh, which could swallow the next click.
  var el = document.getElementById('wz-pc-avg-bh');
  if (el) { var bh = pcAvgBankHt(pc); el.textContent = bh ? bh + ' ft' : 'not entered'; el.classList.toggle('missing', !bh); }
}

// Build / rebuild the primary channel area buffer polygon.
// Works without the expert-panel DOM — called from setPCWidth and when pc-reach is drawn.
function updatePCBuffer(we) {
  if (!we) return;
  var reachSL = getActivePC(we).sowLayers['pc-reach'];
  if (!reachSL || !reachSL.layer) return;
  // Width priority: manually entered ft → measured pcw1/2/3 average
  var halfWM = 0;
  if (getActivePC(we).inputVals['pc-width'] > 0) {
    halfWM = (getActivePC(we).inputVals['pc-width'] / 3.28084) / 2;
  } else {
    var measW = avgWidths(we, ['pcw1','pcw2','pcw3']);
    if (measW) halfWM = measW / 2;
  }
  if (!halfWM) return;
  var pts = reachSL.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  pts = extendReachPts(pts, halfWM);
  var ring = buildBufferPoly(pts, halfWM);
  if (!ring) return;
  // Remove old auto layer
  var old = getActivePC(we).sowLayers['pc-area'];
  if (old && old._auto && old.layer) { map.removeLayer(old.layer); }
  var areaCol = pcChannelColor(we, we.activePCId);
  var areaTip = we.primaryChannels.length > 1 ? 'Area of restored channel (estimated) — '+getActivePC(we).name : 'Area of restored channel (estimated)';
  var bufLayer = L.polygon(ring, {
    color:areaCol, fillColor:areaCol, fillOpacity:0.15,
    weight:2, dashArray:'6,4', interactive:true
  }).bindTooltip(areaTip).addTo(map);
  var areaM2 = geoAreaM2(ring);
  getActivePC(we).sowLayers['pc-area'] = {layer:bufLayer, valueM:areaM2, acres:areaM2*0.000247105, geo:'polygon', label:'Area of restored channel', _auto:true};
  refreshDesignedFloodplains(we); // the channel area comes out of every floodplain
  renderLegend();
  addPCReachArrow(we); // channel width just changed — re-fan flow arrows if now wide enough
}

function setPCWidth(val) {
  var we = getActiveWE(); if (!we) return;
  if (!we.inputVals) we.inputVals = {};
  var n = parseFloat(val);
  getActivePC(we).inputVals['pc-width'] = (n > 0) ? n : null;
  updatePCBuffer(we);
  updateSOWCalcs();
  if (wizardMode) wizardRefreshIfActive();
}

function updateSOWCalcs() {
  var we=getActiveWE();if(!we)return;
  // Use measured cross-sections if available; otherwise fall back to manually entered width
  var avgW=avgWidths(we,['pcw1','pcw2','pcw3']);
  if(!avgW && getActivePC(we).inputVals['pc-width']) avgW = getActivePC(we).inputVals['pc-width'] / 3.28084;
  var cw=document.getElementById('calc-pc-width');if(cw)cw.textContent=avgW?Math.round(avgW)+' ft':'—';
  var pcwAvg=document.getElementById('pcw-avg');
  if(pcwAvg)pcwAvg.textContent=avgW?'Avg: '+Math.round(avgW)+' ft':'';
  // Valley length = straight-line distance between pc-reach endpoints
  var rl = getActivePC(we).sowLayers['pc-reach'] ? getActivePC(we).sowLayers['pc-reach'].valueM : 0;
  var vlM = 0;
  var reachLayer = getActivePC(we).sowLayers['pc-reach'] && getActivePC(we).sowLayers['pc-reach'].layer;
  if (reachLayer) {
    var rPts = reachLayer.getLatLngs();
    if (rPts.length && Array.isArray(rPts[0])) rPts = rPts[0];
    if (rPts && rPts.length >= 2) {
      var toRad2 = function(d){ return d*Math.PI/180; };
      var R2=6378137, p1=rPts[0], p2=rPts[rPts.length-1];
      var dLat2=toRad2(p2.lat-p1.lat), dLng2=toRad2(p2.lng-p1.lng);
      var a2=Math.sin(dLat2/2)*Math.sin(dLat2/2)+Math.cos(toRad2(p1.lat))*Math.cos(toRad2(p2.lat))*Math.sin(dLng2/2)*Math.sin(dLng2/2);
      vlM = R2*2*Math.atan2(Math.sqrt(a2),Math.sqrt(1-a2));
    }
  }
  var vl = vlM ? Math.round(vlM*3.28084).toLocaleString()+' ft' : '—';
  var cv=document.getElementById('calc-pc-valley');if(cv)cv.textContent=vl;
  var cs=document.getElementById('calc-pc-sinuosity');if(cs)cs.textContent=(rl&&vlM)?(rl/vlM).toFixed(2):'—';
  // ── Area of Restored Channel: auto-buffer from reach + avg channel width ──
  var pcAreaWrap = document.getElementById('dr-pc-area-wrap');
  if (pcAreaWrap) {
    var sl = getActivePC(we).sowLayers['pc-area'];
    var reachSL = getActivePC(we).sowLayers['pc-reach'];
    var avgW = avgWidths(we, ['pcw1','pcw2','pcw3']);

    if (sl && sl.layer && !sl._auto) {
      // User has drawn/edited manually
      var acresSL = (sl.valueM || sl.acres || 0);
      var displayAc = typeof acresSL === 'number' && acresSL > 0
        ? (acresSL < 10 ? acresSL.toFixed(3) : acresSL.toFixed(2)) + ' acres'
        : '—';
      pcAreaWrap.innerHTML =
        '<span class="drawn-result">~ '+displayAc+'</span> from reach × avg channel width ' +
        '<span class="drawn-redo" onclick="startSOWDraw(\'pc-area\',\'polygon\',\'Area of Restored Channel\')">draw from scratch</span>';
    } else if (reachSL && reachSL.layer && avgW) {
      // Remove stale auto layer if it exists
      if (sl && sl._auto && sl.layer) { map.removeLayer(sl.layer); getActivePC(we).sowLayers['pc-area'] = null; sl = null; }
      // Auto-generate buffer
      var reachPts = reachSL.layer.getLatLngs();
      if (reachPts.length && Array.isArray(reachPts[0])) reachPts = reachPts[0];
      var halfW = (avgW / 3.28084) / 2;
      var ring = buildBufferPoly(reachPts, halfW);
      if (ring) {
        // Remove old auto layer if exists
        if (getActivePC(we)._pcAreaAutoLayer) { map.removeLayer(getActivePC(we)._pcAreaAutoLayer); }
        var autoAreaCol = pcChannelColor(we, we.activePCId);
        var autoAreaTip = we.primaryChannels.length > 1 ? 'Area of restored channel (estimated) — '+getActivePC(we).name : 'Area of restored channel (estimated)';
        var bufLayer = L.polygon(ring, {
          color: autoAreaCol, fillColor: autoAreaCol, fillOpacity: 0.15,
          weight: 2, dashArray: '6,4', interactive: true
        }).bindTooltip(autoAreaTip).addTo(map);
        getActivePC(we)._pcAreaAutoLayer = bufLayer;
        var areaM2 = geoAreaM2(ring);
        var acresAuto = (areaM2 * 0.000247105).toFixed(3);
        getActivePC(we).sowLayers['pc-area'] = {layer: bufLayer, valueM: areaM2 * 0.000247105, acres: parseFloat(acresAuto), geo: 'polygon', label: 'Area of restored channel', _auto: true};
        pcAreaWrap.innerHTML =
          '<span class="drawn-result">~ '+acresAuto+' acres</span> <span style="font-size:10px;color:var(--msow-desc-text,#5a7a9a)">(estimated)</span> ' +
          '<span class="drawn-redo" onclick="startPolyEditSOW(\'pc-area\')">edit</span> ' +
          '<span class="drawn-redo" onclick="startSOWDraw(\'pc-area\',\'polygon\',\'Area of Restored Channel\')">draw from scratch</span>';
      }
    } else {
      pcAreaWrap.innerHTML =
        '<span class="pm-waiting" style="font-size:10px">Auto-calculates from reach × avg channel width — draw the reach and measure widths first</span>' +
        ' <span class="drawn-redo" onclick="startSOWDraw(\'pc-area\',\'polygon\',\'Area of Restored Channel\')">draw manually</span>';
    }
  }
  var avgFW=avgWidths(we,['fpw1','fpw2','fpw3']);
  var cf=document.getElementById('calc-fp-width');if(cf)cf.textContent=avgFW?Math.round(avgFW)+' ft':'—';

  // Channel excavation volume is a client-entered value now (setPCExcavationVol) —
  // this just refreshes the retired Expert view's DOM node from it.
  var excavCY = pcExcavationCY(we);
  var ce = document.getElementById('calc-pc-excav');
  if (ce) ce.textContent = excavCY !== null ? excavCY.toLocaleString() + ' CY' : '—';
  var cl=document.getElementById('calc-large-logs');var cs2=document.getElementById('calc-small-logs');
  if(cl||cs2)updateLogTotals();
}

function startPolyEditSOW(id) {
  var we = getActiveWE(); if (!we) return;
  var sl = sowOwner(we,id).sowLayers[id]; if (!sl || !sl.layer) return;
  startLineEdit('sow', id);
}

function avgWidths(we,ids) {
  var vals=ids.map(function(id){var sl=sowOwner(we,id).sowLayers[id];return sl?sl.valueM*3.28084:null;}).filter(function(v){return v!==null;});
  return vals.length?vals.reduce(function(a,b){return a+b;},0)/vals.length:null;
}

// FP connectivity reach & floodplain width are derived from the already-drawn secondary
// reaches rather than requiring a separate manual draw.
function drawnSecondaries(we) {
  return we ? channelsOfKind(we, 'secondary').filter(channelDrawn) : [];
}
function scConnectivityMiles(we) {
  // A secondary channel reach IS a reconnected reach — sum their lengths.
  var reaches = drawnSecondaries(we);
  if (!reaches.length) return null;
  return reaches.reduce(function(a,pc){ return a+(pc.sowLayers['pc-reach'].valueM||0); }, 0) * 0.000621371;
}
function scAvgWidthFt(we) {
  // "Floodplain width" is the width of the floodplain corridor itself (fp_poly, drawn in
  // pre-project), not a secondary channel's own (much narrower) channel width — measure the
  // floodplain's cross-sectional width perpendicular to each secondary channel reach and average.
  if (!we) return null;
  var fpD = we.ppData['fp_poly'];
  var fpPts = null;
  if (fpD) {
    if (fpD.layer) { var ll = fpD.layer.getLatLngs(); fpPts = (ll.length && Array.isArray(ll[0])) ? ll[0] : ll; }
    if ((!fpPts || fpPts.length < 3) && fpD._pts) fpPts = fpD._pts;
  }
  if (!fpPts || fpPts.length < 3) return null;
  var widths = drawnSecondaries(we).map(function(pc){
    var wM = calcCrossWidthCore(pc.sowLayers['pc-reach'].layer, fpPts, 0.5);
    return wM ? wM * 3.28084 : null;
  }).filter(function(v){ return v !== null; });
  return widths.length ? widths.reduce(function(a,b){return a+b;},0)/widths.length : null;
}

// fp_grading/fp_road/fp_berm/fp_revetment/fp_tailings/fp_wetland store N drawn
// instances in we.fpMulti[key] (each keying its geometry into we.sowLayers).
function fpMultiHasAny(we, key) {
  var items = we.fpMulti && we.fpMulti[key];
  if (!items || !items.length) return false;
  return items.some(function(item){ var d = we.sowLayers[item.id]; return d && d.valueM; });
}
function fpMultiSum(we, key) {
  var items = (we.fpMulti && we.fpMulti[key]) || [];
  var valueM = 0, acres = 0, vol = 0, hasVol = false;
  items.forEach(function(item) {
    var d = we.sowLayers[item.id];
    if (d && d.valueM) { valueM += d.valueM; acres += (d.acres||0); }
    if (item.vol !== '' && item.vol !== undefined && item.vol !== null) { vol += (parseFloat(item.vol)||0); hasVol = true; }
  });
  return {valueM: valueM, acres: acres, vol: vol, hasVol: hasVol, count: items.length};
}

// Which we.fpMulti[key] array (if any) a sowLayers id belongs to, and at what index.
function findFPMultiRef(we, id) {
  if (!we.fpMulti) return null;
  var keys = Object.keys(we.fpMulti);
  for (var i = 0; i < keys.length; i++) {
    var items = we.fpMulti[keys[i]];
    for (var j = 0; j < items.length; j++) {
      if (items[j].id === id) return {key: keys[i], idx: j, item: items[j]};
    }
  }
  return null;
}

function fpMultiLabelIcon(num, color) {
  return L.divIcon({
    className: '', iconSize: [18,18], iconAnchor: [9,9],
    html: '<div style="width:18px;height:18px;border-radius:50%;background:'+color+';border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#fff;">'+num+'</div>'
  });
}

// Small numbered badge dropped at a drawn line/polygon's midpoint so a multi-entry
// step's map features stay identifiable against their list rows.
function addFPMultiLabelMarker(layer, num, color) {
  var pos = layer.getCenter ? layer.getCenter() : (layer.getBounds && layer.getBounds().isValid() ? layer.getBounds().getCenter() : null);
  if (!pos) return null;
  var m = L.marker(pos, {icon: fpMultiLabelIcon(num, color), interactive:false}).addTo(map);
  m._fpLabelColor = color;
  return m;
}

// Deleting an item shifts everyone after it down one — keep map badges matching.
function renumberFPMultiLabels(we, key) {
  var items = (we.fpMulti && we.fpMulti[key]) || [];
  items.forEach(function(item, i) {
    var sl = we.sowLayers[item.id];
    if (!sl) return;
    if (sl._labelMarker) {
      sl._labelMarker.setIcon(fpMultiLabelIcon(i + 1, sl._labelMarker._fpLabelColor));
    }
    // The layer's own hover tooltip and stored label were baked in with whatever number
    // the item had at draw time — regenerate both so hovering the shape doesn't show a
    // stale number once items get deleted/reordered.
    var base = (sl.label || '').replace(/\s+\d+$/, '');
    if (base) {
      var newLabel = base + ' ' + (i + 1);
      sl.label = newLabel;
      if (sl.layer && sl.layer.setTooltipContent) sl.layer.setTooltipContent(newLabel);
    }
  });
}

// ── SOW highlight/zoom ────────────────────────────────────────────────────
// Flattens we.sowLayers plus every primary channel's own sowLayers, since pc-*
// layers now live per-channel rather than directly on the work element.
function highlightSOW(id) {
  var we=getActiveWE();if(!we)return;
  function apply(dict){
    Object.keys(dict).forEach(function(k){var l=dict[k];if(!l||!l.layer||!l.layer.setStyle)return;var active=k===id;if(l.geo==='polygon')l.layer.setStyle({weight:active?3:1,fillOpacity:active?.4:.2,opacity:active?1:.3});else l.layer.setStyle({weight:active?4:1.5,opacity:active?1:.3});});
  }
  apply(we.sowLayers);
  (we.primaryChannels||[]).forEach(function(pc){ apply(pc.sowLayers); });
}
function unhighlightSOW() {
  var we=getActiveWE();if(!we)return;
  function apply(dict){
    Object.keys(dict).forEach(function(k){var l=dict[k];if(!l||!l.layer||!l.layer.setStyle)return;if(l.geo==='polygon')l.layer.setStyle({weight:2,fillOpacity:.2,opacity:1});else l.layer.setStyle({weight:2.5,opacity:1});});
  }
  apply(we.sowLayers);
  (we.primaryChannels||[]).forEach(function(pc){ apply(pc.sowLayers); });
}
function zoomToSOW(id) {
  var we=getActiveWE();if(!we)return;var l=sowOwner(we,id).sowLayers[id];if(!l||!l.layer)return;
  try{var b=l.layer.getBounds?l.layer.getBounds():null;if(b&&b.isValid())map.fitBounds(b,{padding:[50,50]});}catch(e){}
}

// ── Structure designs ─────────────────────────────────────────────────────
// A restoration plan defines a handful of structure designs ("Type A bank jam:
// 4 large, 6 small") placed at many points. So designs are set up once per work
// element (shared by every reach, so "Type A" means the same everywhere) and
// stamped onto the map: Place stays on, and each click adds one structure from
// the design until Done/Esc.
//
// A placed structure keeps its own structType/desc/large/small (totals, the map
// dot sized by large pieces and the export all read those) plus designId. Editing
// a design rewrites every structure placed from it, except ones whose counts were
// changed by hand (s.custom), which stay put until "Reset to design".
// Two families: in-channel designs (cms/mcs/css, the Structures step) and
// floodplain designs (fps, the floodplain structures step).
var structStamp = null; // {designId, weId} while placing a design on the map

function structFamilyOf(type) { return (type === 'fps' || type === 'scs') ? 'fp' : 'channel'; }
function structDesigns(we, family) {
  if (!we) return [];
  if (!we.structDesigns) we.structDesigns = [];
  return family ? we.structDesigns.filter(function(d){ return structFamilyOf(d.structType) === family; }) : we.structDesigns;
}
function getStructDesign(we, id) { return structDesigns(we).filter(function(d){ return d.id === id; })[0] || null; }
function findStructDesignByName(we, family, name) {
  var n = String(name || '').trim().toLowerCase();
  return structDesigns(we, family).filter(function(d){ return d.name.trim().toLowerCase() === n; })[0] || null;
}
// "Type A", "Type B", … the first letter not taken.
function nextStructDesignName(we) {
  var taken = {}; structDesigns(we).forEach(function(d){ taken[d.name.toLowerCase()] = 1; });
  for (var i = 0; i < 26; i++) { var nm = 'Type ' + String.fromCharCode(65 + i); if (!taken[nm.toLowerCase()]) return nm; }
  return 'Type ' + (structDesigns(we).length + 1);
}
function createStructDesign(we, family, init) {
  init = init || {};
  var d = {
    id: 'sd-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    name: init.name || nextStructDesignName(we),
    structType: init.structType || (family === 'fp' ? 'fps' : 'cms'),
    large: +init.large || 0, small: +init.small || 0
  };
  structDesigns(we).push(d);
  return d;
}

// Every structure in the work element, with the array that owns it.
function allStructEntries(we) {
  var out = [];
  (we.primaryChannels || []).forEach(function(pc){ (pc.structs || []).forEach(function(s){ out.push({s:s, pc:pc, family:'channel'}); }); });
  (we.fpStructs || []).forEach(function(s){ out.push({s:s, pc:null, family:'fp'}); });
  return out;
}
function findStructEntry(we, id) { return allStructEntries(we).filter(function(e){ return e.s.id === id; })[0] || null; }

// In-channel structures are numbered across the whole project (reach order, then
// the order they were placed), so the map and the Structures list never show two
// of the same number. Floodplain structures have their own numbering.
function channelStructList(we) {
  var out = [];
  ((we && we.primaryChannels) || []).forEach(function(pc){ out = out.concat(pc.structs || []); });
  return out;
}
function structNumber(we, e) {
  var list = e.family === 'fp' ? (we.fpStructs || []) : channelStructList(we);
  return list.indexOf(e.s) + 1;
}
// Re-labels every in-channel pin after one is added, moved or deleted.
function renumberChannelStructs(we) {
  if (!we) return;
  (we.primaryChannels || []).forEach(function(pc){ (pc.structs || []).forEach(function(x){ refreshStructMarker(we, {s:x, pc:pc, family:'channel'}); }); });
}
function refreshStructMarker(we, e) {
  var s = e.s; if (!s.marker) return;
  var t = s.structType || (e.family === 'fp' ? 'fps' : 'cms'), num = structNumber(we, e);
  s.marker.setIcon(buildStructIcon(num, STRUCT_COLOR[t], s.large));
  s.marker.setTooltipContent(STRUCT_LABEL[t] + ' ' + num + (s.desc ? ' – ' + s.desc : ''));
}
// Move an in-channel structure between its reach's per-type lists.
function setStructTypeQuiet(e, newType) {
  var s = e.s, prev = s.structType;
  s.structType = newType;
  if (!e.pc || prev === newType) return;
  e.pc.structures[prev] = (e.pc.structures[prev] || []).filter(function(x){ return x !== s; });
  if (!e.pc.structures[newType]) e.pc.structures[newType] = [];
  if (e.pc.structures[newType].indexOf(s) < 0) e.pc.structures[newType].push(s);
}
function applyDesignToStruct(we, e, d) {
  e.s.designId = d.id; e.s.custom = false;
  e.s.desc = d.name; e.s.large = d.large; e.s.small = d.small;
  setStructTypeQuiet(e, d.structType);
  refreshStructMarker(we, e);
}
function structsOfDesign(we, id) { return allStructEntries(we).filter(function(e){ return e.s.designId === id; }); }

// ── Design editing (from the step panels) ──
function addStructDesign(family) {
  var we = getActiveWE(); if (!we) return;
  createStructDesign(we, family);
  renderWizardStep();
}
function updateStructDesign(id, field, val) {
  var we = getActiveWE(); if (!we) return;
  var d = getStructDesign(we, id); if (!d) return;
  if (field === 'large' || field === 'small') val = Math.max(0, Math.round(+val || 0));
  if (field === 'name') { val = String(val || '').trim(); if (!val) { wizardRefreshIfActive(); return; } }
  d[field] = val;
  structsOfDesign(we, id).forEach(function(e){
    if (field === 'name') { e.s.desc = d.name; refreshStructMarker(we, e); }
    else if (field === 'structType') { setStructTypeQuiet(e, d.structType); refreshStructMarker(we, e); }
    else if (!e.s.custom) { e.s[field] = d[field]; refreshStructMarker(we, e); }
  });
  updateLogTotals();
  wizardRefreshIfActive();
}
function deleteStructDesign(id) {
  var we = getActiveWE(); if (!we) return;
  var d = getStructDesign(we, id); if (!d) return;
  var used = structsOfDesign(we, id);
  if (used.length && !confirm('Delete ' + d.name + '? Its ' + used.length + ' placed structure' + (used.length === 1 ? '' : 's') + ' stay on the map with the same counts, as structures with no design.')) return;
  used.forEach(function(e){ e.s.designId = null; e.s.custom = false; });
  we.structDesigns = structDesigns(we).filter(function(x){ return x.id !== id; });
  if (structStamp && structStamp.designId === id) stopStructStamp();
  renderWizardStep();
}

// ── Placed structures ──
// A structure's design dropdown: a design, or '' for none (keeps its values).
function setStructDesign(structId, designId) {
  var we = getActiveWE(); if (!we) return;
  var e = findStructEntry(we, structId); if (!e) return;
  var d = designId ? getStructDesign(we, designId) : null;
  if (d) applyDesignToStruct(we, e, d);
  else { e.s.designId = null; e.s.custom = false; }
  updateLogTotals();
  renderWizardStep();
}
function resetStructToDesign(structId) {
  var we = getActiveWE(); if (!we) return;
  var e = findStructEntry(we, structId); if (!e) return;
  var d = getStructDesign(we, e.s.designId); if (!d) return;
  applyDesignToStruct(we, e, d);
  delete wzStructCountsOpen[structId];
  updateLogTotals();
  renderWizardStep();
}
// Count edits on one structure. On a designed structure this makes it customised.
function setStructCount(structId, field, val) {
  var we = getActiveWE(); if (!we) return;
  var e = findStructEntry(we, structId); if (!e) return;
  val = Math.max(0, Math.round(+val || 0));
  if (e.s[field] === val) return;
  e.s[field] = val;
  var wasCustom = e.s.custom;
  if (e.s.designId) {
    var d = getStructDesign(we, e.s.designId);
    e.s.custom = !!d && (e.s.large !== d.large || e.s.small !== d.small);
  }
  refreshStructMarker(we, e);
  updateLogTotals();
  wizardRefreshIfActive(); // totals and the customised note
}

// Add one structure at latlng, from a design (or a blank one-off when d is null).
// In-channel structures go on the active reach. Returns it, or null if the point
// is outside the project boundary.
// The reach nearest a point, and how far it is (metres), measured to the reach line.
function nearestReachTo(we, latlng) {
  var best = null;
  ((we && we.primaryChannels) || []).forEach(function(pc){
    var sl = pc.sowLayers && pc.sowLayers['pc-reach']; if (!sl || !sl.layer) return;
    var pts = sl.layer.getLatLngs(); if (pts.length && Array.isArray(pts[0])) pts = pts[0];
    for (var i = 0; i < pts.length - 1; i++) {
      var dm = map.distance(latlng, nearestOnSegment(latlng, pts[i], pts[i+1]));
      if (!best || dm < best.d) best = {d: dm, pc: pc};
    }
  });
  return best;
}
// How far from a reach line a placed structure may be: twice the measured channel
// width, and never less than 30 m, so a stray click isn't put on whichever reach
// happens to be nearest.
function structReachLimitM(pc) {
  var lines = pcWidthLines(pc);
  var w = lines.length ? lines.reduce(function(a, l){ return a + l.lengthM; }, 0) / lines.length : 0;
  return Math.max(30, 2 * w);
}

// Adds a structure at latlng. In-channel ones go on pc, or else the nearest reach.
function addStructAt(we, family, d, latlng, pc) {
  if (!we || !isPtInsidePerimeter(we, latlng)) return null;
  var type = d ? d.structType : (family === 'fp' ? 'fps' : 'cms');
  var s = {id:'s-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), structType:type,
           desc: d ? d.name : structDefaultDesc(we, type), large: d ? d.large : 0, small: d ? d.small : 0,
           designId: d ? d.id : null, custom:false, latlng:null, marker:null};
  if (family === 'fp') {
    we.structures[type].push(s);
    if (!we.fpStructs) we.fpStructs = [];
    we.fpStructs.push(s);
  } else {
    if (!pc) { var near = nearestReachTo(we, latlng); pc = near && near.pc; }
    if (!pc) return null;
    if (!pc.structs) pc.structs = [];
    pc.structs.push(s);
    pc.structures[type].push(s);
  }
  // placeStructPoint finds the structure on the active reach: point it at this one.
  var savedPC = we.activePCId;
  if (pc) we.activePCId = pc.id;
  pendingStructPoint = {type:type, id:s.id, weId:we.id || activeWEId};
  placeStructPoint(latlng);
  we.activePCId = savedPC;
  if (family !== 'fp') renumberChannelStructs(we);
  return s.latlng ? s : null;
}

// ── Stamping ──
function structStampHint(d) {
  if (!d) return 'Click the map where the structure goes. It goes on the nearest reach. Press Esc to cancel.';
  return 'Click the map to place <b>' + gisEscSafe(d.name) + '</b> — each click adds one, on the nearest reach. Press Done or Esc when finished.';
}
function gisEscSafe(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
// designId null: one structure with no design (the "+ One-off structure" button).
function startStructStamp(designId) {
  var we = getActiveWE(); if (!we) return;
  var d = designId ? getStructDesign(we, designId) : null;
  if (designId && !d) return;
  if (structStamp && structStamp.designId === designId) { stopStructStamp(); return; } // the button toggles
  cancelAllDrawModes();
  structStamp = {designId: designId, weId: activeWEId, family: d ? structFamilyOf(d.structType) : 'channel'};
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint(structStampHint(d));
  renderWizardStep();
}
function stopStructStamp() {
  if (!structStamp) return;
  structStamp = null;
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
  if (wizardMode) renderWizardStep();
}
function stampStructAt(latlng) {
  var we = getWE(structStamp.weId); if (!we) { stopStructStamp(); return; }
  var oneOff = !structStamp.designId, d = oneOff ? null : getStructDesign(we, structStamp.designId);
  if (!oneOff && !d) { stopStructStamp(); return; }
  if (!isPtInsidePerimeter(we, latlng)) { setMapHint('That’s outside your project boundary. ' + structStampHint(d)); return; }
  var family = structStamp.family, near = null;
  if (family !== 'fp') {
    near = nearestReachTo(we, latlng);
    if (!near) { setMapHint('Draw a reach first. In-channel structures go on a reach.'); return; }
    if (near.d > structReachLimitM(near.pc)) {
      setMapHint('That’s ' + Math.round(near.d) + ' m from the nearest reach. Click closer to a channel. ' + structStampHint(d));
      return;
    }
  }
  var s = addStructAt(we, family, d, latlng, near && near.pc);
  if (oneOff) { stopStructStamp(); return; }
  // placeStructPoint ends point mode; stamping carries on.
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint((s && near ? 'Added ' + gisEscSafe(d.name) + ' to <b>' + gisEscSafe(near.pc.name) + '</b>. ' : '') + structStampHint(d));
}

// Export: the design a structure came from ("—" for none).
function structDesignCell(we, s) {
  var d = s.designId ? getStructDesign(we, s.designId) : null;
  return d ? gisEscSafe(d.name) + (s.custom ? ' (customised)' : '') : '—';
}

// ── Step panel pieces ──
var STRUCT_TYPE_OPTIONS = [{label:'Channel margin', value:'cms'}, {label:'Mid channel', value:'mcs'}, {label:'Channel spanning', value:'css'}];
function wzNumField(label, value, onchange) {
  return '<esa-text-field class="wz-struct-num" type="number" min="0" inputmode="numeric" size="sm" label="' + label + '" value="' + (+value || 0) + '" onchange="' + onchange + '"></esa-text-field>';
}
// The designs list, with its Place buttons. pc: the reach being shown (for counts).
function wzStructDesignsHtml(we, family, pc) {
  var ds = structDesigns(we, family), h = '';
  h += '<div class="wz-struct-section">';
  h += '<div class="wz-struct-section-title">Structure designs</div>';
  if (!ds.length) h += '<div class="wz-struct-hint">Add each structure design in your plan once, with how many large and small pieces it uses. Then place it on the map as many times as you need.</div>';
  ds.forEach(function(d){
    var all = structsOfDesign(we, d.id);
    var stamping = structStamp && structStamp.designId === d.id;
    h += '<div class="wz-struct-card' + (stamping ? ' is-stamping' : '') + '">';
    h += '<div class="wz-struct-card-head">';
    h += '<esa-text-field size="sm" label="Design name" value="' + gisEscSafe(d.name) + '" onchange="updateStructDesign(\'' + d.id + '\',\'name\',this.value)"></esa-text-field>';
    h += '<button class="wz-struct-del" title="Delete design" aria-label="Delete ' + gisEscSafe(d.name) + '" onclick="deleteStructDesign(\'' + d.id + '\')">&#10005;</button>';
    h += '</div>';
    if (family !== 'fp') h += '<esa-select class="wz-design-type-sel" size="sm" label="Type" data-design-id="' + d.id + '" onchange="updateStructDesign(\'' + d.id + '\',\'structType\',this.value)"></esa-select>';
    h += '<div class="wz-struct-nums">';
    h += wzNumField('Large pieces (&gt;12&quot;)', d.large, 'updateStructDesign(\'' + d.id + '\',\'large\',this.value)');
    h += wzNumField('Small pieces (&lt;12&quot;)', d.small, 'updateStructDesign(\'' + d.id + '\',\'small\',this.value)');
    h += '</div>';
    h += '<div class="wz-struct-place">';
    h += '<button class="pm-draw-btn' + (stamping ? ' active' : '') + '" onclick="startStructStamp(\'' + d.id + '\')">' + (stamping ? '&#10003; Done placing' : '&#9679; Place on map') + '</button>';
    h += '<span class="wz-struct-count">' + all.length + ' placed</span>';
    h += '</div></div>';
  });
  h += '<button class="pm-draw-btn secondary" onclick="addStructDesign(\'' + family + '\')">&#43; Add design</button>';
  h += '</div>';
  return h;
}
// Placed structures whose count fields were opened with "Change counts".
var wzStructCountsOpen = {};
var wzStructMoveOpen = {}; // rows whose Reach select was opened with "Move to another reach"
function openStructCounts(id) { wzStructCountsOpen[id] = true; renderWizardStep(); }
// One placed structure's row.
// In-channel row handlers run on the structure's own reach (the step covers all of them).
function focusStructReach(id) {
  var we = getActiveWE(), e = we && findStructEntry(we, id);
  if (e && e.pc) we.activePCId = e.pc.id;
}
// Moves an in-channel structure to another reach (the row's Reach select).
function moveStructToReach(id, pcId) {
  var we = getActiveWE(), e = we && findStructEntry(we, id); if (!e || !e.pc) return;
  var to = (we.primaryChannels || []).filter(function(p){ return p.id === pcId; })[0];
  if (!to || to === e.pc) return;
  var from = e.pc, s = e.s, t = s.structType || 'cms';
  from.structs = (from.structs || []).filter(function(x){ return x !== s; });
  from.structures[t] = (from.structures[t] || []).filter(function(x){ return x !== s; });
  if (!to.structs) to.structs = [];
  to.structs.push(s);
  if (!to.structures[t]) to.structures[t] = [];
  to.structures[t].push(s);
  delete wzStructMoveOpen[id];
  renumberChannelStructs(we);
  updateLogTotals();
  wizardRefreshIfActive();
}
function wzPlacedStructHtml(we, family, s, num) {
  var d = s.designId ? getStructDesign(we, s.designId) : null;
  var on = family === 'fp' ? '' : 'focusStructReach(\'' + s.id + '\');';
  var isWaiting = pendingStructPoint && pendingStructPoint.id === s.id;
  var t = s.structType || (family === 'fp' ? 'fps' : 'cms');
  var del = family === 'fp' ? 'wizardDelFPStructure(\'' + s.id + '\')' : on + 'wizardDelStructure(\'' + t + '\',\'' + s.id + '\')';
  var h = '<div class="wz-struct-card">';
  h += '<div class="wz-struct-card-head">';
  h += '<span class="wz-struct-num-badge" style="background:' + STRUCT_COLOR[t] + '">' + num + '</span>';
  h += '<esa-select class="wz-struct-design-sel" size="sm" label="Design" data-struct-id="' + s.id + '" data-family="' + family + '" onchange="setStructDesign(\'' + s.id + '\',this.value)"></esa-select>';
  h += '<button class="wz-struct-del" title="Delete structure" aria-label="Delete structure ' + num + '" onclick="' + del + '">&#10005;</button>';
  h += '</div>';
  if (!d) {
    if (family !== 'fp') h += '<esa-select class="wz-struct-type-sel" size="sm" label="Type" data-struct-id="' + s.id + '" onchange="' + on + 'changeStructType(null,\'' + s.id + '\',this.value)"></esa-select>';
    h += '<esa-text-field size="sm" label="Description" placeholder="e.g. Single-key LWD jam" value="' + gisEscSafe(s.desc || '') + '" onchange="' + on + (family === 'fp' ? 'updateFPStructure' : 'updateStructFlat') + '(\'' + s.id + '\',\'desc\',this.value)"></esa-text-field>';
  }
  // A structure that matches its design is one line; its counts open on request.
  if (d && !s.custom && !wzStructCountsOpen[s.id]) {
    h += '<div class="wz-struct-place"><span class="wz-struct-count">' + s.large + ' large, ' + s.small + ' small</span>'
       + '<a href="#" class="wz-struct-link" onclick="event.preventDefault();openStructCounts(\'' + s.id + '\')">Change counts</a></div>';
  } else {
    h += '<div class="wz-struct-nums">';
    h += wzNumField('Large pieces (&gt;12&quot;)', s.large, 'setStructCount(\'' + s.id + '\',\'large\',this.value)');
    h += wzNumField('Small pieces (&lt;12&quot;)', s.small, 'setStructCount(\'' + s.id + '\',\'small\',this.value)');
    h += '</div>';
  }
  if (d && s.custom) h += '<div class="wz-struct-hint">Counts changed from ' + gisEscSafe(d.name) + ' (' + d.large + ' large, ' + d.small + ' small). <a href="#" onclick="event.preventDefault();resetStructToDesign(\'' + s.id + '\')">Reset to design</a></div>';
  // Wrong reach (two reaches close together)? Move it; the select opens on request.
  if (family !== 'fp' && drawnReaches(we).length > 1) {
    if (wzStructMoveOpen[s.id]) h += '<esa-select class="wz-struct-reach-sel" size="sm" label="Reach" data-struct-id="' + s.id + '" onchange="moveStructToReach(\'' + s.id + '\',this.value)"></esa-select>';
    else h += '<a href="#" class="wz-struct-link" onclick="event.preventDefault();wzStructMoveOpen[\'' + s.id + '\']=true;renderWizardStep()">Move to another reach</a>';
  }
  if (!s.latlng) h += '<button class="pm-draw-btn' + (isWaiting ? ' active' : '') + '" onclick="' + on + 'startStructPoint(\'' + t + '\',\'' + s.id + '\')">&#9679; ' + (isWaiting ? 'Click map to place…' : 'Place on map') + '</button>';
  h += '</div>';
  return h;
}
// Totals, with a line per design.
function wzStructTotalsHtml(we, structs) {
  if (!structs.length) return '';
  var tL = 0, tS = 0, by = {}, order = [];
  structs.forEach(function(s){
    tL += (+s.large || 0); tS += (+s.small || 0);
    var d = s.designId ? getStructDesign(we, s.designId) : null, k = d ? d.id : '';
    if (!by[k]) { by[k] = {name: d ? d.name : 'No design', n:0, l:0, sm:0}; order.push(k); }
    by[k].n++; by[k].l += (+s.large || 0); by[k].sm += (+s.small || 0);
  });
  var h = '<div class="wz-struct-totals">';
  order.sort(function(a, b){ return (a === '') - (b === ''); }).forEach(function(k){
    var g = by[k];
    h += '<div class="wz-metric-row"><span class="wz-metric-label">' + gisEscSafe(g.name) + ' × ' + g.n + '</span><span class="wz-metric-val">' + g.l + ' large, ' + g.sm + ' small</span></div>';
  });
  h += '<div class="wz-metric-row"><span class="wz-metric-label">Total large pieces (&gt;12")</span><span class="wz-metric-val">' + tL + '</span></div>';
  h += '<div class="wz-metric-row"><span class="wz-metric-label">Total small pieces (&lt;12")</span><span class="wz-metric-val">' + tS + '</span></div>';
  h += '</div>';
  return h;
}
// After the step renders: options for the type and design dropdowns.
function wireStructSelects(we, bodyPanel) {
  bodyPanel.querySelectorAll('esa-select.wz-design-type-sel').forEach(function(sel){
    var d = getStructDesign(we, sel.dataset.designId);
    sel.options = STRUCT_TYPE_OPTIONS; sel.value = (d && d.structType) || 'cms';
  });
  bodyPanel.querySelectorAll('esa-select.wz-struct-design-sel').forEach(function(sel){
    var e = findStructEntry(we, sel.dataset.structId);
    sel.options = structDesigns(we, sel.dataset.family).map(function(d){ return {label: d.name + (e && e.s.designId === d.id && e.s.custom ? ' (customised)' : ''), value: d.id}; })
      .concat([{label: 'No design', value: ''}]);
    sel.value = (e && e.s.designId) || '';
  });
  bodyPanel.querySelectorAll('esa-select.wz-struct-reach-sel').forEach(function(sel){
    var e = findStructEntry(we, sel.dataset.structId);
    sel.options = drawnReaches(we).map(function(p){ return {label: p.name, value: p.id}; });
    sel.value = (e && e.pc && e.pc.id) || '';
  });
}

// ── Structures ────────────────────────────────────────────────────────────
// we.structures/we.structs hold only floodplain/side-channel types (fps/scs);
// primary-channel types (cms/mcs/css) live on the active primary channel instead.
function structOwner(we, type) {
  return (type === 'fps' || type === 'scs') ? we : getActivePC(we);
}
function globalStructNum(we, type, id) {
  var owner = structOwner(we, type);
  if (!owner.structs) return 1;
  for (var i = 0; i < owner.structs.length; i++) {
    if (owner.structs[i].id === id) return i + 1;
  }
  return 1;
}

// Generate a default description for a new structure: "Mid Channel 1", "Mid Channel 2", etc.
// Call BEFORE pushing the structure onto the array so the count is correct.
function structDefaultDesc(we, type) {
  var existing = (structOwner(we,type).structures[type] || []).length;
  return (STRUCT_LABEL[type] || type) + ' ' + (existing + 1);
}

function addStructure(type, label) {
  var we = getActiveWE(); if (!we) return;
  // Primary channel structures use the flat structs path on the active channel
  var pc = getActivePC(we);
  if (!pc.structs) pc.structs = [];
  var structType = type || 'cms';
  var s = {id:'s-'+Date.now(), structType:structType, desc:structDefaultDesc(we, structType), large:0, small:0, latlng:null, marker:null};
  pc.structs.push(s);
  pc.structures[structType].push(s);
  renderAllStructures();
}

function addFPStructure() {
  var we = getActiveWE(); if (!we) return;
  var s = {id:'s-'+Date.now(), structType:'fps', desc:structDefaultDesc(we, 'fps'), large:0, small:0, latlng:null, marker:null};
  we.structures['fps'].push(s);
  if (!we.fpStructs) we.fpStructs = [];
  we.fpStructs.push(s);
  renderFPStructures();
}

function renderFPStructures() {
  var el = document.getElementById('fp-structs-list'); if (!el) return;
  var we = getActiveWE(); if (!we) return;
  el.innerHTML = '';

  // Use insertion-ordered flat array if available, otherwise reconstruct from fps+scs
  if (!we.fpStructs) {
    we.fpStructs = [];
    ['fps','scs'].forEach(function(t){
      we.structures[t].forEach(function(s){ we.fpStructs.push(s); });
    });
  }

  we.fpStructs.forEach(function(s, i) {
    var type = s.structType || 'fps';
    var col = STRUCT_COLOR[type] || '#2a7a5c';
    var isWaiting = pendingStructPoint && pendingStructPoint.id === s.id;
    var locHTML = s.latlng
      ? '<span class="drawn-result">&#10003; '+s.latlng.lat.toFixed(4)+', '+s.latlng.lng.toFixed(4)+'</span><span class="drawn-redo" onclick="replaceStructPoint(\''+type+'\',\''+s.id+'\')">redo</span>'
      : '<button class="draw-btn'+(isWaiting?' active':'')+'" style="background:'+(isWaiting?'#c07820':col)+';margin-bottom:0" onclick="startStructPoint(\''+type+'\',\''+s.id+'\')">&#9679; Place on map</button>';
    var typeSelect = '<esa-select class="struct-type-sel" size="sm" onchange="changeFPStructType(\''+s.id+'\',this.value)"></esa-select>';
    var div = document.createElement('div');
    div.className = 'multi-entry';
    div.innerHTML = '<div class="multi-entry-head">Structure '+(i+1)
      + '<span style="display:flex;gap:6px;align-items:center">'
      + '<span class="multi-entry-clone" title="Clone" onclick="cloneFPStructure(\''+s.id+'\')">&#10064;</span>'
      + '<span class="multi-entry-del" onclick="delFPStructure(\''+s.id+'\')">&#10005;</span>'
      + '</span></div>'
      + '<div class="f-row"><label>Structure type</label>'+typeSelect+'</div>'
      + '<div class="f-row"><label>Location</label>'+locHTML+'</div>'
      + '<div class="f-row"><esa-text-field label="Description" value="'+s.desc+'" placeholder="e.g. Engineered log jam" size="sm" onchange="updateFPStructure(\''+s.id+'\',\'desc\',this.value)"></esa-text-field></div>'
      + '<div class="f-row"><label># Large pieces (&gt;12&quot; dia)</label><input type="number" value="'+s.large+'" placeholder="0" oninput="updateFPStructure(\''+s.id+'\',\'large\',+this.value)"/></div>'
      + '<div class="f-row"><label># Small pieces (&lt;12&quot; dia)</label><input type="number" value="'+s.small+'" placeholder="0" oninput="updateFPStructure(\''+s.id+'\',\'small\',+this.value)"/></div>';
    el.appendChild(div);
    var fpTypeSel = div.querySelector('esa-select.struct-type-sel');
    fpTypeSel.options = [{label:'Floodplain structure', value:'fps'}, {label:'Secondary channel structure', value:'scs'}];
    fpTypeSel.value = type;
  });
  updateLogTotals();
}

function changeFPStructType(id, newType) {
  var we = getActiveWE(); if (!we) return;
  var oldType = null, s = null;
  ['fps','scs'].forEach(function(t){
    var found = we.structures[t].filter(function(x){return x.id===id;})[0];
    if (found) { s = found; oldType = t; }
  });
  if (!s || oldType === newType) return;
  // Move between typed arrays
  we.structures[oldType] = we.structures[oldType].filter(function(x){return x.id!==id;});
  s.desc = structDefaultDesc(we, newType);
  s.structType = newType;
  we.structures[newType].push(s);
  // fpStructs keeps the same object reference — just update structType on s (already done)
  if (s.marker) {
    // Was calling setStyle() on an icon-based L.Marker (a vector-layer method
    // it doesn't have) — never actually updated the color, and would throw.
    // setIcon() with a freshly-built icon is what changeStructType() already
    // does for the non-floodplain structure types.
    var num = we.fpStructs ? we.fpStructs.indexOf(s) + 1 : we.structures[newType].indexOf(s) + 1;
    s.marker.setIcon(buildStructIcon(num, STRUCT_COLOR[newType]||'#2a7a5c', s.large));
  }
  renderFPStructures();
  if (wizardMode) wizardRefreshIfActive();
}

function updateFPStructure(id, field, val) {
  var we = getActiveWE(); if (!we) return;
  ['fps','scs'].forEach(function(t){
    var s = we.structures[t].filter(function(x){return x.id===id;})[0];
    if (s) {
      s[field] = val;
      if (s.marker && we.fpStructs) {
        var num = we.fpStructs.indexOf(s) + 1;
        if (field === 'desc') {
          s.marker.setTooltipContent(STRUCT_LABEL[s.structType]+' '+num+(val?' – '+val:''));
        }
        if (field === 'large') {
          s.marker.setIcon(buildStructIcon(num, STRUCT_COLOR[s.structType], val));
        }
      }
    }
  });
  updateLogTotals();
}

function delFPStructure(id) {
  var we = getActiveWE(); if (!we) return;
  ['fps','scs'].forEach(function(t){
    var s = we.structures[t].filter(function(x){return x.id===id;})[0];
    if (s && s.marker) map.removeLayer(s.marker);
    we.structures[t] = we.structures[t].filter(function(x){return x.id!==id;});
  });
  if (we.fpStructs) we.fpStructs = we.fpStructs.filter(function(x){return x.id!==id;});
  if (pendingStructPoint && pendingStructPoint.id === id) {
    pendingStructPoint = null;
    document.getElementById('mapwrap').classList.remove('drawing');
    setMapHint('');
  }
  renderFPStructures();
}

function cloneFPStructure(id) {
  var we = getActiveWE(); if (!we) return;
  var orig = null;
  ['fps','scs'].forEach(function(t){
    var found = we.structures[t].filter(function(x){return x.id===id;})[0];
    if (found) orig = found;
  });
  if (!orig) return;
  var clone = {id:'s-'+Date.now(), structType:orig.structType, desc:orig.desc, large:orig.large, small:orig.small, latlng:null, marker:null};
  we.structures[clone.structType].push(clone);
  if (!we.fpStructs) we.fpStructs = [];
  we.fpStructs.push(clone);
  renderFPStructures();
  startStructPoint(clone.structType, clone.id);
}

function renderAllStructures() {
  var el = document.getElementById('structs-list');
  if (!el) {
    // fallback for old per-type lists
    ['cms','mcs','css'].forEach(function(t){ renderStructures(t); });
    return;
  }
  var we = getActiveWE(); if (!we) return;
  var pc = getActivePC(we);
  if (!pc.structs) pc.structs = [];
  el.innerHTML = '';
  pc.structs.forEach(function(s, i) {
    var type = s.structType || 'cms';
    var col = STRUCT_COLOR[type];
    var isWaiting = pendingStructPoint && pendingStructPoint.id === s.id;
    var locHTML = s.latlng
      ? '<span class="drawn-result">&#10003; '+s.latlng.lat.toFixed(4)+', '+s.latlng.lng.toFixed(4)+'</span><span class="drawn-redo" onclick="replaceStructPoint(\''+type+'\',\''+s.id+'\')">redo</span>'
      : '<button class="draw-btn'+(isWaiting?' active':'')+'" style="background:'+(isWaiting?'#c07820':col)+';margin-bottom:0" onclick="startStructPoint(\''+type+'\',\''+s.id+'\')">&#9679; Place on map</button>';
    var typeSelect = '<esa-select class="struct-type-sel" size="sm" onchange="changeStructType(null,\''+s.id+'\',this.value)"></esa-select>';
    var div = document.createElement('div');
    div.className = 'multi-entry';
    div.innerHTML = '<div class="multi-entry-head">Structure '+(i+1)
      + '<span style="display:flex;gap:6px;align-items:center">'
      + '<span class="multi-entry-clone" title="Clone" onclick="cloneStructure(\''+type+'\',\''+s.id+'\')">&#10064;</span>'
      + '<span class="multi-entry-del" onclick="delStructFlat(\''+s.id+'\')">&#10005;</span>'
      + '</span></div>'
      + '<div class="f-row"><label>Structure type</label>'+typeSelect+'</div>'
      + '<div class="f-row"><label>Location</label>'+locHTML+'</div>'
      + '<div class="f-row"><esa-text-field label="Description" value="'+s.desc+'" placeholder="e.g. Single-key LWD jam" size="sm" onchange="updateStructFlat(\''+s.id+'\',\'desc\',this.value)"></esa-text-field></div>'
      + '<div class="f-row"><label># Large pieces (&gt;12&quot; dia)</label><input type="number" value="'+s.large+'" placeholder="0" oninput="updateStructFlat(\''+s.id+'\',\'large\',+this.value)"/></div>'
      + '<div class="f-row"><label># Small pieces (&lt;12&quot; dia)</label><input type="number" value="'+s.small+'" placeholder="0" oninput="updateStructFlat(\''+s.id+'\',\'small\',+this.value)"/></div>';
    el.appendChild(div);
    var typeSel = div.querySelector('esa-select.struct-type-sel');
    typeSel.options = [{label:'Channel margin', value:'cms'}, {label:'Mid channel', value:'mcs'}, {label:'Channel spanning', value:'css'}];
    typeSel.value = type;
  });
  updateLogTotals();
}

function updateStructFlat(id, field, val) {
  var we = getActiveWE(); if (!we) return;
  var pc = getActivePC(we); if (!pc.structs) return;
  var s = pc.structs.filter(function(x){return x.id===id;})[0]; if (!s) return;
  s[field] = val;
  if (s.marker) {
    var num = channelStructList(we).indexOf(s) + 1;
    if (field === 'desc') {
      s.marker.setTooltipContent(STRUCT_LABEL[s.structType||'cms']+' '+num+(val?' – '+val:''));
    }
    if (field === 'large') {
      s.marker.setIcon(buildStructIcon(num, STRUCT_COLOR[s.structType||'cms'], val));
    }
  }
  updateLogTotals();
}

function delStructFlat(id) {
  var we = getActiveWE(); if (!we) return;
  var pc = getActivePC(we); if (!pc.structs) return;
  var s = pc.structs.filter(function(x){return x.id===id;})[0]; if (!s) return;
  if (s.marker) map.removeLayer(s.marker);
  pc.structs = pc.structs.filter(function(x){return x.id!==id;});
  // sync legacy arrays
  ['cms','mcs','css'].forEach(function(t){
    pc.structures[t] = pc.structures[t].filter(function(x){return x.id!==id;});
  });
  renderAllStructures();
}

function changeStructType(oldType, id, newType) {
  var we = getActiveWE(); if (!we) return;
  var pc = getActivePC(we);
  // Find in flat array
  var s = pc.structs && pc.structs.filter(function(x){return x.id===id;})[0];
  if (!s) {
    // fallback: find in typed array
    if (oldType) s = pc.structures[oldType].filter(function(x){return x.id===id;})[0];
  }
  if (!s) return;
  var prevType = s.structType || oldType || 'cms';
  // Set new desc before updating tooltip and syncing arrays
  s.desc = structDefaultDesc(we, newType);
  // Update marker color and tooltip with new desc
  if (s.marker) {
    var col = STRUCT_COLOR[newType];
    var num = channelStructList(we).indexOf(s) + 1 || 1;
    s.marker.setIcon(buildStructIcon(num, col, s.large));
    s.marker.setTooltipContent(STRUCT_LABEL[newType]+' '+num+(s.desc?' – '+s.desc:''));
  }
  s.structType = newType;
  // Sync legacy arrays
  pc.structures[prevType] = (pc.structures[prevType]||[]).filter(function(x){return x.id!==id;});
  if (!pc.structures[newType]) pc.structures[newType] = [];
  if (!pc.structures[newType].some(function(x){return x.id===id;})) pc.structures[newType].push(s);
  renderAllStructures();
  updateLogTotals();
  if (wizardMode) wizardRefreshIfActive();
}

function renderStructures(type) {
  var el=document.getElementById(type+'-list');if(!el)return;
  var we=getActiveWE();if(!we)return;
  var pc=getActivePC(we);
  el.innerHTML='';
  var col=STRUCT_COLOR[type];

  // Count total structures across all types for sequential numbering
  var allStructs = [];
  ['cms','mcs','css'].forEach(function(t){
    pc.structures[t].forEach(function(s){ allStructs.push({type:t, s:s}); });
  });

  pc.structures[type].forEach(function(s, i){
    var globalNum = allStructs.findIndex ? allStructs.findIndex(function(x){return x.s.id===s.id;}) + 1 : i + 1;
    if (globalNum === 0) globalNum = i + 1; // fallback
    var div=document.createElement('div');div.className='multi-entry';
    var isWaiting=pendingStructPoint&&pendingStructPoint.type===type&&pendingStructPoint.id===s.id;
    var locHTML=s.latlng?'<span class="drawn-result">&#10003; '+s.latlng.lat.toFixed(4)+', '+s.latlng.lng.toFixed(4)+'</span><span class="drawn-redo" onclick="replaceStructPoint(\''+type+'\',\''+s.id+'\')">redo</span>':'<button class="draw-btn'+(isWaiting?' active':'')+'" style="background:'+(isWaiting?'#c07820':col)+';margin-bottom:0" onclick="startStructPoint(\''+type+'\',\''+s.id+'\')">&#9679; Place on map</button>';
    var typeSelect = '<esa-select class="struct-type-sel" size="sm" onchange="changeStructType(\''+type+'\',\''+s.id+'\',this.value)"></esa-select>';
    div.innerHTML='<div class="multi-entry-head">Structure '+globalNum+'<span style="display:flex;gap:6px;align-items:center"><span class="multi-entry-clone" title="Clone" onclick="cloneStructure(\''+type+'\',\''+s.id+'\')">&#10064;</span><span class="multi-entry-del" onclick="delStructure(\''+type+'\',\''+s.id+'\')">&#10005;</span></span></div>'+
      '<div class="f-row"><label>Structure type</label>'+typeSelect+'</div>'+
      '<div class="f-row"><label>Location</label>'+locHTML+'</div>'+
      '<div class="f-row"><esa-text-field label="Description" value="'+s.desc+'" placeholder="e.g. Single-key LWD jam" size="sm" onchange="updateStructure(\''+type+'\',\''+s.id+'\',\'desc\',this.value)"></esa-text-field></div>'+
      '<div class="f-row"><label># Large pieces (&gt;12&quot; dia)</label><input type="number" value="'+s.large+'" placeholder="0" oninput="updateStructure(\''+type+'\',\''+s.id+'\',\'large\',+this.value)"/></div>'+
      '<div class="f-row"><label># Small pieces (&lt;12&quot; dia)</label><input type="number" value="'+s.small+'" placeholder="0" oninput="updateStructure(\''+type+'\',\''+s.id+'\',\'small\',+this.value)"/></div>';
    el.appendChild(div);
    var typeSel2 = div.querySelector('esa-select.struct-type-sel');
    typeSel2.options = [{label:'Channel margin', value:'cms'}, {label:'Mid channel', value:'mcs'}, {label:'Channel spanning', value:'css'}];
    typeSel2.value = type;
  });
  updateLogTotals();
}

function updateStructure(type,id,field,val) {
  var we=getActiveWE();if(!we)return;
  var pc=getActivePC(we);
  var s=(pc.structs&&pc.structs.filter(function(x){return x.id===id;})[0])||pc.structures[type].filter(function(x){return x.id===id;})[0];if(!s)return;
  s[field]=val;
  if(s.marker){
    var t2=s.structType||type;
    var num2=channelStructList(we).indexOf(s)+1||globalStructNum(we,t2,id);
    if(field==='desc'){
      s.marker.setTooltipContent(STRUCT_LABEL[t2]+' '+num2+(val?' – '+val:''));
    }
    if(field==='large'){
      s.marker.setIcon(buildStructIcon(num2, STRUCT_COLOR[t2], val));
    }
  }
  updateLogTotals();
}

function cloneStructure(type,id) {
  var we=getActiveWE();if(!we)return;
  var pc=getActivePC(we);
  var s=(pc.structs&&pc.structs.filter(function(x){return x.id===id;})[0])||pc.structures[type].filter(function(x){return x.id===id;})[0];if(!s)return;
  var clone={id:'s-'+Date.now(),structType:s.structType||type,desc:s.desc,large:s.large,small:s.small,latlng:null,marker:null};
  if (!pc.structs) pc.structs = [];
  pc.structs.push(clone);
  pc.structures[clone.structType||type].push(clone);
  renderAllStructures();
  startStructPoint(clone.structType||type,clone.id);
}

function delStructure(type,id) {
  var we=getActiveWE();if(!we)return;
  var pc=getActivePC(we);
  var s=(pc.structs&&pc.structs.filter(function(x){return x.id===id;})[0])||pc.structures[type].filter(function(x){return x.id===id;})[0];
  if(s&&s.marker)map.removeLayer(s.marker);
  if(pc.structs)pc.structs=pc.structs.filter(function(x){return x.id!==id;});
  ['cms','mcs','css'].forEach(function(t){pc.structures[t]=pc.structures[t].filter(function(x){return x.id!==id;});});
  if(pendingStructPoint&&pendingStructPoint.id===id){pendingStructPoint=null;document.getElementById('mapwrap').classList.remove('drawing');setMapHint('');}
  renderAllStructures();
}

function updateLogTotals() {
  var we=getActiveWE();if(!we)return;var tL=0,tS=0;
  var pc=getActivePC(we);
  ['cms','mcs','css'].forEach(function(t){pc.structures[t].forEach(function(s){tL+=+s.large||0;tS+=+s.small||0;});});
  ['fps','scs'].forEach(function(t){we.structures[t].forEach(function(s){tL+=+s.large||0;tS+=+s.small||0;});});
  var cl=document.getElementById('calc-large-logs');if(cl)cl.textContent=tL||'—';
  var cs=document.getElementById('calc-small-logs');if(cs)cs.textContent=tS||'—';
}

// Client-requested: scale each wood-structure dot by its own # large pieces
// (>12" dia) instead of always drawing the same 20px circle — a structure
// with more large wood should read as visually bigger on the map, not just
// carry a bigger number in its tooltip/table. Diameter grows with
// sqrt(large), so it's AREA (what the eye actually compares) that scales
// roughly linearly with piece count — the standard convention for
// proportional-symbol maps, not diameter itself. Clamped so a 0-piece
// structure is still a clearly visible target and a very large one doesn't
// swallow the map.
// Widened from an earlier 18-44px/×6 curve, which saturated at the max size
// by ~19 large pieces — real structures range well beyond that, so most of
// them looked identical. This range doesn't saturate until ~64.
var STRUCT_DOT_MIN = 16, STRUCT_DOT_MAX = 60;
function structDotSize(large) {
  var n = Math.max(0, +large || 0);
  return Math.round(Math.min(STRUCT_DOT_MAX, STRUCT_DOT_MIN + Math.sqrt(n) * 5.5));
}
function buildStructIcon(num, col, large) {
  var size = structDotSize(large);
  var fontSize = Math.max(9, Math.round(size * 0.5));
  var html = '<div style="width:'+size+'px;height:'+size+'px;border-radius:50%;background:'+col+';border:2.5px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font-size:'+fontSize+'px;font-weight:700;color:#fff;">'+num+'</div>';
  return L.divIcon({className:'', iconSize:[size,size], iconAnchor:[size/2,size/2], html: html});
}

function startStructPoint(type,id) {
  pendingStructPoint={type:type,id:id,weId:activeWEId};sowDrawing=null;ppDrawing=null;drawPts=[];clearPreview();
  document.getElementById('mapwrap').classList.add('drawing');setMapHint('Click map to place structure location');
  if (type==='fps'||type==='scs') renderFPStructures();
  else renderStructures(type);
}
function replaceStructPoint(type,id) {
  var we=getActiveWE();if(!we)return;var s=structOwner(we,type).structures[type].filter(function(x){return x.id===id;})[0];if(!s)return;
  if(s.marker){map.removeLayer(s.marker);s.marker=null;}s.latlng=null;startStructPoint(type,id);
}
function placeStructPoint(latlng) {
  if(!pendingStructPoint)return;
  var we=getWE(pendingStructPoint.weId);if(!we)return;
  if (!isPtInsidePerimeter(we, latlng)) {
    setMapHint('That\'s outside your project boundary — click map to place structure location');
    return;
  }
  var type=pendingStructPoint.type,id=pendingStructPoint.id;
  var owner=structOwner(we,type);
  var s = (owner.structs && owner.structs.filter(function(x){return x.id===id;})[0])
       || owner.structures[type].filter(function(x){return x.id===id;})[0];
  if(!s){pendingStructPoint=null;return;}
  if(s.marker)map.removeLayer(s.marker);
  var col=STRUCT_COLOR[type];
  var num;
  if ((type==='fps'||type==='scs') && we.fpStructs) {
    num = we.fpStructs.indexOf(s) + 1;
    if (num <= 0) num = owner.structures[type].indexOf(s) + 1;
  } else {
    num = channelStructList(we).indexOf(s) + 1 || globalStructNum(we,type,id);
  }
  var icon=buildStructIcon(num, col, s.large);
  s.marker=L.marker(latlng,{icon:icon}).bindTooltip(STRUCT_LABEL[type]+' '+num+(s.desc?' – '+s.desc:'')).addTo(map);
  s.latlng=latlng;pendingStructPoint=null;
  document.getElementById('mapwrap').classList.remove('drawing');setMapHint('');
  if (type==='fps'||type==='scs') renderFPStructures();
  else renderAllStructures();
  wizardRefreshIfActive();
}

// ── Line vertex editing ───────────────────────────────────────────────────
var editHandles = [];   // L.circleMarker handles currently shown

// ── Polygon vertex editing (for any PP polygon) ───────────────────────────
function startPolyEdit(id) {
  var we = getActiveWE(); if (!we) return;
  var d = ppOwner(we,id).ppData[id]; if (!d) return;
  // Unlike startLineEdit, this used to leave whatever hint was already showing (a
  // leftover error/status message from an unrelated prior action) up for the entire
  // edit session, since none of the branches below ever touch it.
  setMapHint('');
  var col = id === 'area_fp' ? PP_COLOR.bufferFp : PP_COLOR.polygon;
  var m = PP_DEFS.filter(function(x){return x.id===id;})[0];
  var tipLabel = m ? m.label : id;

  // fp_poly: edit the outer boundary ring, not the donut (which has a hole)
  if (id === 'fp_poly' && d._pts) {
    if (d.layer) { map.removeLayer(d.layer); d.layer = null; }
    d.layer = L.polygon(d._pts.slice(), {
      color:mapColor('floodplain'), fillColor:mapColor('floodplain'), fillOpacity:0.18, weight:2, dashArray:PRE_PROJECT_DASH, interactive:false
    }).bindTooltip('Existing floodplain (editing)').addTo(map);
    d._editingBoundary = true;
    lineEditing = {type:'pp-poly', id:id, weId:activeWEId, layer:d.layer};
    buildPolyEditHandles(d.layer, d._pts.slice());
    document.getElementById('edit-done-bar').style.display='flex';
    document.getElementById('mapwrap').classList.add('editing');
    repositionMapOverlays();
    if (wizardMode) renderWizardStep();
    return;
  }

  // pc_fp: same approach — edit the outer boundary, rebuild donut on commit
  if (id === 'pc_fp' && d._pts) {
    if (d.layer) { map.removeLayer(d.layer); d.layer = null; }
    d.layer = L.polygon(d._pts.slice(), {
      color:mapColor('floodplainDesigned'), fillColor:mapColor('floodplainDesigned'), fillOpacity:0.18, weight:2, interactive:false
    }).bindTooltip('Designed floodplain (editing)').addTo(map);
    d._editingBoundary = true;
    lineEditing = {type:'pp-poly', id:id, weId:activeWEId, layer:d.layer};
    buildPolyEditHandles(d.layer, d._pts.slice());
    document.getElementById('edit-done-bar').style.display='flex';
    document.getElementById('mapwrap').classList.add('editing');
    repositionMapOverlays();
    if (wizardMode) renderWizardStep();
    return;
  }

  // Special handling for area_fp: edit the boundary polygon, not the donut
  if (id === 'area_fp' && d._fpBoundaryDrawn && d._fpBoundaryPts) {
    // Create a temporary editable polygon from boundary pts
    if (d._donutLayer) { map.removeLayer(d._donutLayer); d._donutLayer = null; }
    d.layer = L.polygon(d._fpBoundaryPts.slice(), {
      color: col, fillColor: col, fillOpacity: 0.18, weight: 2, interactive: false
    }).bindTooltip('Existing floodplain boundary (editing)').addTo(map);
    d.userDrawn = true; // temp — so the edit system works
    d._editingBoundary = true;
  } else if (!d.layer) {
    // if user already has a drawn polygon, edit that; else promote buffer to editable polygon
    if (!d.bufferLayer) return;
    var bufPts = d.bufferLayer.getLatLngs();
    var outerPts = (bufPts.length && Array.isArray(bufPts[0])) ? bufPts[0] : bufPts;
    d.layer = L.polygon(outerPts.slice(), {
      color: col, fillColor: col, fillOpacity: 0.18, weight: 2, interactive: false
    }).bindTooltip(tipLabel).addTo(map);
    d.valueM = geoAreaM2(outerPts);
    d.userDrawn = true;
    map.removeLayer(d.bufferLayer); d.bufferLayer = null;
  }
  if (lineEditing) cancelLineEdit();
  ppDrawing = null; sowDrawing = null; pendingStructPoint = null; drawPts = []; clearPreview();
  document.getElementById('mapwrap').classList.remove('drawing');
  lineEditing = {type: 'pp-poly', id: id, weId: activeWEId, layer: d.layer};
  var ring = d.layer.getLatLngs();
  if (ring.length && Array.isArray(ring[0])) ring = ring[0];
  buildPolyEditHandles(d.layer, ring);
  document.getElementById('edit-done-bar').style.display = 'flex'; document.getElementById('mapwrap').classList.add('editing'); repositionMapOverlays();
  renderPMRow(m);
}

// Vertex editing for a multi-entry fpMulti polygon (existing wetlands, wetland
// enhancement, grading, road removal, etc.) — these live in we.sowLayers, not
// we.ppData, so they need their own entry point rather than startPolyEdit's
// (which is hardcoded to ppOwner(we,id).ppData[id]). Reuses the same
// buildPolyEditHandles()/commitLineEdit() machinery via lineEditing.type
// 'sow-poly'; see the commitLineEdit branch for the sowLayers write-back.
function startFPMultiPolyEdit(key, id) {
  var we = getActiveWE(); if (!we) return;
  var owner = sowOwner(we, id);
  var d = owner.sowLayers[id];
  if (!d || !d.layer) return;
  if (lineEditing) cancelLineEdit();
  ppDrawing = null; sowDrawing = null; pendingStructPoint = null; drawPts = []; clearPreview();
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
  if (key === 'fp_wetland_enhance') {
    // On the map it's split into addition and enhancement, which the vertex handles
    // can't edit. Edit the outline the user drew instead, as a dashed stand-in;
    // commitLineEdit splits it again on finish.
    var stand = L.polygon(d._drawnPts.slice(), {color: WETLAND_COLOR.enhance, weight: 2, dashArray: '6 4', fillOpacity: 0.05, interactive: false}).addTo(map);
    lineEditing = {type: 'sow-poly', id: id, weId: activeWEId, layer: stand, fpMultiKey: key, enhanceRedo: true};
    buildPolyEditHandles(stand, stand.getLatLngs()[0]);
    setMapHint('Editing the outline you drew. Addition and enhancement are worked out again when you finish.');
    document.getElementById('edit-done-bar').style.display = 'flex'; document.getElementById('mapwrap').classList.add('editing'); repositionMapOverlays();
    if (wizardMode) renderWizardStep();
    return;
  }
  lineEditing = {type: 'sow-poly', id: id, weId: activeWEId, layer: d.layer, fpMultiKey: key};
  var ring = d.layer.getLatLngs();
  if (ring.length && Array.isArray(ring[0])) ring = ring[0];
  buildPolyEditHandles(d.layer, ring);
  document.getElementById('edit-done-bar').style.display = 'flex'; document.getElementById('mapwrap').classList.add('editing'); repositionMapOverlays();
  if (wizardMode) renderWizardStep();
}

function buildPolyEditHandles(layer, ring) {
  clearEditHandles();
  // for a polygon ring, build handles on all vertices (the ring closes back to [0])
  ring.forEach(function(latlng, idx) {
    var h = L.circleMarker(latlng, {
      radius: 7, color: '#c07820', weight: 2,
      fillColor: '#fff', fillOpacity: 1, interactive: true, bubblingMouseEvents: false, className: 'msow-edit-handle'
    }).addTo(map);
    h._editIdx = idx;
    h._editLayer = layer;
    h._isPoly = true;
    h.on('mousedown', function(e) {
      if (e.originalEvent.button === 2) return;
      L.DomEvent.stop(e);
      map.dragging.disable();
      document.body.style.userSelect = 'none';
      var onMove = function(domEvt) {
        var latlng = map.mouseEventToLatLng(domEvt);
        if (lineEditing && (lineEditing.id === 'fp_poly' || lineEditing.id === 'pc_fp')) {
          latlng = snapToPerimeter(getActiveWE(), latlng);
        }
        var lls = h._editLayer.getLatLngs();
        var flat = (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
        flat[h._editIdx] = latlng;
        setPolyOuterRing(h._editLayer, flat);
        h.setLatLng(latlng);
        rebuildPolyMidHandles(h._editLayer);
      };
      var onUp = function() {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.body.style.userSelect = '';
        map.dragging.enable(); // re-enable panning after handle release
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
    h.on('contextmenu', function(e) {
      L.DomEvent.stop(e);
      var lls = h._editLayer.getLatLngs();
      var flat = (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
      if (flat.length <= 3) return; // keep at least 3 pts for polygon
      flat.splice(h._editIdx, 1);
      setPolyOuterRing(h._editLayer, flat);
      buildPolyEditHandles(h._editLayer, flat);
    });
    h.bindTooltip('Drag to move · right-click to delete', {sticky:true, className:'vertex-tip'});
    editHandles.push(h);
  });
  buildPolyMidHandles(layer, ring);
}

function buildPolyMidHandles(layer, ring) {
  var n = ring.length;
  for (var i = 0; i < n; i++) {
    (function(i) {
      var next = (i + 1) % n;
      var mid = L.latLng(
        (ring[i].lat + ring[next].lat) / 2,
        (ring[i].lng + ring[next].lng) / 2
      );
      var h = L.circleMarker(mid, {
        radius: 5, color: '#c07820', weight: 1.5,
        fillColor: '#c07820', fillOpacity: 0.5, interactive: true, bubblingMouseEvents: false, className: 'msow-edit-handle'
      }).addTo(map);
      h._isMid = true; h._isPoly = true;
      h._midAfter = i;
      h._editLayer = layer;
      h.on('mousedown', function(e) {
        L.DomEvent.stop(e);
        var lls = layer.getLatLngs();
        var flat = (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
        flat.splice(h._midAfter + 1, 0, h.getLatLng());
        setPolyOuterRing(layer, flat);
        buildPolyEditHandles(layer, layer.getLatLngs()[0] || layer.getLatLngs());
        var newHandle = editHandles[h._midAfter + 1];
        if (newHandle) newHandle.fire('mousedown', e);
      });
      editHandles.push(h);
    })(i);
  }
}

function rebuildPolyMidHandles(layer) {
  var kept = [];
  editHandles.forEach(function(h) {
    if (h._isMid) { map.removeLayer(h); } else { kept.push(h); }
  });
  editHandles = kept;
  var ring = layer.getLatLngs();
  if (ring.length && Array.isArray(ring[0])) ring = ring[0];
  buildPolyMidHandles(layer, ring);
}

function startLineEdit(type, id) {
  var we = getActiveWE(); if (!we) return;
  var layer = null;
  if (type === 'pp') {
    var d = we.ppData[id]; if (!d) return;
    // For metrics stored without a map layer (e.g. valley_len), create a temp layer for editing
    if (!d.layer && d._pts && d._pts.length >= 2) {
      var m0 = PP_DEFS.filter(function(x){return x.id===id;})[0];
      var col0 = PP_COLOR.line || '#c07820';
      d.layer = L.polyline(d._pts, {color:col0, weight:2, dashArray:'4,3', interactive:false})
        .bindTooltip(m0 ? m0.label : id).addTo(map);
      d._tempLayer = true;
    }
    if (!d.layer) return;
    layer = d.layer;
  } else {
    var d2 = sowOwner(we,id).sowLayers[id]; if (!d2 || !d2.layer) return;
    layer = d2.layer;
  }
  // cancel any active drawing or prior edit
  if (lineEditing) cancelLineEdit();
  ppDrawing = null; sowDrawing = null; pendingStructPoint = null; drawPts = []; clearPreview();
  document.getElementById('mapwrap').classList.remove('drawing');

  lineEditing = {type: type, id: id, weId: activeWEId, layer: layer};
  buildEditHandles(layer);
  setMapHint('');
  document.getElementById('edit-done-bar').style.display = 'flex'; document.getElementById('mapwrap').classList.add('editing'); repositionMapOverlays();
  var ddb = document.getElementById('draw-done-btn'); if (ddb) ddb.style.display = 'none';
  // Hide reach arrows during editing — recalculated on commit
  if (id === 'reach_len') { var _weE=getWE(activeWEId); setFlowArrowOpacity(_weE&&_weE.ppData['reach_len'], 0); }
  if (id === 'pc-reach') { var _wePC=getWE(activeWEId); setFlowArrowOpacity(_wePC&&getActivePC(_wePC).sowLayers['pc-reach'], 0); }
  // reflect editing state in sidebar
  if (type === 'pp') {
    var m = PP_DEFS.filter(function(x){return x.id===id;})[0];
    renderPMRow(m);
  }
}

function buildEditHandles(layer) {
  clearEditHandles();
  var pts = layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  pts.forEach(function(latlng, idx) {
    var h = L.circleMarker(latlng, {
      radius: 7, color: '#c07820', weight: 2,
      fillColor: '#fff', fillOpacity: 1, interactive: true, bubblingMouseEvents: false, className: 'msow-edit-handle'
    }).addTo(map);
    h._editIdx = idx;
    h._editLayer = layer;
    h.on('mousedown', function(e) {
      if (e.originalEvent.button === 2) return; // right-click handled separately
      L.DomEvent.stop(e);
      map.dragging.disable();
      document.body.style.userSelect = 'none';
      var onMove = function(domEvt) {
        var latlng = map.mouseEventToLatLng(domEvt);
        var lls = h._editLayer.getLatLngs();
        if (lls.length && Array.isArray(lls[0])) {
          lls[0][h._editIdx] = latlng;
          h._editLayer.setLatLngs(lls);
        } else {
          lls[h._editIdx] = latlng;
          h._editLayer.setLatLngs(lls);
        }
        h.setLatLng(latlng);
        rebuildMidHandles(h._editLayer);
      };
      var onUp = function() {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.body.style.userSelect = '';
        map.dragging.enable(); // re-enable panning after handle release
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
    h.on('contextmenu', function(e) {
      L.DomEvent.stop(e);
      var lls = h._editLayer.getLatLngs();
      var flat = (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
      if (flat.length <= 2) return; // keep at least 2 pts
      flat.splice(h._editIdx, 1);
      h._editLayer.setLatLngs(lls.length && Array.isArray(lls[0]) ? [flat] : flat);
      buildEditHandles(h._editLayer);
    });
    h.bindTooltip('Drag to move · right-click to delete', {sticky:true, className:'vertex-tip'});
    editHandles.push(h);
  });
  buildMidHandles(layer);
}

function buildMidHandles(layer) {
  var pts = layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  for (var i = 0; i < pts.length - 1; i++) {
    (function(i){
      var mid = L.latLng(
        (pts[i].lat + pts[i+1].lat) / 2,
        (pts[i].lng + pts[i+1].lng) / 2
      );
      var h = L.circleMarker(mid, {
        radius: 5, color: '#c07820', weight: 1.5,
        fillColor: '#c07820', fillOpacity: 0.5, interactive: true, bubblingMouseEvents: false, className: 'msow-edit-handle'
      }).addTo(map);
      h._isMid = true;
      h._midAfter = i; // insert after index i
      h._editLayer = layer;
      h.on('mousedown', function(e) {
        L.DomEvent.stop(e);
        // promote midpoint to real vertex
        var lls = layer.getLatLngs();
        var flat = (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
        flat.splice(h._midAfter + 1, 0, h.getLatLng());
        layer.setLatLngs(flat.length && Array.isArray(lls[0]) ? [flat] : flat);
        buildEditHandles(layer); // rebuild all handles with new vertex count
        // immediately start dragging the new vertex handle
        var newHandle = editHandles[h._midAfter + 1];
        if (newHandle) newHandle.fire('mousedown', e);
      });
      editHandles.push(h);
    })(i);
  }
}

function rebuildMidHandles(layer) {
  // remove only midpoint handles and rebuild them
  var kept = [];
  editHandles.forEach(function(h) {
    if (h._isMid) { map.removeLayer(h); }
    else { kept.push(h); }
  });
  editHandles = kept;
  buildMidHandles(layer);
}

function clearEditHandles() {
  editHandles.forEach(function(h){ map.removeLayer(h); });
  editHandles = [];
}

var panShapeActive = false;

function togglePanShape() {
  panShapeActive = !panShapeActive;
  var btn = document.getElementById('pan-shape-btn');
  if (btn) {
    btn.style.background = panShapeActive ? '#c07820' : '#1a3a5c';
    btn.textContent = panShapeActive ? '\u2715 Exit pan' : '\u21d5 Pan shape';
  }
  if (!lineEditing) return;
  var drawDoneBtn = document.getElementById('draw-done-btn');
  if (panShapeActive) {
    editHandles.forEach(function(h){ h.setStyle({opacity:0.3, fillOpacity:0.3}); });
    setMapHint('Drag anywhere on the map to shift the shape');
    document.getElementById('mapwrap').classList.add('drawing');
    if (drawDoneBtn) drawDoneBtn.style.display = 'none';
    document.getElementById('map').addEventListener('mousedown', _panShapeMapMousedown);
  } else {
    editHandles.forEach(function(h){ h.setStyle({opacity:1, fillOpacity:1}); });
    setMapHint('');
    document.getElementById('mapwrap').classList.remove('drawing');
    if (drawDoneBtn) drawDoneBtn.style.display = '';
    document.getElementById('map').removeEventListener('mousedown', _panShapeMapMousedown);
  }
}

function _panShapeMapMousedown(e) {
  if (!panShapeActive || !lineEditing) return;
  if (e.button !== 0) return; // left click only
  e.preventDefault();
  e.stopPropagation();
  map.dragging.disable();
  document.body.style.userSelect = 'none';
  var startLatLng = map.mouseEventToLatLng(e);
  var layer = lineEditing.layer;

  var onMove = function(domEvt) {
    var curLatLng = map.mouseEventToLatLng(domEvt);
    var dLat = curLatLng.lat - startLatLng.lat;
    var dLng = curLatLng.lng - startLatLng.lng;
    startLatLng = curLatLng;
    var lls = layer.getLatLngs();
    var flat = (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
    var shift = function(ring) {
      for (var i = 0; i < ring.length; i++) ring[i] = L.latLng(ring[i].lat + dLat, ring[i].lng + dLng);
    };
    shift(flat);
    var panHoles = polyHoleRings(layer);
    panHoles.forEach(shift); // islands move with the outline
    layer.setLatLngs((lls.length && Array.isArray(lls[0])) ? [flat].concat(panHoles) : flat);
    editHandles.forEach(function(h) {
      if (!h._isMid && h._editIdx !== undefined) h.setLatLng(flat[h._editIdx]);
    });
    rebuildMidHandles(layer);
  };

  var onUp = function() {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
    document.body.style.userSelect = '';
    map.dragging.enable();
  };

  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
}

// ── Reference image layers ──────────────────────────────────────────────────
// User-uploaded images (site plans, sketches, aerial photos) used as tracing paper
// under the drawing tools. Any number can be loaded; each has its own visibility,
// opacity, rotation and position. No georeferencing — the user drags/resizes an
// image by eye against the basemap, then locks it so map clicks pass through to
// drawing. Only one image is in positioning mode at a time (refImagePositioning).
// Images added later sit on top of earlier ones.
var refImageSeq = 0;

function handleRefImageFiles(files) {
  files = Array.prototype.slice.call(files || []);
  if (!files.length) return;
  var settled = 0, created = [], failed = [];
  var done = function() {
    if (++settled < files.length) return;
    if (failed.length) setMapHint('Couldn\'t open ' + failed.join(', ') + ' as an image');
    // Open positioning on the last image of the batch (the one on top).
    var last = created.filter(Boolean).pop();
    if (last) enterRefImagePositionMode(last);
  };
  files.forEach(function(file, i) {
    var reader = new FileReader();
    reader.onload = function(e) {
      var dataUrl = e.target.result;
      var img = new Image();
      img.onload = function() {
        // Offset each new image a little so several added at once don't stack exactly.
        var offset = (refImages.length % 6) * 24;
        created[i] = createRefImageOverlay(dataUrl, img.naturalWidth, img.naturalHeight, file.name, offset);
        done();
      };
      img.onerror = function() { failed.push(file.name); done(); };
      img.src = dataUrl;
    };
    reader.onerror = function() { failed.push(file.name); done(); };
    reader.readAsDataURL(file);
  });
}

function createRefImageOverlay(dataUrl, natW, natH, fileName, offsetPx) {
  var mapSize = map.getSize();
  var centerPt = map.latLngToContainerPoint(map.getCenter()).add(L.point(offsetPx || 0, offsetPx || 0));
  var targetW = Math.min(mapSize.x, mapSize.y) * 0.6;
  var targetH = targetW * (natH / natW);
  var nw = map.containerPointToLatLng(L.point(centerPt.x - targetW / 2, centerPt.y - targetH / 2));
  var se = map.containerPointToLatLng(L.point(centerPt.x + targetW / 2, centerPt.y + targetH / 2));
  var bounds = L.latLngBounds(nw, se);
  var overlay = L.imageOverlay(dataUrl, bounds, {opacity: 0.85, interactive: true}).addTo(map);
  var imgEl = overlay.getElement();
  if (imgEl) imgEl.style.pointerEvents = 'none'; // starts locked; enterRefImagePositionMode() opens it up

  var ri = {
    id: 'refimg-' + (++refImageSeq),
    overlay: overlay, bounds: bounds, opacity: 0.85, rotation: 0,
    fileName: fileName, naturalW: natW, naturalH: natH, locked: true, visible: true
  };
  refImages.push(ri);
  applyRefImageTransform(ri);
  bumpRefImageZoomHandler();
  attachRefImageBodyDrag(ri);
  renderRefImageSection();
  return ri;
}

// Leaflet's ImageOverlay positions its own <img> via L.DomUtil.setPosition(), which
// sets style.transform to a plain translate3d(...) on every setBounds()/zoom/viewreset
// — so a naive `imgEl.style.transform = 'rotate(...)'` gets silently stomped on the
// next drag, resize, or map move. Instead we always recompute the combined transform
// from Leaflet's own last-applied position (img._leaflet_pos, a stable Leaflet
// internal) plus our rotation, and call this after anything that could trigger either.
// Each ImageOverlay re-positions its <img> in its own 'zoom'/'viewreset' listener,
// and listeners run in the order they were added — so the rotation re-apply must
// be (re)registered AFTER every overlay is added, or a later image's own reset
// stomps its rotation on the next zoom. bumpRefImageZoomHandler() moves it last.
function reapplyAllRefImageTransforms() { refImages.forEach(function(r){ applyRefImageTransform(r); }); }
function bumpRefImageZoomHandler() {
  map.off('zoom viewreset', reapplyAllRefImageTransforms);
  map.on('zoom viewreset', reapplyAllRefImageTransforms);
}
function applyRefImageTransform(ri) {
  if (!ri) return;
  var imgEl = ri.overlay.getElement();
  if (!imgEl) return;
  var pos = imgEl._leaflet_pos;
  var translate = pos ? 'translate3d(' + pos.x + 'px,' + pos.y + 'px,0)' : '';
  imgEl.style.transformOrigin = 'center center';
  imgEl.style.transform = translate + (ri.rotation ? ' rotate(' + ri.rotation + 'deg)' : '');
}

function setRefImageBounds(ri, newBounds) {
  ri.bounds = newBounds;
  ri.overlay.setBounds(newBounds);
  applyRefImageTransform(ri);
  positionRefImageHandles(ri);
}

function attachRefImageBodyDrag(ri) {
  var el = ri.overlay.getElement();
  if (!el) return;
  L.DomEvent.on(el, 'mousedown', function(e) {
    if (e.button !== 0 || ri.locked) return;
    L.DomEvent.stop(e);
    map.dragging.disable();
    document.body.style.userSelect = 'none';
    var start = map.mouseEventToLatLng(e);
    var onMove = function(domEvt) {
      var cur = map.mouseEventToLatLng(domEvt);
      var dLat = cur.lat - start.lat, dLng = cur.lng - start.lng;
      start = cur;
      var b = ri.bounds;
      setRefImageBounds(ri, L.latLngBounds(
        L.latLng(b.getSouth() + dLat, b.getWest() + dLng),
        L.latLng(b.getNorth() + dLat, b.getEast() + dLng)
      ));
    };
    var onUp = function() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.body.style.userSelect = '';
      map.dragging.enable();
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

var REF_IMG_OPPOSITE_CORNER = {nw: 'se', ne: 'sw', se: 'nw', sw: 'ne'};

function refImageCorners(bounds) {
  return {
    nw: L.latLng(bounds.getNorth(), bounds.getWest()),
    ne: L.latLng(bounds.getNorth(), bounds.getEast()),
    se: L.latLng(bounds.getSouth(), bounds.getEast()),
    sw: L.latLng(bounds.getSouth(), bounds.getWest())
  };
}

// Corner handles exist only for the image being positioned.
function buildRefImageHandles(ri) {
  clearRefImageHandles();
  if (!ri) return;
  var corners = refImageCorners(ri.bounds);
  Object.keys(corners).forEach(function(key) {
    var h = L.circleMarker(corners[key], {
      radius: 7, color: '#1a7abf', weight: 2, fillColor: '#fff', fillOpacity: 1,
      interactive: true, bubblingMouseEvents: false, className: 'msow-edit-handle'
    }).addTo(map);
    h.bindTooltip('Drag to resize', {sticky: true, className: 'vertex-tip'});
    h.on('mousedown', function(e) {
      if (e.originalEvent.button !== 0) return;
      L.DomEvent.stop(e);
      map.dragging.disable();
      document.body.style.userSelect = 'none';
      var aspect = ri.naturalW / ri.naturalH;
      var onMove = function(domEvt) {
        var anchorLatLng = refImageCorners(ri.bounds)[REF_IMG_OPPOSITE_CORNER[key]];
        var anchorPt = map.latLngToContainerPoint(anchorLatLng);
        var curPt = map.mouseEventToContainerPoint(domEvt);
        var dx = curPt.x - anchorPt.x, dy = curPt.y - anchorPt.y;
        var w = Math.abs(dx), h2 = w / aspect;
        if (Math.abs(dy) > h2) { h2 = Math.abs(dy); w = h2 * aspect; }
        var signX = dx < 0 ? -1 : 1, signY = dy < 0 ? -1 : 1;
        var newCornerLatLng = map.containerPointToLatLng(L.point(anchorPt.x + signX * w, anchorPt.y + signY * h2));
        setRefImageBounds(ri, L.latLngBounds(anchorLatLng, newCornerLatLng));
      };
      var onUp = function() {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.body.style.userSelect = '';
        map.dragging.enable();
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
    refImageHandles[key] = h;
  });
}

function positionRefImageHandles(ri) {
  if (!ri || ri !== refImagePositioning) return;
  var corners = refImageCorners(ri.bounds);
  Object.keys(corners).forEach(function(key) {
    if (refImageHandles[key]) refImageHandles[key].setLatLng(corners[key]);
  });
}

function clearRefImageHandles() {
  Object.keys(refImageHandles).forEach(function(key) {
    if (refImageHandles[key]) map.removeLayer(refImageHandles[key]);
  });
  refImageHandles = {};
}

function setRefImageInteractive(ri, on) {
  var imgEl = ri.overlay.getElement();
  if (imgEl) { imgEl.style.pointerEvents = on ? 'auto' : 'none'; imgEl.style.cursor = on ? 'move' : ''; }
}

function enterRefImagePositionMode(ri) {
  if (!ri) return;
  if (refImagePositioning && refImagePositioning !== ri) finishRefImagePositioning();
  refImagePositioning = ri;
  ri.locked = false;
  setRefImageInteractive(ri, true);
  buildRefImageHandles(ri);
  var bar = document.getElementById('ref-image-position-bar');
  if (bar) bar.classList.add('visible');
  document.getElementById('mapwrap').classList.add('positioning-ref-image');
  repositionMapOverlays();
  renderRefImageSection();
}

// Called with no argument from the positioning bar's Done button and on wizard
// step changes: it finishes whichever image is being positioned.
function finishRefImagePositioning() {
  var ri = refImagePositioning;
  if (!ri) return;
  refImagePositioning = null;
  ri.locked = true;
  setRefImageInteractive(ri, false);
  clearRefImageHandles();
  var bar = document.getElementById('ref-image-position-bar');
  if (bar) bar.classList.remove('visible');
  document.getElementById('mapwrap').classList.remove('positioning-ref-image');
  renderRefImageSection();
}

function removeRefImage(ri) {
  if (!ri) return;
  if (refImagePositioning === ri) finishRefImagePositioning();
  map.removeLayer(ri.overlay);
  refImages = refImages.filter(function(x){ return x !== ri; });
  renderRefImageSection();
}

function setRefImageOpacity(ri, v) {
  ri.opacity = v;
  ri.overlay.setOpacity(v);
}

function setRefImageRotation(ri, deg) {
  ri.rotation = deg;
  applyRefImageTransform(ri);
}

function setRefImageVisible(ri, v) {
  ri.visible = v;
  if (v) {
    // Leaflet rebuilds the <img> on re-add, so re-apply lock state + drag + rotation.
    // Re-adding also puts it on top of the other images.
    ri.overlay.addTo(map);
    bumpRefImageZoomHandler();
    setRefImageInteractive(ri, !ri.locked);
    applyRefImageTransform(ri);
    attachRefImageBodyDrag(ri);
  } else {
    if (refImagePositioning === ri) finishRefImagePositioning();
    map.removeLayer(ri.overlay);
  }
  renderRefImageSection();
}

function renderRefImageItem(ri) {
  var item = document.createElement('div');
  item.className = 'ref-img-item';

  var row = document.createElement('label');
  row.className = 'layer-row ref-img-row';
  var visCb = document.createElement('input');
  visCb.type = 'checkbox';
  visCb.checked = ri.visible;
  visCb.onchange = function() { setRefImageVisible(ri, visCb.checked); };
  row.appendChild(visCb);
  var nameSpan = document.createElement('span');
  nameSpan.className = 'ref-img-filename';
  nameSpan.textContent = ri.fileName;
  nameSpan.title = ri.fileName;
  row.appendChild(nameSpan);
  item.appendChild(row);

  var opSlider = document.createElement('esa-range-slider');
  opSlider.className = 'layer-opacity-slider';
  opSlider.setAttribute('label', 'Opacity');
  opSlider.setAttribute('min', '0');
  opSlider.setAttribute('max', '100');
  opSlider.setAttribute('step', '5');
  opSlider.setAttribute('size', 'sm');
  opSlider.value = Math.round(ri.opacity * 100);
  opSlider.addEventListener('change', function(e) { setRefImageOpacity(ri, e.detail.value / 100); });
  item.appendChild(opSlider);

  var rotSlider = document.createElement('esa-range-slider');
  rotSlider.className = 'layer-opacity-slider';
  rotSlider.setAttribute('label', 'Rotation');
  rotSlider.setAttribute('min', '-180');
  rotSlider.setAttribute('max', '180');
  rotSlider.setAttribute('step', '1');
  rotSlider.setAttribute('size', 'sm');
  rotSlider.value = ri.rotation || 0;
  rotSlider.addEventListener('change', function(e) { setRefImageRotation(ri, e.detail.value); });
  item.appendChild(rotSlider);

  var actions = document.createElement('div');
  actions.className = 'ref-img-actions-row';

  var positioning = refImagePositioning === ri;
  var repoBtn = document.createElement('button');
  repoBtn.type = 'button';
  repoBtn.className = 'ref-img-action-btn';
  repoBtn.textContent = positioning ? 'Positioning…' : 'Reposition';
  repoBtn.disabled = positioning;
  repoBtn.onclick = function() {
    if (!ri.visible) setRefImageVisible(ri, true);
    enterRefImagePositionMode(ri);
    var panel = document.getElementById('layer-panel');
    if (panel) panel.style.display = 'none';
  };
  actions.appendChild(repoBtn);

  var removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'ref-img-action-btn ref-img-action-btn--danger';
  removeBtn.textContent = 'Remove';
  removeBtn.onclick = function() { removeRefImage(ri); };
  actions.appendChild(removeBtn);

  item.appendChild(actions);
  return item;
}

function renderRefImageSection() {
  var wrap = document.getElementById('ref-image-section');
  if (!wrap) return;
  wrap.innerHTML = '';

  var title = document.createElement('div');
  title.className = 'layer-section-title';
  title.textContent = 'Reference images';
  title.style.marginTop = '8px';
  wrap.appendChild(title);

  refImages.forEach(function(ri) { wrap.appendChild(renderRefImageItem(ri)); });

  // The uploader stays below the list so more images can be added at any time;
  // `multiple` lets several be picked or dropped at once.
  var uploader = document.createElement('esa-file-upload');
  uploader.setAttribute('label', refImages.length ? 'Add more reference images' : 'Upload reference images');
  uploader.setAttribute('accept', 'image/png,image/jpeg,image/webp,image/gif');
  uploader.setAttribute('max-size-mb', '20');
  uploader.setAttribute('multiple', '');
  // esa-file-upload's 'change' carries EVERY file it holds (it accumulates in
  // multiple mode, and also fires when one is removed from its list), so only hand
  // over files this uploader hasn't already passed on. It's rebuilt on each render,
  // which normally clears it, but a file that fails to load leaves it in place.
  var handed = [];
  uploader.addEventListener('change', function(e) {
    var files = ((e.detail && e.detail.files) || []).filter(function(f){ return handed.indexOf(f) < 0; });
    handed = handed.concat(files);
    if (files.length) handleRefImageFiles(files);
  });
  if (refImages.length) uploader.classList.add('ref-img-uploader--more');
  wrap.appendChild(uploader);
  if (window.fitLayerPanel) window.fitLayerPanel();
}

// A vertex drag mutates the layer's geometry live \u2014 by the time editing ends there's
// no snapshot left to revert to, so "cancel" was never a real revert (see commit
// 8e7e49f). cancelLineEdit() is now a thin wrapper around commitLineEdit(): same
// teardown, same value/arrow/dependent recalculation, everywhere \u2014 one definition of
// "an edit ended," instead of two, so the value-sync fix that motivated this doesn't
// have to be re-applied at each of this function's ~10 other call sites individually.
// The one thing a true cancel should NOT do is confirmReachChange()'s reach_len
// dependents gate: that can pop a second confirm dialog and, if declined, re-enter
// edit mode \u2014 surprising when the user already asked to leave/abort. skipReachConfirm
// suppresses just that one step; the value still gets synced either way.
function cancelLineEdit() {
  commitLineEdit(true);
}

function commitLineEdit(skipReachConfirm) {
  if (!lineEditing) return;
  if (panShapeActive) {
    panShapeActive = false;
    var btn = document.getElementById('pan-shape-btn');
    if (btn) { btn.style.background = '#1a3a5c'; btn.textContent = '\u21d5 Pan shape'; }
    document.getElementById('map').removeEventListener('mousedown', _panShapeMapMousedown);
    document.getElementById('mapwrap').classList.remove('drawing');
    // togglePanShape()'s own "turn it back off" branch clears the hint it set
    // ("Drag anywhere on the map to shift the shape"), but clicking "Done editing"
    // directly while pan mode is still on skips that branch entirely and lands
    // here instead \u2014 leaving that instruction on screen after editing has fully
    // ended and the sidebar's back to normal.
    setMapHint('');
  }
  var we = getWE(lineEditing.weId); if (!we) return;
  var layer = lineEditing.layer;
  clearEditHandles();
  map.dragging.enable();
  // recalculate length from updated latlngs, clip to perimeter
  var pts = layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  // Determine geo type for clipping: fp_left/fp_right are polygon-area lines, others are lines
  var editGeo = (lineEditing.id==='fp_left'||lineEditing.id==='fp_right') ? 'line' : 'line';
  var NO_CLIP_EDIT = {perimeter:1, ch_width:1};
  var enhanceRedo = !!lineEditing.enhanceRedo; // perimeter-clipped as a polygon below instead
  if (!NO_CLIP_EDIT[lineEditing.id] && !enhanceRedo) {
    var clippedPts = clipPtsToPerimeter(we, pts, editGeo);
    if (clippedPts && clippedPts.length >= 2) {
      pts = clippedPts;
      setPolyOuterRing(layer, pts);
    }
  }
  var newLen = geoLen(pts);
  var type = lineEditing.type, id = lineEditing.id;
  lineEditing = null;
  document.getElementById('edit-done-bar').style.display = 'none'; document.getElementById('mapwrap').classList.remove('editing'); var _ddb=document.getElementById('draw-done-btn'); if(_ddb) _ddb.style.display = '';
  if (type === 'pp') {
    if (id === 'reach_len' && !skipReachConfirm && !confirmReachChange(we)) {
      startLineEdit('pp', id); return;
    }
    // fp_left / fp_right are polygons — store area not line length
    we.ppData[id].valueM = (id === 'fp_left' || id === 'fp_right') ? geoAreaM2(pts) : newLen;
    // Same staleness bug as the fpMulti sow-poly branch above: applyFpSide() drops
    // "Left/Right Floodplain" at the polygon's centroid when the split is (re)computed,
    // but that marker doesn't track the shape — an Edit Vertices pass reshapes the
    // polygon without moving its label unless we do it here.
    if (we.ppData[id].labelMarker && layer.getCenter) {
      we.ppData[id].labelMarker.setLatLng(layer.getCenter());
    }
    // For no-display metrics (valley_len), store updated pts and remove temp layer
    if (we.ppData[id]._tempLayer) {
      we.ppData[id]._pts = layer.getLatLngs();
      map.removeLayer(layer);
      we.ppData[id].layer = null;
      we.ppData[id]._tempLayer = false;
    }
    var m = PP_DEFS.filter(function(x){return x.id===id;})[0];
    renderPMRow(m); rerenderCalcs(); updatePPProgress(); updateSOWCalcs();
    updateAreaChBuffer(we);
    updateAreaFpBuffer(we);
    if (id === 'reach_len') { addReachArrow(we); setTimeout(function(){ fetchElevationProfile(getWE(activeWEId)); }, 300); }
    if (id === 'perimeter') { reClipReachToPerimeter(we); reClipPCReach(we); reClipFpPolyToPerimeter(we); reClipPCFPToPerimeter(we); }
  } else if (type === 'cr-poly') {
    var crWe = getWE(lineEditing.weId);
    if (crWe) {
      var crR = getCR(crWe, lineEditing.reachId);
      if (crR) {
        var crRing = layer.getLatLngs();
        if (crRing.length && Array.isArray(crRing[0])) crRing = crRing[0];
        crR.sowLayers['pc-area'].valueM = geoAreaM2(crRing) * 0.000247105;
        crR.sowLayers['pc-area']._auto = false;
        renderChannelReaches();
      }
    }
  } else if (type === 'sow-poly') {
    // Multi-entry fpMulti polygon (existing wetland, wetland enhancement, grading,
    // road removal, etc.) — recompute area/acres from the edited ring, same as
    // finishSOWDraw() does for a freshly drawn one. Editing an existing
    // wetland also splits the wetland work drawn over it again.
    var sowPolyOwner = sowOwner(we, id);
    var sd = sowPolyOwner.sowLayers[id];
    if (sd && enhanceRedo) {
      // Wetland work: split the edited outline again (see startFPMultiPolyEdit / buildWetlandEnhancement).
      map.removeLayer(layer);
      if (sd.layer) map.removeLayer(sd.layer);
      if (sd._labelMarker) map.removeLayer(sd._labelMarker);
      var enhEditRef = findFPMultiRef(we, id);
      var editedRing = clipPtsToPerimeter(we, pts, 'polygon') || pts;
      buildWetlandEnhancement(we, id, editedRing, sd.label, enhEditRef ? enhEditRef.idx + 1 : 1);
      setMapHint('');
    } else if (sd) {
      sd.valueM = polyNetAreaM2(sd.layer, pts);
      sd.acres = sd.valueM * 0.000247105;
      // The numbered map badge (addFPMultiLabelMarker) is a plain marker dropped at
      // the shape's centroid when drawn — it doesn't track the polygon, so an edit
      // that moves/reshapes the ring leaves it pointing at the old centroid. Left
      // alone, that reads as "wrong label" once you pan away and back: the badge
      // sits over empty space near where the shape used to be, sometimes nowhere
      // near the edited shape at all.
      if (sd._labelMarker && layer.getCenter) {
        sd._labelMarker.setLatLng(layer.getCenter());
      }
      refreshWetlandWork(we);
    }
    updateSOWCalcs(); renderLegend();
    wizardRefreshIfActive();
  } else if (type === 'pp-poly') {
    // recalculate area from polygon ring
    var ring2 = layer.getLatLngs();
    if (ring2.length && Array.isArray(ring2[0])) ring2 = ring2[0];
    var ppPolyOwner = ppOwner(we,id);
    ppPolyOwner.ppData[id].valueM = geoAreaM2(ring2);
    ppPolyOwner.ppData[id].userDrawn = true;

    // If editing fp_poly boundary, rebuild the donut from the new ring
    if (id === 'fp_poly' && we.ppData[id]._editingBoundary) {
      we.ppData[id]._editingBoundary = false;
      if (we.ppData[id].layer) { map.removeLayer(we.ppData[id].layer); we.ppData[id].layer = null; }
      commitFpPoly(we, ring2.slice());
      if (wizardMode) wizardRefreshIfActive();
      return;
    }

    // If editing pc_fp boundary, rebuild the donut from the new ring
    if (id === 'pc_fp' && ppPolyOwner.ppData[id]._editingBoundary) {
      ppPolyOwner.ppData[id]._editingBoundary = false;
      if (ppPolyOwner.ppData[id].layer) { map.removeLayer(ppPolyOwner.ppData[id].layer); ppPolyOwner.ppData[id].layer = null; }
      commitPCFP(we, ring2.slice());
      if (wizardMode) wizardRefreshIfActive();
      return;
    }

    // If editing area_fp boundary, save back and rebuild donut
    if (id === 'area_fp' && we.ppData[id]._editingBoundary) {
      we.ppData[id]._fpBoundaryPts = ring2.slice();
      we.ppData[id]._fpBoundaryDrawn = true;
      we.ppData[id]._editingBoundary = false;
      we.ppData[id].userDrawn = false;
      if (we.ppData[id].layer) { map.removeLayer(we.ppData[id].layer); we.ppData[id].layer = null; }
      updateAreaFpBuffer(we);
    }

    var m2 = PP_DEFS.filter(function(x){return x.id===id;})[0];
    renderPMRow(m2); rerenderCalcs(); updatePPProgress(); updateSOWCalcs();
    // if area_ch was edited, clear the fp buffer so user regenerates it from new channel shape
    if (id === 'area_ch') {
      var fpD = we.ppData['area_fp'];
      if (fpD) {
        if (fpD.bufferLayer) { map.removeLayer(fpD.bufferLayer); fpD.bufferLayer = null; }
        if (fpD.layer && !fpD.userDrawn) { map.removeLayer(fpD.layer); fpD.layer = null; fpD.valueM = 0; }
        clearFpSplit(we);
        fpD.outerLeft = null; fpD.outerRight = null;
        fpD.innerLeft = null; fpD.innerRight = null;
      }
      updateAreaFpBuffer(we);
      var m3 = PP_DEFS.filter(function(x){return x.id==='area_fp';})[0];
      renderPMRow(m3);
    }
    // if perimeter was edited, re-clip channel and fp buffers
    if (id === 'perimeter') { updateAreaChBuffer(we); updateAreaFpBuffer(we); }
    wizardRefreshIfActive();
  } else {
    var lineEditOwner = sowOwner(we,id);
    lineEditOwner.sowLayers[id].valueM = newLen;
    var el = document.getElementById('dr-'+id);
    var sl = lineEditOwner.sowLayers[id];
    if (el && sl) {
      var val = Math.round(sl.valueM * 3.28084).toLocaleString() + ' ft';
      el.innerHTML = '<span class="drawn-result">&#10003; ' + val + '</span> ' +
        '<span class="drawn-redo" onclick="startLineEdit(\'sow\',\''+id+'\')">edit</span> ' +
        '<span class="drawn-redo" onclick="startSOWDraw(\''+id+'\',\''+(sl.geo||'line')+'\',\''+sl.label+'\')">redo</span>';
    }
    if (id === 'pc-reach') {
      // Everything measured from the line follows it, the same as after drawing it.
      addPCReachArrow(we);
      updatePCBuffer(we);
      setTimeout(function(){ fetchSOWElevationProfile(we); }, 300);
    }
    updateSOWCalcs(); renderLegend();
  }
}

// ── Channel Habitat Units (CHU) ───────────────────────────────────────────

function getCHUChannelPts(we) {
  // CHUs must be built from the active primary channel's own area, never the
  // pre-project area_ch — that's shared/reach-level data and is wrong once
  // there's more than one primary channel (or the channel step isn't done yet).
  var sl = getActivePC(we).sowLayers['pc-area'];
  if (!sl || !sl.layer) return null;
  var lls = sl.layer.getLatLngs();
  return (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
}

// Initialise the channel as a single riffle unit (called when entering the Identify Pools step).
function initCHUUnits(we) {
  if (!we || getActivePC(we).chuUnits.length > 0) return;
  var chPts = getCHUChannelPts(we); if (!chPts) return;
  getActivePC(we).chuUnits = [{id:'chu-0', type:'riffle', pts:chPts.map(function(p){return L.latLng(p.lat,p.lng);}), layer:null, areaM2:0, lengthM:0}];
  renderCHUUnits(we);
}

// Remove a pool (convert it back to riffle). The split lines remain.
function removeCHUPool(unitId) {
  var we = getActiveWE(); if (!we) return;
  var u = getActivePC(we).chuUnits.filter(function(u){ return u.id===unitId; })[0]; if (!u) return;
  u.type = 'riffle';
  renderCHUUnits(we);
  wizardRefreshIfActive();
}

// Toggle a unit between riffle and pool.
function toggleCHUPool(unitId) {
  var we = getActiveWE(); if (!we) return;
  var u = getActivePC(we).chuUnits.filter(function(u){ return u.id===unitId; })[0]; if (!u) return;
  u.type = (u.type === 'pool') ? 'riffle' : 'pool';
  renderCHUUnits(we);
  wizardRefreshIfActive();
}

// ── Pre-Project Pools ──────────────────────────────────────────────────────
// Same split-line mechanism as the primary-channel CHU tool above, forked to
// operate on we.ppChuUnits (reach-level, one set per work element) instead of
// getActivePC(we).chuUnits — see the "pre-project pools" feature notes below
// for why this is a fork rather than a shared function: chuPerpendicularLine()
// prefers the primary channel and falls back to pre-project data, which isn't
// meaningful the other way around (there's only one pre-project reach, ever).
// No undo/reset here — the primary-channel version only wires undoCHUSplit()/
// resetCHU() to the retired expert-mode panel; the wizard body never exposes
// them, so there's nothing to reach parity with.

function getPPChannelPts(we) {
  // Pre-project pools are built from the existing reach's own channel area —
  // either the user-drawn override (.layer) or the auto-computed buffer from
  // reach length + channel width (.bufferLayer, see updateAreaChBuffer()).
  var d = we.ppData['area_ch'];
  var layer = d && (d.layer || d.bufferLayer);
  if (!layer) return null;
  var lls = layer.getLatLngs();
  return (lls.length && Array.isArray(lls[0])) ? lls[0] : lls;
}

// Initialise the channel as a single riffle unit (called when entering the Identify Pre-Project Pools step).
function initPPChuUnits(we) {
  if (!we || we.ppChuUnits.length > 0) return;
  var chPts = getPPChannelPts(we); if (!chPts) return;
  we.ppChuUnits = [{id:'ppchu-0', type:'riffle', pts:chPts.map(function(p){return L.latLng(p.lat,p.lng);}), layer:null, areaM2:0, lengthM:0}];
  renderPPChuUnits(we);
}

// Remove a pool (convert it back to riffle). The split lines remain.
function removePPChuPool(unitId) {
  var we = getActiveWE(); if (!we) return;
  var u = we.ppChuUnits.filter(function(u){ return u.id===unitId; })[0]; if (!u) return;
  u.type = 'riffle';
  renderPPChuUnits(we);
  wizardRefreshIfActive();
}

function startPPChuPoolDraw() {
  var we = getActiveWE(); if (!we) return;
  if (!getPPChannelPts(we)) {
    setMapHint('No pre-project channel area — complete the Stream Reach &amp; Channel Width steps first.');
    setTimeout(function(){setMapHint('');}, 3000); return;
  }
  initPPChuUnits(we);
  ppChuPoolMode = true; ppChuPoolPhase = 1; ppChuPendingPoolUpId = null; ppChuPendingPoolDownId = null;
  startPPChuSplit();
  setMapHint('Draw the <b>first boundary</b> of the pool — click across the channel');
}

function startPPChuSplit() {
  var we = getActiveWE(); if (!we) return;
  if (!getPPChannelPts(we)) {
    setMapHint('No pre-project channel area — complete the Stream Reach &amp; Channel Width steps first.');
    setTimeout(function(){setMapHint('');}, 3000);
    return;
  }
  if (lineEditing) cancelLineEdit();
  ppDrawing = null; sowDrawing = null; pendingStructPoint = null;
  ppChuDrawing = true; ppChuDrawPts = [];
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint('Click anywhere across the channel to place a split line.');
}

function cancelPPChuSplit() {
  ppChuDrawing = false; ppChuDrawPts = [];
  clearPreview();
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
}

// Build a perpendicular split line across the pre-project channel polygon at
// latlng, based on the nearest pre-project reach segment direction. Unlike
// chuPerpendicularLine() there's no "prefer the primary channel" branch — pools
// identified here are always pre-project, so they always cut against the
// pre-project reach/width/area.
// Where a pool/riffle cut meets the reach, and the direction across it. The cut is
// perpendicular to the reach, but near a bend the "nearest segment" flips between
// the two sides of the corner, and a cut square to one side runs lengthways down
// the other (a pool sliced diagonally along the channel). So within blendM of a
// vertex the direction turns smoothly towards the next segment, reaching the
// corner's bisector (inner corner to outer corner) at the vertex itself.
// Distances are in metres, so longitude isn't overweighted when picking the segment.
function reachCutFrame(reachPts, latlng, blendM) {
  if (!reachPts || reachPts.length < 2) return null;
  var R = 111320, cosLat = Math.cos(latlng.lat * Math.PI / 180);
  function xy(p) { return {x: p.lng * cosLat * R, y: p.lat * R}; }
  var P = xy(latlng), pts = reachPts.map(xy);
  var best = null;
  for (var i = 0; i < pts.length - 1; i++) {
    var a = pts[i], b = pts[i+1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx*dx + dy*dy;
    if (l2 < 1e-9) continue;
    var t = Math.max(0, Math.min(1, ((P.x - a.x) * dx + (P.y - a.y) * dy) / l2));
    var qx = a.x + t * dx, qy = a.y + t * dy, d = Math.hypot(P.x - qx, P.y - qy);
    if (!best || d < best.d) best = {d: d, i: i, t: t, x: qx, y: qy, len: Math.sqrt(l2)};
  }
  if (!best) return null;
  function dir(k) {
    var a = pts[k], b = pts[k+1], l = Math.hypot(b.x - a.x, b.y - a.y);
    return l < 1e-9 ? null : {x: (b.x - a.x) / l, y: (b.y - a.y) / l};
  }
  var u = dir(best.i), ds = best.t * best.len, de = (1 - best.t) * best.len, nb = null, w = 0;
  if (blendM > 0 && ds < blendM && best.i > 0) { nb = dir(best.i - 1); w = 0.5 * (1 - ds / blendM); }
  else if (blendM > 0 && de < blendM && best.i < pts.length - 2) { nb = dir(best.i + 1); w = 0.5 * (1 - de / blendM); }
  if (nb) {
    var bx = (1 - w) * u.x + w * nb.x, by = (1 - w) * u.y + w * nb.y, bl = Math.hypot(bx, by);
    if (bl > 1e-6) u = {x: bx / bl, y: by / bl}; // a full U-turn has no bisector: keep the segment's own
  }
  return {
    snapped: L.latLng(best.y / R, best.x / (cosLat * R)),
    // unit perpendicular, as degrees per metre-ish step (same convention as before)
    perpLat: u.x, perpLng: -u.y / cosLat
  };
}

function ppChuPerpendicularLine(latlng, we) {
  var reachLayer = we.ppData['reach_len'] && we.ppData['reach_len'].layer;
  if (!reachLayer) return null;
  var reachPts = reachLayer.getLatLngs();
  if (reachPts.length && Array.isArray(reachPts[0])) reachPts = reachPts[0];
  if (reachPts.length < 2) return null;

  var frame = reachCutFrame(reachPts, latlng, ppMultiAvgM(we, 'ch_width') || 15);
  if (!frame) return null;
  var snapped = frame.snapped, perpLat = frame.perpLat, perpLng = frame.perpLng;

  var chAvgWidthM = ppMultiAvgM(we, 'ch_width');
  var chD2 = we.ppData['area_ch'];
  var chHalfWidthDeg = 0.001; // fallback ~100m
  if (chAvgWidthM) {
    chHalfWidthDeg = (chAvgWidthM / 2 * 4) / 111320; // 4x channel half-width in degrees
  } else if (chD2 && (chD2.bufferLayer || chD2.layer)) {
    var chLls2 = (chD2.bufferLayer || chD2.layer).getLatLngs();
    var chPts2 = (chLls2.length && Array.isArray(chLls2[0])) ? chLls2[0] : chLls2;
    var chLats = chPts2.map(function(p){return p.lat;});
    var chLngs = chPts2.map(function(p){return p.lng;});
    chHalfWidthDeg = Math.min(
      Math.max.apply(null,chLats)-Math.min.apply(null,chLats),
      Math.max.apply(null,chLngs)-Math.min.apply(null,chLngs)
    ) * 1.5;
  }
  var ext = chHalfWidthDeg;

  return [
    L.latLng(snapped.lat + perpLat * ext, snapped.lng + perpLng * ext),
    L.latLng(snapped.lat - perpLat * ext, snapped.lng - perpLng * ext)
  ];
}

function ppChuMapMove(latlng) {
  var we = getActiveWE(); if (!we || !ppChuDrawing) return;
  clearPreview();
  var line = ppChuPerpendicularLine(latlng, we);
  if (line) {
    drawPreview = L.polyline(line, {color:'#ff3333', weight:2.5, dashArray:'6,4', interactive:false}).addTo(map);
  }
}

function ppChuMapClick(latlng) {
  var we = getActiveWE(); if (!we || !ppChuDrawing) return;
  var line = ppChuPerpendicularLine(latlng, we);
  if (!line) return;
  commitPPChuSplit(we, line.slice());
}

function ppChuMapDbl(latlng) {
  // No-op for single-click mode — dblclick handled by click
}

// Pool mode: the first cut's points — the vertices its two pieces share.
function sharedCutPts(a, b) {
  var key = function(p){ return p.lat.toFixed(10) + ',' + p.lng.toFixed(10); };
  var inB = {}; b.forEach(function(p){ inB[key(p)] = 1; });
  return a.filter(function(p){ return inB[key(p)]; });
}
// The pool is the piece between the two cuts: of the two pieces the second cut
// made, the one still touching the first cut. (It used to be picked by which piece
// sat higher or further west, which flipped on a bending reach — on a V-shaped
// reach the rest of the channel became the pool.) Null if neither touches it.
function poolPieceAfterSecondCut(newUnits, cut1) {
  if (!cut1 || !cut1.length) return null;
  var counts = newUnits.map(function(u){ return sharedCutPts(u.pts, cut1).length; });
  if (counts[0] === counts[1]) return null;
  return counts[0] > counts[1] ? newUnits[0] : newUnits[1];
}

function commitPPChuSplit(we, line) {
  cancelPPChuSplit();
  if (!line || line.length < 2) return;
  if (we.ppChuUnits.length === 0) {
    var chPts = getPPChannelPts(we);
    if (!chPts) return;
    we.ppChuUnits = [{id:'ppchu-0', type:'riffle', pts:chPts.map(function(p){return L.latLng(p.lat,p.lng);}), layer:null, areaM2:0, lengthM:0}];
  }

  // Extend the split line beyond the polygon in both directions — same idiom
  // as commitCHUSplit()'s extendLine(), sized off the bbox of all ppChuUnits.
  function extendLine(pts) {
    if (pts.length < 2) return pts;
    var first = pts[0], second = pts[1];
    var last = pts[pts.length-1], prev = pts[pts.length-2];
    var allLats = [], allLngs = [];
    we.ppChuUnits.forEach(function(u){ u.pts.forEach(function(p){ allLats.push(p.lat); allLngs.push(p.lng); }); });
    var ext = Math.max(
      Math.max.apply(null,allLats) - Math.min.apply(null,allLats),
      Math.max.apply(null,allLngs) - Math.min.apply(null,allLngs)
    ) * 2 + 0.001;
    function extPt(from, toward, dist) {
      var dLat = from.lat - toward.lat, dLng = from.lng - toward.lng;
      var len = Math.sqrt(dLat*dLat + dLng*dLng);
      if (len < 1e-10) return from;
      return L.latLng(from.lat + (dLat/len)*dist, from.lng + (dLng/len)*dist);
    }
    var startExt = extPt(first, second, ext);
    var endExt   = extPt(last, prev, ext);
    return [startExt].concat(pts).concat([endExt]);
  }

  var extLine = extendLine(line);
  // The cut's middle is where it meets the reach: the unit to split is the one there.
  var center = L.latLng((line[0].lat + line[line.length-1].lat) / 2, (line[0].lng + line[line.length-1].lng) / 2);
  var pick = pickUnitSplit(we.ppChuUnits, extLine, center);
  var splitIdx = pick ? pick.idx : -1, splitResult = pick ? pick.res : null;
  if (splitIdx === -1) {
    setMapHint('Split line did not cross any channel unit — try extending it further.');
    setTimeout(function(){setMapHint('');}, 3000);
    return;
  }
  if (we.ppChuUnits[splitIdx].layer) map.removeLayer(we.ppChuUnits[splitIdx].layer);
  if (we.ppChuUnits[splitIdx].labelMarker) map.removeLayer(we.ppChuUnits[splitIdx].labelMarker);
  var ts = Date.now();
  var newUnits = [
    {id:'ppchu-'+ts+'a', type: we.ppChuUnits[splitIdx].type, pts: splitResult[0], layer:null, labelMarker:null, areaM2:0, lengthM:0},
    {id:'ppchu-'+ts+'b', type: we.ppChuUnits[splitIdx].type, pts: splitResult[1], layer:null, labelMarker:null, areaM2:0, lengthM:0}
  ];
  // Sort so the topmost (highest lat) or leftmost (lowest lng) piece comes first
  function polyCenter(pts) {
    var lats = pts.map(function(p){return p.lat;}), lngs = pts.map(function(p){return p.lng;});
    return {
      lat: (Math.min.apply(null,lats)+Math.max.apply(null,lats))/2,
      lng: (Math.min.apply(null,lngs)+Math.max.apply(null,lngs))/2
    };
  }
  var c0 = polyCenter(newUnits[0].pts), c1 = polyCenter(newUnits[1].pts);
  var latDiff = Math.abs(c0.lat - c1.lat), lngDiff = Math.abs(c0.lng - c1.lng);
  if (latDiff >= lngDiff) {
    if (c0.lat < c1.lat) newUnits.reverse();
  } else {
    if (c0.lng > c1.lng) newUnits.reverse();
  }
  var splitUnitId = we.ppChuUnits[splitIdx] ? we.ppChuUnits[splitIdx].id : null;
  we.ppChuUnits.splice(splitIdx, 1, newUnits[0], newUnits[1]);

  if (ppChuPoolMode) {
    if (ppChuPoolPhase === 1) {
      ppChuPendingPoolUpId   = newUnits[0].id;
      ppChuPendingPoolDownId = newUnits[1].id;
      ppChuPoolCut1 = sharedCutPts(newUnits[0].pts, newUnits[1].pts);
      ppChuPoolPhase = 2;
      ppChuDrawing = true; ppChuDrawPts = [];
      document.getElementById('mapwrap').classList.add('drawing');
      setMapHint('Now draw the <b>second boundary</b> of the pool — click across the channel');
      renderPPChuUnits(we); wizardRefreshIfActive();
      return;
    } else if (ppChuPoolPhase === 2) {
      var ppPool = (splitUnitId === ppChuPendingPoolDownId || splitUnitId === ppChuPendingPoolUpId)
        ? poolPieceAfterSecondCut(newUnits, ppChuPoolCut1) : null;
      if (ppPool) ppPool.type = 'pool';
      else if (splitUnitId === ppChuPendingPoolDownId) newUnits[0].type = 'pool';
      else if (splitUnitId === ppChuPendingPoolUpId) newUnits[1].type = 'pool';
      ppChuPoolMode = false; ppChuPoolPhase = 0; ppChuPendingPoolUpId = null; ppChuPendingPoolDownId = null; ppChuPoolCut1 = null;
    }
  }
  renderPPChuUnits(we);
  wizardRefreshIfActive();
}

function wizardSetPPChuBoulders(unitId, val) {
  var we = getActiveWE(); if (!we) return;
  var u = we.ppChuUnits && we.ppChuUnits.filter(function(x){ return x.id===unitId; })[0];
  if (u) { u.boulderCount = parseInt(val)||0; }
}

function wizardSetPPChuDepth(unitId, val) {
  var we = getActiveWE(); if (!we) return;
  var u = we.ppChuUnits && we.ppChuUnits.filter(function(x){ return x.id===unitId; })[0];
  if (u) { u.avgDepth = parseFloat(val)||0; }
}

function renderPPChuUnits(we) {
  var poolNum = 0, riffleNum = 0;
  we.ppChuUnits.forEach(function(u) {
    var col = CHU_COLOR[u.type || 'unassigned'];
    if (u.layer) map.removeLayer(u.layer);
    if (u.labelMarker) { map.removeLayer(u.labelMarker); u.labelMarker = null; }
    u.areaM2 = geoAreaM2(u.pts);
    u.lengthM = chuBBoxLength(u.pts);
    var typeLabel;
    if (u.type === 'pool') { poolNum++; typeLabel = 'Pool ' + poolNum; }
    else { riffleNum++; typeLabel = 'Riffle ' + riffleNum; }
    u._displayLabel = typeLabel;
    u.layer = L.polygon(u.pts, {color:col, fillColor:col, fillOpacity:0.18, weight:2, dashArray:PRE_PROJECT_DASH, interactive:true})
      .bindTooltip(typeLabel + ' (pre-project) — ' + (u.areaM2*0.000247105).toFixed(3)+' ac');
    if (ppLayersVisible) u.layer.addTo(map);
    var icon = L.divIcon({
      className: '',
      iconSize: null,
      iconAnchor: null,
      html: '<div style="background:'+col+';color:#fff;font-size:11px;font-weight:700;padding:3px 9px;border-radius:12px;border:1.5px solid rgba(255,255,255,0.6);white-space:nowrap;box-shadow:0 1px 5px rgba(0,0,0,.5);pointer-events:none;transform:translate(-50%,-50%)">'+typeLabel+'</div>'
    });
    // During pool identification, only show labels for pool units — riffle labels add noise
    var identifyingPools = wizardMode && (function(){
      var vis = getVisibleSteps(); var s = vis[wizardStep]; return s && s.id === 'pp_pools';
    })();
    if (!identifyingPools || u.type === 'pool') {
      u.labelMarker = L.marker(chuCentroid(u.pts), {icon:icon, interactive:false, zIndexOffset:100});
      if (labelsVisible && ppLayersVisible) u.labelMarker.addTo(map);
    }
  });
  enforceCHULabels(we);
}

// ── Secondary Channels ────────────────────────────────────────────────────
var GRAVEL_COLOR = '#525252'; // overwritten by rebuildMapPalettes() (MAP_COLOR_ROLES.gravel)

// ── Designed reaches (the Draw reaches step) ──────────────────────────────
// Every reach is an entry in we.primaryChannels with kind 'primary' or
// 'secondary'. Drawing goes through the normal 'pc-reach' SOW draw on whichever
// reach is active, so each reach keeps its own line, width, pools and the rest.

// Adds an empty reach of `kind` and makes it active. Doesn't start drawing.
function addReachSlot(kind) {
  var we = getActiveWE(); if (!we) return null;
  var pc = newPrimaryChannel((we.primaryChannels || []).length + 1, kind);
  we.primaryChannels.push(pc);
  renumberChannels(we);
  we.activePCId = pc.id;
  return pc;
}
function addReach(kind) {
  var pc = addReachSlot(kind); if (!pc) return;
  startReachDraw(pc.id);
}
function startReachDraw(pcId) {
  var we = getActiveWE(); if (!we) return;
  we.activePCId = pcId;
  var pc = getActivePC(we); if (!pc) return;
  startSOWDraw('pc-reach', 'line', pc.name);
  if (wizardMode) renderWizardStep();
}
function selectReach(pcId, noZoom) {
  var we = getActiveWE(); if (!we) return;
  we.activePCId = pcId;
  var pc = getActivePC(we);
  if (!noZoom && channelDrawn(pc)) map.fitBounds(pc.sowLayers['pc-reach'].layer.getBounds(), {padding:[60,60], maxZoom:map.getZoom()});
  if (wizardMode) renderWizardStep();
}
function setReachKind(pcId, kind) {
  var we = getActiveWE(); if (!we) return;
  var pc = (we.primaryChannels || []).filter(function(c){ return c.id === pcId; })[0];
  if (!pc || channelKind(pc) === kind) return;
  pc.kind = kind === 'secondary' ? 'secondary' : 'primary';
  renumberChannels(we);
  repaintAllMapColors(); // colors are per kind, and renumbering can shift every reach's slot
}
// Same choices as the pre-project Substrate step.
var SUBSTRATE_OPTIONS = ['Silt', 'Sand', 'Gravel', 'Cobble', 'Boulders', 'Bedrock'];
function setReachSubstrate(pcId, val) {
  var we = getActiveWE(); if (!we) return;
  var pc = (we.primaryChannels || []).filter(function(c){ return c.id === pcId; })[0];
  if (!pc) return;
  pc.substrate = val || null;
  if (wizardMode) wizardRefreshIfActive();
}
function setReachFlowType(pcId, val) {
  var we = getActiveWE(); if (!we) return;
  var pc = (we.primaryChannels || []).filter(function(c){ return c.id === pcId; })[0];
  if (!pc) return;
  pc.flowType = val || null;
  if (wizardMode) wizardRefreshIfActive();
}
// Every map layer a reach owns: its line, area, width lines, pools, gravel,
// structures and designed floodplain.
function reachLayers(pc) {
  var out = [];
  function add(l){ if (l) out.push(l); }
  Object.keys(pc.sowLayers || {}).forEach(function(k){
    var sl = pc.sowLayers[k]; if (!sl) return;
    add(sl.layer); add(sl._labelMarker); (sl._arrowMarkers || []).forEach(add);
  });
  Object.keys(pc.ppData || {}).forEach(function(k){
    var d = pc.ppData[k]; if (!d) return;
    add(d.layer); add(d.labelMarker);
    (d.lines || []).forEach(function(l){ if (l) add(l.layer); });
  });
  (pc.chuUnits || []).forEach(function(u){ add(u.layer); add(u.labelMarker); });
  (pc.gravelPlacements || []).forEach(function(p){ add(p.marker); });
  Object.keys(pc.structures || {}).forEach(function(t){ (pc.structures[t] || []).forEach(function(s){ add(s.marker); }); });
  (pc.structs || []).forEach(function(s){ add(s.marker); });
  return out;
}
function removeReach(pcId) {
  var we = getActiveWE(); if (!we) return;
  var pc = (we.primaryChannels || []).filter(function(c){ return c.id === pcId; })[0];
  if (!pc) return;
  if (channelDrawn(pc) && !confirm('Remove ' + pc.name + '? Its width, pools, gravel, structures and designed floodplain are removed too.')) return;
  if (sowDrawing && we.activePCId === pcId) cancelSOWDraw();
  reachLayers(pc).forEach(function(l){ if (map.hasLayer(l)) map.removeLayer(l); });
  we.primaryChannels = we.primaryChannels.filter(function(c){ return c.id !== pcId; });
  // Always keep one reach slot, so the step has something to draw into.
  if (!we.primaryChannels.length) we.primaryChannels.push(newPrimaryChannel(1, 'primary'));
  renumberChannels(we);
  we.activePCId = we.primaryChannels[0].id;
  refreshDesignedFloodplains(we);
  repaintAllMapColors();
  renderLegend();
  if (wizardMode) renderWizardStep();
}
// Valley length (m) between a reach's ends, for sinuosity.
function reachValleyM(pc) {
  if (!channelDrawn(pc)) return 0;
  var pts = pc.sowLayers['pc-reach'].layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  return (pts && pts.length >= 2) ? pts[0].distanceTo(pts[pts.length - 1]) : 0;
}

function setPCBankHeight(val) {
  var we = getActiveWE(); if (!we) return;
  if (!we.inputVals) we.inputVals = {};
  var n = parseFloat(val);
  getActivePC(we).inputVals['pc-bank-height'] = (n > 0) ? n : null;
  updateSOWCalcs();
  if (wizardMode) wizardRefreshIfActive();
}

function setPCExcavationVol(val) {
  var we = getActiveWE(); if (!we) return;
  if (!we.inputVals) we.inputVals = {};
  var n = parseFloat(val);
  getActivePC(we).inputVals['pc-excavation-vol'] = (n > 0) ? n : null;
  if (wizardMode) wizardRefreshIfActive();
}
// ── Gravel placement (pc_gravel wizard step) ──────────────────────────────
// Channel width used to estimate gravel placement volume: measured cross-sections
// win over the manually entered width, matching the primary-channel-area buffer logic.
function pcChannelWidthFt(we) {
  var w = avgWidths(we, ['pcw1','pcw2','pcw3']);
  if (w) return w;
  if (getActivePC(we).inputVals['pc-width']) return getActivePC(we).inputVals['pc-width'];
  return null;
}

// Excavation volume for the active primary channel — a client-entered value
// (see setPCExcavationVol()), not derived from reach x width x bank height.
// Was a rectangular-prism estimate off those three inputs; the client wants
// to enter their own number instead (they typically have a more accurate
// figure from grading plans/cut-fill analysis than a simple prism estimate
// would give). Kept as its own function since every caller — the wizard
// step's completion check, the pc_metrics render, and openSOW()'s export
// loop — already reads through it rather than inputVals directly.
function pcExcavationCY(we) {
  var v = we && getActivePC(we).inputVals['pc-excavation-vol'];
  return (v > 0) ? v : null;
}

function wizardAddGravelPlacement() {
  var we = getActiveWE(); if (!we) return;
  if (!getActivePC(we).gravelPlacements) getActivePC(we).gravelPlacements = [];
  var p = {id: 'gp-'+Date.now(), latlng: null, marker: null, length: '', depth: ''};
  getActivePC(we).gravelPlacements.push(p);
  renderWizardStep();
  startGravelPoint(p.id);
}

function wizardDelGravelPlacement(placementId) {
  var we = getActiveWE(); if (!we) return;
  var p = getActivePC(we).gravelPlacements.filter(function(x){return x.id===placementId;})[0];
  if (p && p.marker) map.removeLayer(p.marker);
  getActivePC(we).gravelPlacements = getActivePC(we).gravelPlacements.filter(function(x){return x.id!==placementId;});
  if (pendingGravelPoint && pendingGravelPoint.placementId === placementId) {
    pendingGravelPoint = null;
    document.getElementById('mapwrap').classList.remove('drawing');
    setMapHint('');
  }
  renumberGravelPlacements(we);
  renderWizardStep();
}

// Deleting a placement shifts the rest down one — keep map badges matching the list.
function renumberGravelPlacements(we) {
  var col = GRAVEL_COLOR;
  getActivePC(we).gravelPlacements.forEach(function(p, i) {
    if (p.marker) p.marker.setIcon(fpMultiLabelIcon(i+1, col));
  });
}

// Gravel pins are primary-channel work — keep them on the map while stepping through
// any 'pc' step (across every channel), hide them once the wizard moves on to
// Secondary Channels / Floodplain / Riparian steps where they're just clutter.
function setGravelMarkersVisible(we, show) {
  if (!we) return;
  (we.primaryChannels||[]).forEach(function(pc){
    (pc.gravelPlacements||[]).forEach(function(p){
      if (!p.marker) return;
      if (show) { if (!map.hasLayer(p.marker)) map.addLayer(p.marker); }
      else if (map.hasLayer(p.marker)) map.removeLayer(p.marker);
    });
  });
}

function wizardSetGravelField(placementId, field, val) {
  var we = getActiveWE(); if (!we) return;
  var p = getActivePC(we).gravelPlacements.filter(function(x){return x.id===placementId;})[0];
  if (!p) return;
  p[field] = val;
  if (wizardMode) wizardRefreshIfActive();
}

function startGravelPoint(placementId) {
  pendingGravelPoint = {placementId: placementId, weId: activeWEId};
  sowDrawing = null; ppDrawing = null; pendingStructPoint = null; drawPts = []; clearPreview();
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint('Click map to place gravel placement location');
  if (wizardMode) wizardRefreshIfActive();
}

function placeGravelPoint(latlng) {
  if (!pendingGravelPoint) return;
  var we = getWE(pendingGravelPoint.weId); if (!we) return;
  if (!isPtInsidePerimeter(we, latlng)) {
    setMapHint('That\'s outside your project boundary — click map to place gravel placement location');
    return;
  }
  var p = getActivePC(we).gravelPlacements.filter(function(x){return x.id===pendingGravelPoint.placementId;})[0];
  pendingGravelPoint = null;
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
  if (!p) return;
  if (p.marker) map.removeLayer(p.marker);
  var num = getActivePC(we).gravelPlacements.indexOf(p) + 1;
  var gravelTip = we.primaryChannels.length > 1 ? 'Gravel placement ' + num + ' (' + getActivePC(we).name + ')' : 'Gravel placement ' + num;
  p.marker = L.marker(latlng, {icon: fpMultiLabelIcon(num, GRAVEL_COLOR), interactive:false})
    .bindTooltip(gravelTip).addTo(map);
  p.latlng = latlng;
  if (wizardMode) wizardRefreshIfActive();
}

function startCHUPoolDraw() {
  var we = getActiveWE(); if (!we) return;
  if (!getCHUChannelPts(we)) {
    setMapHint('No primary channel area — complete steps 8 &amp; 9 first.');
    setTimeout(function(){setMapHint('');}, 3000); return;
  }
  initCHUUnits(we);
  chuPoolMode = true; chuPoolPhase = 1; chuPendingPoolUpId = null; chuPendingPoolDownId = null;
  startCHUSplit();
  setMapHint('Draw the <b>first boundary</b> of the pool — click across the channel');
}

function startCHUSplit() {
  var we = getActiveWE(); if (!we) return;
  if (!getCHUChannelPts(we)) {
    setMapHint('No primary channel area — complete steps 8 & 9 (draw channel and enter width) first.');
    setTimeout(function(){setMapHint('');}, 3000);
    return;
  }
  if (lineEditing) cancelLineEdit();
  ppDrawing = null; sowDrawing = null; pendingStructPoint = null;
  chuDrawing = true; chuDrawPts = [];
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint('Click anywhere across the channel to place a split line.');
  var btn = document.getElementById('chu-draw-btn');
  if (btn) btn.classList.add('active');
}

function cancelCHUSplit() {
  chuDrawing = false; chuDrawPts = [];
  clearPreview();
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
  var btn = document.getElementById('chu-draw-btn');
  if (btn) btn.classList.remove('active');
}

// Build a perpendicular split line across the channel polygon at latlng,
// based on the nearest reach segment direction
function chuPerpendicularLine(latlng, we) {
  // Use primary channel for cut direction; fall back to pre-project reach
  var pcSL = getActivePC(we).sowLayers['pc-reach'];
  var reachLayer = (pcSL && pcSL.layer) ? pcSL.layer : (we.ppData['reach_len'] && we.ppData['reach_len'].layer);
  if (!reachLayer) return null;
  var reachPts = reachLayer.getLatLngs();
  if (reachPts.length && Array.isArray(reachPts[0])) reachPts = reachPts[0];
  if (reachPts.length < 2) return null;

  var blendW = (getActivePC(we).inputVals['pc-width'] > 0) ? getActivePC(we).inputVals['pc-width'] / 3.28084 : ppMultiAvgM(we, 'ch_width');
  var frame = reachCutFrame(reachPts, latlng, blendW || 15);
  if (!frame) return null;
  var snapped = frame.snapped, perpLat = frame.perpLat, perpLng = frame.perpLng;

  // Extension: use primary channel width if available, else pre-project ch_width
  var chAvgWidthM = (getActivePC(we).inputVals['pc-width'] > 0)
    ? getActivePC(we).inputVals['pc-width'] / 3.28084
    : ppMultiAvgM(we, 'ch_width');
  var chD2 = (getActivePC(we).sowLayers['pc-area']) || we.ppData['area_ch'];
  var chHalfWidthDeg = 0.001; // fallback ~100m
  if (chAvgWidthM) {
    var toRad2 = function(x){return x*Math.PI/180;};
    chHalfWidthDeg = (chAvgWidthM / 2 * 4) / 111320; // 4x channel half-width in degrees
  } else if (chD2 && (chD2.bufferLayer || chD2.layer)) {
    var chLls2 = (chD2.bufferLayer || chD2.layer).getLatLngs();
    var chPts2 = (chLls2.length && Array.isArray(chLls2[0])) ? chLls2[0] : chLls2;
    var chLats = chPts2.map(function(p){return p.lat;});
    var chLngs = chPts2.map(function(p){return p.lng;});
    chHalfWidthDeg = Math.min(
      Math.max.apply(null,chLats)-Math.min.apply(null,chLats),
      Math.max.apply(null,chLngs)-Math.min.apply(null,chLngs)
    ) * 1.5;
  }
  var ext = chHalfWidthDeg;

  return [
    L.latLng(snapped.lat + perpLat * ext, snapped.lng + perpLng * ext),
    L.latLng(snapped.lat - perpLat * ext, snapped.lng - perpLng * ext)
  ];
}

function chuMapMove(latlng) {
  var we = getActiveWE(); if (!we || !chuDrawing) return;
  clearPreview();
  var line = chuPerpendicularLine(latlng, we);
  if (line) {
    drawPreview = L.polyline(line, {color:'#ff3333', weight:2.5, dashArray:'6,4', interactive:false}).addTo(map);
  }
}

function chuMapClick(latlng) {
  var we = getActiveWE(); if (!we || !chuDrawing) return;
  var line = chuPerpendicularLine(latlng, we);
  if (!line) return;
  var finalPts = line.slice();
  commitCHUSplit(we, finalPts);
}

function chuMapDbl(latlng) {
  // No-op for single-click mode — dblclick handled by click
}

function updateCHUPreview() {
  // No-op — preview handled in chuMapMove
}

// Snap a latlng to nearest point on the area_ch polygon boundary if within snapPx pixels
function snapToCHUBoundary(latlng, we) {
  var pts = getCHUChannelPts(we); if (!pts || pts.length < 2) return latlng;
  var snapDist = chuSnapDist;
  var best = null, bestPx = snapDist;
  for (var i = 0; i < pts.length; i++) {
    var j = (i + 1) % pts.length;
    var candidate = nearestOnSegment(latlng, pts[i], pts[j]);
    var pxDist = map.latLngToLayerPoint(latlng).distanceTo(map.latLngToLayerPoint(candidate));
    if (pxDist < bestPx) { bestPx = pxDist; best = candidate; }
  }
  return best || latlng;
}

function nearestOnSegment(p, a, b) {
  var dx = b.lng - a.lng, dy = b.lat - a.lat;
  var len2 = dx*dx + dy*dy;
  if (len2 === 0) return a;
  var t = ((p.lng - a.lng)*dx + (p.lat - a.lat)*dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return L.latLng(a.lat + t*dy, a.lng + t*dx);
}

// Core polygon split algorithm
// Splits poly in two along line. With center (a point on the line), the cut uses
// the two boundary crossings nearest to it, one on each side — on a winding
// channel a long cut line also crosses the channel at other bends, and pairing the
// outermost crossings cut lengthways along the channel (thin strips, huge
// leftovers). Without center, the first and last crossings around the ring.
function splitPolyWithLine(poly, line, center) {
  function segIntersect(p1, p2, p3, p4) {
    var d1 = {lat: p2.lat-p1.lat, lng: p2.lng-p1.lng};
    var d2 = {lat: p4.lat-p3.lat, lng: p4.lng-p3.lng};
    var cross = d1.lat*d2.lng - d1.lng*d2.lat;
    if (Math.abs(cross) < 1e-12) return null;
    var t = ((p3.lat-p1.lat)*d2.lng - (p3.lng-p1.lng)*d2.lat) / cross;
    var u = ((p3.lat-p1.lat)*d1.lng - (p3.lng-p1.lng)*d1.lat) / cross;
    if (t > 1e-10 && t < 1-1e-10 && u >= -1e-10 && u <= 1+1e-10)
      return {lat: p1.lat + t*d1.lat, lng: p1.lng + t*d1.lng, t: t, u: u};
    return null;
  }
  var ixs = [];
  for (var ls = 0; ls < line.length-1; ls++) {
    for (var i = 0; i < poly.length; i++) {
      var j = (i+1) % poly.length;
      var ix = segIntersect(line[ls], line[ls+1], poly[i], poly[j]);
      if (ix) { ix.edgeIdx = i; ix.lineSegIdx = ls; ixs.push(ix); }
    }
  }
  if (ixs.length < 2) return null;
  ixs.sort(function(a,b){ return a.edgeIdx !== b.edgeIdx ? a.edgeIdx - b.edgeIdx : a.t - b.t; });
  var A = ixs[0], B = ixs[ixs.length-1];
  if (center) {
    // Position of each crossing along the (straight) line, relative to center.
    var dir = {lat: line[line.length-1].lat - line[0].lat, lng: line[line.length-1].lng - line[0].lng};
    var before = null, after = null;
    ixs.forEach(function(ix){
      ix.s = (ix.lat - center.lat) * dir.lat + (ix.lng - center.lng) * dir.lng;
      if (ix.s < 0 && (!before || ix.s > before.s)) before = ix;
      if (ix.s > 0 && (!after || ix.s < after.s)) after = ix;
    });
    if (!before || !after) return null;
    A = before; B = after;
    // The ring walk below goes A -> B forward; keep A first in ring order.
    if (A.edgeIdx > B.edgeIdx || (A.edgeIdx === B.edgeIdx && A.t > B.t)) { var tmp = A; A = B; B = tmp; }
    if (A.lineSegIdx > B.lineSegIdx) {
      // Chord vertices are taken from A's segment forward; the line runs the other
      // way here, so cut straight between the two crossings.
      var chordAB = [L.latLng(A.lat, A.lng), L.latLng(B.lat, B.lng)];
      return splitRingAt(poly, A, B, chordAB);
    }
  }
  // chord from A to B (including interior line vertices)
  var chord = [L.latLng(A.lat, A.lng)];
  for (var ls2 = A.lineSegIdx+1; ls2 <= B.lineSegIdx; ls2++) chord.push(L.latLng(line[ls2].lat, line[ls2].lng));
  chord.push(L.latLng(B.lat, B.lng));
  var chordRev = chord.slice().reverse();
  // poly1: A -> walk ring -> B -> chordRev
  var p1 = [L.latLng(A.lat, A.lng)];
  var idx = (A.edgeIdx+1) % poly.length, safety = 0;
  while (idx !== (B.edgeIdx+1) % poly.length && safety++ < poly.length+2) {
    p1.push(L.latLng(poly[idx].lat, poly[idx].lng)); idx = (idx+1) % poly.length;
  }
  p1.push(L.latLng(B.lat, B.lng));
  chordRev.slice(1).forEach(function(p){ p1.push(p); });
  // poly2: B -> walk ring -> A -> chord
  var p2 = [L.latLng(B.lat, B.lng)];
  idx = (B.edgeIdx+1) % poly.length; safety = 0;
  while (idx !== (A.edgeIdx+1) % poly.length && safety++ < poly.length+2) {
    p2.push(L.latLng(poly[idx].lat, poly[idx].lng)); idx = (idx+1) % poly.length;
  }
  p2.push(L.latLng(A.lat, A.lng));
  chord.slice(1).forEach(function(p){ p2.push(p); });
  return [p1, p2];
}

// The two pieces of poly cut by chord (from crossing A to crossing B, A first in
// ring order): A -> ring -> B -> back along the chord, and B -> ring -> A -> chord.
function splitRingAt(poly, A, B, chord) {
  var chordRev = chord.slice().reverse();
  var p1 = [L.latLng(A.lat, A.lng)];
  var idx = (A.edgeIdx+1) % poly.length, safety = 0;
  while (idx !== (B.edgeIdx+1) % poly.length && safety++ < poly.length+2) {
    p1.push(L.latLng(poly[idx].lat, poly[idx].lng)); idx = (idx+1) % poly.length;
  }
  p1.push(L.latLng(B.lat, B.lng));
  chordRev.slice(1).forEach(function(p){ p1.push(p); });
  var p2 = [L.latLng(B.lat, B.lng)];
  idx = (B.edgeIdx+1) % poly.length; safety = 0;
  while (idx !== (A.edgeIdx+1) % poly.length && safety++ < poly.length+2) {
    p2.push(L.latLng(poly[idx].lat, poly[idx].lng)); idx = (idx+1) % poly.length;
  }
  p2.push(L.latLng(A.lat, A.lng));
  chord.slice(1).forEach(function(p){ p2.push(p); });
  return [p1, p2];
}

function latLngInRing(pt, ring) {
  var inside = false;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    var a = ring[i], b = ring[j];
    if ((a.lat > pt.lat) !== (b.lat > pt.lat) &&
        pt.lng < (b.lng - a.lng) * (pt.lat - a.lat) / (b.lat - a.lat) + a.lng) inside = !inside;
  }
  return inside;
}

// Which pool/riffle unit a click splits: the one the click (center, where the cut
// meets the reach) is inside, cut at the crossings nearest the click. Falls back to
// the first unit the line crosses, for a click just outside every unit.
function pickUnitSplit(units, extLine, center) {
  var i, res;
  for (i = 0; i < units.length; i++) {
    if (!latLngInRing(center, units[i].pts)) continue;
    res = splitPolyWithLine(units[i].pts, extLine, center);
    if (res) return {idx: i, res: res};
  }
  for (i = 0; i < units.length; i++) {
    res = splitPolyWithLine(units[i].pts, extLine);
    if (res) return {idx: i, res: res};
  }
  return null;
}

function commitCHUSplit(we, line) {
  cancelCHUSplit();
  if (!line || line.length < 2) return;
  if (getActivePC(we).chuUnits.length === 0) {
    var chPts = getCHUChannelPts(we);
    if (!chPts) return;
    getActivePC(we).chuUnits = [{id:'chu-0', type:'riffle', pts:chPts.map(function(p){return L.latLng(p.lat,p.lng);}), layer:null, areaM2:0, lengthM:0}];
  }

  // Extend the split line beyond the polygon in both directions so the user
  // doesn't need to draw exactly to the edge — just roughly across
  function extendLine(pts) {
    if (pts.length < 2) return pts;
    var first = pts[0], second = pts[1];
    var last = pts[pts.length-1], prev = pts[pts.length-2];
    // Compute bbox of all chuUnits to determine extension amount
    var allLats = [], allLngs = [];
    getActivePC(we).chuUnits.forEach(function(u){ u.pts.forEach(function(p){ allLats.push(p.lat); allLngs.push(p.lng); }); });
    var ext = Math.max(
      Math.max.apply(null,allLats) - Math.min.apply(null,allLats),
      Math.max.apply(null,allLngs) - Math.min.apply(null,allLngs)
    ) * 2 + 0.001;
    function extPt(from, toward, dist) {
      var dLat = from.lat - toward.lat, dLng = from.lng - toward.lng;
      var len = Math.sqrt(dLat*dLat + dLng*dLng);
      if (len < 1e-10) return from;
      return L.latLng(from.lat + (dLat/len)*dist, from.lng + (dLng/len)*dist);
    }
    var startExt = extPt(first, second, ext);
    var endExt   = extPt(last, prev, ext);
    return [startExt].concat(pts).concat([endExt]);
  }

  var extLine = extendLine(line);
  // The cut's middle is where it meets the reach: the unit to split is the one there.
  var center = L.latLng((line[0].lat + line[line.length-1].lat) / 2, (line[0].lng + line[line.length-1].lng) / 2);
  var pick = pickUnitSplit(getActivePC(we).chuUnits, extLine, center);
  var splitIdx = pick ? pick.idx : -1, splitResult = pick ? pick.res : null;
  if (splitIdx === -1) {
    setMapHint('Split line did not cross any channel unit — try extending it further.'); 
    setTimeout(function(){setMapHint('');}, 3000);
    return;
  }
  // save undo state
  getActivePC(we)._chuUndo = getActivePC(we).chuUnits.map(function(u){ return {id:u.id,type:u.type,pts:u.pts.slice(),layer:u.layer,areaM2:u.areaM2,lengthM:u.lengthM}; });
  // remove old unit layer and label
  if (getActivePC(we).chuUnits[splitIdx].layer) map.removeLayer(getActivePC(we).chuUnits[splitIdx].layer);
  if (getActivePC(we).chuUnits[splitIdx].labelMarker) map.removeLayer(getActivePC(we).chuUnits[splitIdx].labelMarker);
  var ts = Date.now();
  var newUnits = [
    {id:'chu-'+ts+'a', type: getActivePC(we).chuUnits[splitIdx].type, pts: splitResult[0], layer:null, labelMarker:null, areaM2:0, lengthM:0},
    {id:'chu-'+ts+'b', type: getActivePC(we).chuUnits[splitIdx].type, pts: splitResult[1], layer:null, labelMarker:null, areaM2:0, lengthM:0}
  ];
  // Sort so the topmost (highest lat) or leftmost (lowest lng) piece comes first
  function polyCenter(pts) {
    var lats = pts.map(function(p){return p.lat;}), lngs = pts.map(function(p){return p.lng;});
    return {
      lat: (Math.min.apply(null,lats)+Math.max.apply(null,lats))/2,
      lng: (Math.min.apply(null,lngs)+Math.max.apply(null,lngs))/2
    };
  }
  var c0 = polyCenter(newUnits[0].pts), c1 = polyCenter(newUnits[1].pts);
  // Primary sort: top (higher lat) first; secondary: left (lower lng) first
  var latDiff = Math.abs(c0.lat - c1.lat), lngDiff = Math.abs(c0.lng - c1.lng);
  if (latDiff >= lngDiff) {
    if (c0.lat < c1.lat) newUnits.reverse(); // c1 is higher, should be first
  } else {
    if (c0.lng > c1.lng) newUnits.reverse(); // c1 is further left, should be first
  }
  // Capture ID before splice (indices shift after)
  var splitUnitId = getActivePC(we).chuUnits[splitIdx] ? getActivePC(we).chuUnits[splitIdx].id : null;
  getActivePC(we).chuUnits.splice(splitIdx, 1, newUnits[0], newUnits[1]);

  if (chuPoolMode) {
    if (chuPoolPhase === 1) {
      // First boundary drawn — store both piece IDs; user may draw second in either direction
      chuPendingPoolUpId   = newUnits[0].id;
      chuPendingPoolDownId = newUnits[1].id;
      chuPoolCut1 = sharedCutPts(newUnits[0].pts, newUnits[1].pts);
      chuPoolPhase = 2;
      // Stay in drawing mode for second boundary
      chuDrawing = true; chuDrawPts = [];
      document.getElementById('mapwrap').classList.add('drawing');
      setMapHint('Now draw the <b>second boundary</b> of the pool — click across the channel');
      renderCHUUnits(we); wizardRefreshIfActive();
      return;
    } else if (chuPoolPhase === 2) {
      // Second boundary splits one of the two candidates. The pool is the piece
      // between the two split lines: the one still touching the first cut.
      var dPool = (splitUnitId === chuPendingPoolDownId || splitUnitId === chuPendingPoolUpId)
        ? poolPieceAfterSecondCut(newUnits, chuPoolCut1) : null;
      if (dPool) dPool.type = 'pool';
      else if (splitUnitId === chuPendingPoolDownId) newUnits[0].type = 'pool';
      else if (splitUnitId === chuPendingPoolUpId) newUnits[1].type = 'pool';
      chuPoolMode = false; chuPoolPhase = 0; chuPendingPoolUpId = null; chuPendingPoolDownId = null; chuPoolCut1 = null;
    }
  }
  renderCHUUnits(we);
  wizardRefreshIfActive();
}

function undoCHUSplit() {
  var we = getActiveWE(); if (!we || !getActivePC(we)._chuUndo) return;
  getActivePC(we).chuUnits.forEach(function(u){ if(u.layer) map.removeLayer(u.layer); if(u.labelMarker) map.removeLayer(u.labelMarker); });
  getActivePC(we).chuUnits = getActivePC(we)._chuUndo;
  getActivePC(we)._chuUndo = null;
  getActivePC(we).chuUnits.forEach(function(u){ u.layer = null; u.labelMarker = null; });
  renderCHUUnits(we);
}

function resetCHU() {
  var we = getActiveWE(); if (!we) return;
  getActivePC(we).chuUnits.forEach(function(u){ if(u.layer) map.removeLayer(u.layer); if(u.labelMarker) map.removeLayer(u.labelMarker); });
  getActivePC(we).chuUnits = [];
  getActivePC(we)._chuUndo = null;
  renderCHUUnits(we);
}

function setCHUBoulders(id, val) {
  var we = getActiveWE(); if (!we) return;
  var u = getActivePC(we).chuUnits.filter(function(x){ return x.id === id; })[0]; if (!u) return;
  u.boulders = parseInt(val, 10) || 0;
  updateCHUSummary(we);
}

function setCHUPoolDepth(id, val) {
  var we = getActiveWE(); if (!we) return;
  var u = getActivePC(we).chuUnits.filter(function(x){ return x.id === id; })[0]; if (!u) return;
  u.poolDepth = parseFloat(val) || 0;
  updateCHUSummary(we);
}

function setCHUType(id, type) {
  var we = getActiveWE(); if (!we) return;
  var units = getActivePC(we).chuUnits;
  var idx = -1;
  units.forEach(function(u, i){ if (u.id === id) idx = i; });
  if (idx < 0) return;
  // Toggle off if same type clicked again
  if (units[idx].type === type) {
    units.forEach(function(u){ u.type = null; });
  } else {
    var cycleIdx = CHU_CYCLE.indexOf(type);
    units.forEach(function(u, i) {
      var offset = ((i - idx) % CHU_CYCLE.length + CHU_CYCLE.length) % CHU_CYCLE.length;
      u.type = CHU_CYCLE[(cycleIdx + offset) % CHU_CYCLE.length];
    });
  }
  units.forEach(function(u) {
    if (u.layer) u.layer.setStyle({color: CHU_COLOR[u.type||'unassigned'], fillColor: CHU_COLOR[u.type||'unassigned']});
  });
  renderCHUUnits(we);
}

function chuBBoxLength(pts) {
  // Longest axis of the bounding box as approximate unit length
  if (!pts || pts.length < 2) return 0;
  var lats = pts.map(function(p){return p.lat;}), lngs = pts.map(function(p){return p.lng;});
  var minLat = Math.min.apply(null,lats), maxLat = Math.max.apply(null,lats);
  var minLng = Math.min.apply(null,lngs), maxLng = Math.max.apply(null,lngs);
  var R = 6378137, toRad = function(d){return d*Math.PI/180;};
  var midLat = (minLat+maxLat)/2;
  var hM = (maxLat-minLat) * (Math.PI/180) * R;
  var wM = (maxLng-minLng) * Math.cos(toRad(midLat)) * (Math.PI/180) * R;
  return Math.max(hM, wM);
}

function chuCentroid(pts) {
  // Scan horizontal lines through the bbox, return midpoint of the longest interior chord
  var lats = pts.map(function(p){return p.lat;});
  var lngs = pts.map(function(p){return p.lng;});
  var minLat = Math.min.apply(null,lats), maxLat = Math.max.apply(null,lats);
  var bestLen = -1, bestLat = (minLat+maxLat)/2, bestLng = (Math.min.apply(null,lngs)+Math.max.apply(null,lngs))/2;
  var steps = 32;
  for (var s = 1; s < steps; s++) {
    var y = minLat + (maxLat - minLat) * s / steps;
    var xs = [];
    for (var i = 0; i < pts.length; i++) {
      var j = (i+1) % pts.length;
      var y1 = pts[i].lat, y2 = pts[j].lat;
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(pts[i].lng + (y - y1) * (pts[j].lng - pts[i].lng) / (y2 - y1));
      }
    }
    xs.sort(function(a,b){return a-b;});
    for (var k = 0; k+1 < xs.length; k+=2) {
      var len = xs[k+1] - xs[k];
      if (len > bestLen) { bestLen = len; bestLat = y; bestLng = (xs[k]+xs[k+1])/2; }
    }
  }
  return L.latLng(bestLat, bestLng);
}

// The Pool/Riffle chips are re-added by anything that redraws them (renderCHUUnits,
// the Labels toggle), so this re-applies their rules afterwards:
//   - off their pool steps they stay hidden unless turned on in the legend
//     (the 'pp-pool-labels' / 'd-pool-labels' rows);
//   - on the design pool steps they show for the reach being worked on only —
//     other reaches keep their shading but lose their chips, which crowd the map.
function chuLabelsWanted(kindId, steps, stepId) {
  if (steps.indexOf(stepId) >= 0) return true;
  return shapeVisOverride.hasOwnProperty(kindId) ? !!shapeVisOverride[kindId] : false;
}
function enforceCHULabels(we) {
  if (!we || !map || !wizardMode) return;
  var step = currentWizardStep(); if (!step) return;
  function hide(u) { if (u.labelMarker && map.hasLayer(u.labelMarker)) map.removeLayer(u.labelMarker); }
  var dWant = chuLabelsWanted('d-pool-labels', ['chu_split', 'chu_details'], step.id);
  var onPoolStep = step.id === 'chu_split' || step.id === 'chu_details';
  (we.primaryChannels || []).forEach(function(pc){
    if (dWant && !(onPoolStep && pc.id !== we.activePCId)) return;
    (pc.chuUnits || []).forEach(hide);
  });
  if (!chuLabelsWanted('pp-pool-labels', ['pp_pools', 'pp_pool_details'], step.id)) (we.ppChuUnits || []).forEach(hide);
}

function renderCHUUnits(we) {
  var poolNum = 0, riffleNum = 0;
  getActivePC(we).chuUnits.forEach(function(u) {
    var col = CHU_COLOR[u.type || 'unassigned'];
    if (u.layer) map.removeLayer(u.layer);
    if (u.labelMarker) { map.removeLayer(u.labelMarker); u.labelMarker = null; }
    u.areaM2 = geoAreaM2(u.pts);
    u.lengthM = chuBBoxLength(u.pts);
    var typeLabel;
    if (u.type === 'pool') { poolNum++; typeLabel = 'Pool ' + poolNum; }
    else { riffleNum++; typeLabel = 'Riffle ' + riffleNum; }
    u._displayLabel = typeLabel;
    u.layer = L.polygon(u.pts, {color:col, fillColor:col, fillOpacity:0.25, weight:2, interactive:true})
      .bindTooltip(typeLabel + ' — ' + (u.areaM2*0.000247105).toFixed(3)+' ac')
      .addTo(map);
    var icon = L.divIcon({
      className: '',
      iconSize: null,
      iconAnchor: null,
      html: '<div style="background:'+col+';color:#fff;font-size:11px;font-weight:700;padding:3px 9px;border-radius:12px;border:1.5px solid rgba(255,255,255,0.6);white-space:nowrap;box-shadow:0 1px 5px rgba(0,0,0,.5);pointer-events:none;transform:translate(-50%,-50%)">'+typeLabel+'</div>'
    });
    // During pool identification, only show labels for pool units — riffle labels add noise
    var identifyingPools = wizardMode && (function(){
      var vis = getVisibleSteps(); var s = vis[wizardStep]; return s && s.id === 'chu_split';
    })();
    if (!identifyingPools || u.type === 'pool') {
      u.labelMarker = L.marker(chuCentroid(u.pts), {icon:icon, interactive:false, zIndexOffset:100});
      if (labelsVisible) u.labelMarker.addTo(map);
    }
  });
  enforceCHULabels(we);
  var el = document.getElementById('chu-units-list'); if (!el) return;
  if (getActivePC(we).chuUnits.length === 0) { el.innerHTML = '<div style="font-size:11px;color:#556;font-style:italic">No splits yet — draw a split line to begin.</div>'; updateCHUSummary(we); return; }
  el.innerHTML = '';
  getActivePC(we).chuUnits.forEach(function(u, i) {
    var typeClass = u.type || 'unassigned';
    var areaAc = (u.areaM2*0.000247105).toFixed(3);
    var lenFt = Math.round(u.lengthM * 3.28084).toLocaleString();
    var div = document.createElement('div');
    div.className = 'chu-unit ' + typeClass;
    div.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;width:100%;flex-wrap:wrap">'+
      '<div style="font-size:11px;color:#c8d4df;font-weight:600;min-width:50px">Unit '+(i+1)+'</div>'+
      '<div style="display:flex;gap:4px;">'+
      '<button class="chu-type-btn'+(u.type==='riffle'?' active-riffle':'')+'" onclick="setCHUType(&apos;'+u.id+'&apos;,&apos;riffle&apos;)">Riffle</button>'+
      '<button class="chu-type-btn'+(u.type==='pool'?' active-pool':'')+'" onclick="setCHUType(&apos;'+u.id+'&apos;,&apos;pool&apos;)">Pool</button>'+
      '<button class="chu-type-btn'+(u.type==='glide'?' active-glide':'')+'" onclick="setCHUType(&apos;'+u.id+'&apos;,&apos;glide&apos;)">Glide</button>'+
      '<button class="chu-type-btn'+(u.type==='run'?' active-run':'')+'" onclick="setCHUType(&apos;'+u.id+'&apos;,&apos;run&apos;)">Run</button>'+
      '</div>'+
      '<div class="chu-unit-info" style="margin-left:auto">'+areaAc+' ac &nbsp;·&nbsp; ~'+lenFt+' ft</div>'+
      '</div>'+
      (u.type==='riffle' ? '<div style="display:flex;align-items:center;gap:5px;margin-top:5px;padding-top:5px;border-top:1px solid rgba(255,255,255,0.15);width:100%"><label style="font-size:11px;color:rgba(255,255,255,0.7);white-space:nowrap">Boulders:</label><input type="number" min="0" style="width:60px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:2px 5px;border-radius:3px;font-size:11px" value="'+(u.boulders||'')+'" placeholder="0" oninput="setCHUBoulders(\''+u.id+'\',this.value)"></div>' : '')+
      (u.type==='pool' ? '<div style="display:flex;align-items:center;gap:5px;margin-top:5px;padding-top:5px;border-top:1px solid rgba(255,255,255,0.15);width:100%"><label style="font-size:11px;color:rgba(255,255,255,0.7);white-space:nowrap">Avg depth at low flow (ft):</label><input type="number" min="0" step="0.1" style="width:60px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:2px 5px;border-radius:3px;font-size:11px" value="'+(u.poolDepth||'')+'" placeholder="0.0" oninput="setCHUPoolDepth(\''+u.id+'\',this.value)"></div>' : '');
    el.appendChild(div);
  });
  updateCHUSummary(we);
  updateCHUCalcFields(we);
}

function updateCHUSummary(we) {
  var el = document.getElementById('chu-summary'); if (!el) return;
  var riffles    = getActivePC(we).chuUnits.filter(function(u){return u.type==='riffle';});
  var pools      = getActivePC(we).chuUnits.filter(function(u){return u.type==='pool';});
  var glides     = getActivePC(we).chuUnits.filter(function(u){return u.type==='glide';});
  var runs       = getActivePC(we).chuUnits.filter(function(u){return u.type==='run';});
  var unassigned = getActivePC(we).chuUnits.filter(function(u){return !u.type;});
  if (!getActivePC(we).chuUnits.length) { el.innerHTML=''; return; }
  var rArea = riffles.reduce(function(a,u){return a+u.areaM2;},0)*0.000247105;
  var pArea = pools.reduce(function(a,u){return a+u.areaM2;},0)*0.000247105;
  var rLen  = riffles.reduce(function(a,u){return a+u.lengthM;},0)*3.28084;
  var pLen  = pools.reduce(function(a,u){return a+u.lengthM;},0)*3.28084;
  var gLen  = glides.reduce(function(a,u){return a+u.lengthM;},0)*3.28084;
  var rnLen = runs.reduce(function(a,u){return a+u.lengthM;},0)*3.28084;
  var gArea = glides.reduce(function(a,u){return a+u.areaM2;},0)*0.000247105;
  var rnArea= runs.reduce(function(a,u){return a+u.areaM2;},0)*0.000247105;
  var totalBoulders = riffles.reduce(function(a,u){return a+(u.boulders||0);},0);
  var poolDepths = pools.filter(function(u){return u.poolDepth;}).map(function(u){return u.poolDepth;});
  var avgPoolDepth = poolDepths.length ? (poolDepths.reduce(function(a,v){return a+v;},0)/poolDepths.length).toFixed(1) : null;
  el.innerHTML =
    '<div style="color:#7ab8df;font-weight:700;margin-bottom:4px">CHU summary</div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px 12px;font-size:10px;color:#c8d4df">'+
    '<div style="color:var(--msow-helper-text,#7a96b0)">Type</div><div style="color:var(--msow-helper-text,#7a96b0)">Count</div><div style="color:var(--msow-helper-text,#7a96b0)">Area / Length</div>'+
    (riffles.length?'<div style="color:#7ab8df">Riffles</div><div>'+riffles.length+'</div><div>'+rArea.toFixed(3)+' ac · ~'+Math.round(rLen).toLocaleString()+' ft</div>':'')+ 
    (riffles.length&&totalBoulders?'<div style="color:#7ab8df;padding-left:8px">↳ Boulders</div><div>'+totalBoulders+'</div><div></div>':'')+
    (pools.length?'<div style="color:#b07bdf">Pools</div><div>'+pools.length+'</div><div>'+pArea.toFixed(3)+' ac · ~'+Math.round(pLen).toLocaleString()+' ft</div>':'')+
    (avgPoolDepth?'<div style="color:#b07bdf;padding-left:8px">↳ Avg depth</div><div>'+avgPoolDepth+' ft</div><div></div>':'')+
    (glides.length?'<div style="color:#5ddba5">Glides</div><div>'+glides.length+'</div><div>'+gArea.toFixed(3)+' ac · ~'+Math.round(gLen).toLocaleString()+' ft</div>':'')+
    (runs.length?'<div style="color:#e0a050">Runs</div><div>'+runs.length+'</div><div>'+rnArea.toFixed(3)+' ac · ~'+Math.round(rnLen).toLocaleString()+' ft</div>':'')+
    (unassigned.length?'<div style="color:#e07b28">Unassigned</div><div>'+unassigned.length+'</div><div>—</div>':'')+
    '</div>';
}

function updateCHUCalcFields(we) {
  // stub — updates the SOW calc display fields for riffle/pool counts and areas
  // (these replace the old manual fInput fields)
}

var reachAutoDetecting = false;
var reachAutoLayers = []; // temp highlight layers for detected streams

function startReachAutoDetect() {
  var we = getActiveWE(); if (!we) return;
  if (lineEditing) cancelLineEdit();
  // Cancel any in-progress manual draw fully — nulling the flags alone leaves stale
  // clicked vertices and a dangling preview line on the map (same class of bug fixed
  // for the wetland step's Auto-Detect/+Add conflict).
  ppDrawing = null; sowDrawing = null; chuDrawing = false;
  drawPts = []; clearPreview();
  document.querySelectorAll('.draw-btn').forEach(function(b){b.classList.remove('active');});
  // Clear any existing manually-drawn reach before re-detecting
  if (!we.ppData['reach_len']) we.ppData['reach_len'] = {};
  var rd = we.ppData['reach_len'];
  if (rd.layer) { map.removeLayer(rd.layer); rd.layer = null; rd.valueM = 0; }
  clearFlowArrows(rd);
  reachAutoDetecting = true;
  rd._autoDetecting = true;
  rd._autoResults = null;
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint('Loading NHD streams...');
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  renderPMRow(m); rerenderCalcs();
  loadNHDPreview();
}

// Pre-load NHD flowlines as clickable vector lines in the current map view.
// When the user clicks one, we know exactly which feature they want.
var nhdPreviewLayer = null;
var nhdPreviewData = null; // full feature set from the preview query
// Bumped on every loadNHDPreview() call; a stale fetch (started before a newer
// one, e.g. the user re-triggered auto-detect or panned/zoomed while a slow
// request was still in flight) checks this before touching the map, so an
// old response can't add its own clickable layers on top of — or a moment
// before — a newer set, which is what let a click land on a hit-layer built
// from a stale/different query envelope.
var nhdPreviewGeneration = 0;

// Approximate centerline of a river polygon.
// Strategy: sort the ring vertices by their position along the principal axis,
// split into two halves (the two banks), then pair opposite vertices and take midpoints.
function polygonCenterline(geometry) {
  if (!geometry || !geometry.rings || !geometry.rings.length) return null;
  var ring = geometry.rings[0];
  if (ring.length < 6) return null;

  // Remove closing duplicate vertex if present
  var pts = ring.slice();
  if (pts.length > 1) {
    var first = pts[0], last = pts[pts.length-1];
    if (Math.abs(first[0]-last[0]) < 1e-8 && Math.abs(first[1]-last[1]) < 1e-8) {
      pts = pts.slice(0, pts.length-1);
    }
  }

  // Find principal axis direction using bounding box
  var lngs = pts.map(function(p){ return p[0]; });
  var lats = pts.map(function(p){ return p[1]; });
  var minLng = Math.min.apply(null,lngs), maxLng = Math.max.apply(null,lngs);
  var minLat = Math.min.apply(null,lats), maxLat = Math.max.apply(null,lats);
  var lngRange = maxLng - minLng, latRange = maxLat - minLat;

  // Project each vertex onto the principal axis to get a scalar position
  var axisLng = lngRange >= latRange ? 1 : 0;
  var axisLat = lngRange >= latRange ? 0 : 1;

  // Sort vertices by position along principal axis
  var indexed = pts.map(function(p, i) {
    return {i: i, lng: p[0], lat: p[1], pos: p[0]*axisLng + p[1]*axisLat};
  });
  indexed.sort(function(a,b){ return a.pos - b.pos; });

  // Split the ring into two banks by walking from min-end to max-end
  // The ring visits one bank then the other — find the split points
  // (the indices of the two extreme vertices in the original ring order)
  var minIdx = indexed[0].i;
  var maxIdx = indexed[indexed.length-1].i;

  // Walk from minIdx to maxIdx in both directions around the ring
  var n = pts.length;
  var bank1 = [], bank2 = [];
  var i = minIdx;
  while (i !== maxIdx) {
    bank1.push({lng: pts[i][0], lat: pts[i][1]});
    i = (i + 1) % n;
  }
  bank1.push({lng: pts[maxIdx][0], lat: pts[maxIdx][1]});

  i = minIdx;
  while (i !== maxIdx) {
    bank2.push({lng: pts[i][0], lat: pts[i][1]});
    i = (i - 1 + n) % n;
  }
  bank2.push({lng: pts[maxIdx][0], lat: pts[maxIdx][1]});

  if (bank1.length < 2 || bank2.length < 2) return null;

  function cumLenOf(bank) {
    var cumLen = [0];
    for (var j = 1; j < bank.length; j++) {
      var dx = bank[j].lng - bank[j-1].lng, dy = bank[j].lat - bank[j-1].lat;
      cumLen.push(cumLen[j-1] + Math.sqrt(dx*dx + dy*dy));
    }
    return cumLen;
  }

  // Resample bank1 to N points by arc length (bank2 is left at full resolution — see
  // closestInWindow below, which needs bank2's raw segments, not just N samples of it).
  // 30 was too coarse: real creeks have oxbows/tight meanders on the order of tens of
  // meters, well under 30 points' worth of resolution across a several-km reach, so
  // small bends got smoothed straight through even after the bank-pairing fix above.
  // 150 (confirmed <15ms even against the ~15k-vertex multi-tributary ring) resolves
  // meanders down to that scale without the pairing fix's own correctness depending on
  // point count.
  var N = 150;
  function resample(bank, cumLen, n) {
    if (bank.length === 1) {
      var out = []; for (var k=0;k<n;k++) out.push(bank[0]); return out;
    }
    var total = cumLen[cumLen.length-1];
    var result = [];
    for (var k = 0; k < n; k++) {
      var target = total * k / (n-1);
      var seg = 0;
      while (seg < cumLen.length-2 && cumLen[seg+1] < target) seg++;
      var segLen = cumLen[seg+1] - cumLen[seg];
      var t = segLen > 0 ? (target - cumLen[seg]) / segLen : 0;
      result.push({
        lng: bank[seg].lng + t*(bank[seg+1].lng - bank[seg].lng),
        lat: bank[seg].lat + t*(bank[seg+1].lat - bank[seg].lat)
      });
    }
    return result;
  }

  // Closest point on the raw `bank` polyline to `pt`, restricted to arc-length param
  // within [expectedParam - slack, expectedParam + slack]. Pairing bank1[k] with
  // bank2[k] at the SAME proportional-arc-length position (the old approach) cuts the
  // corner at a meander: the outer bank runs measurably longer than the inner bank
  // over the same stretch of river, so "k-th point along each bank's own length"
  // desyncs exactly where the river bends. Searching bank2's real geometry in a window
  // around each point's own proportional expectation corrects that local desync — and
  // because every point is re-anchored to its OWN expected position rather than to
  // wherever the previous point's match ended up, one hard bend can't drag the pairing
  // off-center for the rest of the reach the way an unbounded nearest-point walk can.
  function closestInWindow(pt, bank, cumLen, expectedParam, slack) {
    var loP = expectedParam - slack, hiP = expectedParam + slack;
    var bestD = Infinity, bestPt = null;
    for (var s = 0; s < bank.length - 1; s++) {
      if (cumLen[s+1] < loP || cumLen[s] > hiP) continue;
      var a = bank[s], b = bank[s+1];
      var dx = b.lng - a.lng, dy = b.lat - a.lat;
      var len2 = dx*dx + dy*dy;
      var t = len2 > 0 ? ((pt.lng-a.lng)*dx + (pt.lat-a.lat)*dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      var param = cumLen[s] + t*(cumLen[s+1]-cumLen[s]);
      if (param < loP || param > hiP) continue;
      var plng = a.lng + t*dx, plat = a.lat + t*dy;
      var ddx = pt.lng-plng, ddy = pt.lat-plat, d = ddx*ddx+ddy*ddy;
      if (d < bestD) { bestD = d; bestPt = {lng: plng, lat: plat}; }
    }
    return bestPt;
  }

  var cum1 = cumLenOf(bank1), cum2 = cumLenOf(bank2);
  var b1 = resample(bank1, cum1, N);
  var total2 = cum2[cum2.length-1];
  var SLACK_FRAC = 0.1; // stable from 0.05-0.2 in testing against real meanders — the
                         // window just needs to be wide enough to reach the true bank
                         // position, and correction size doesn't grow past that.
  var slack = total2 * SLACK_FRAC;

  var centerline = [];
  for (var k = 0; k < N; k++) {
    var expectedParam = total2 * k / (N-1);
    var match = closestInWindow(b1[k], bank2, cum2, expectedParam, slack);
    if (!match) {
      // Window found nothing on bank2 (shouldn't normally happen) — fall back to the
      // plain proportional-position point the old code always used.
      var seg = 0;
      while (seg < cum2.length-2 && cum2[seg+1] < expectedParam) seg++;
      var segLen = cum2[seg+1] - cum2[seg];
      var t = segLen > 0 ? (expectedParam - cum2[seg]) / segLen : 0;
      match = {
        lng: bank2[seg].lng + t*(bank2[seg+1].lng - bank2[seg].lng),
        lat: bank2[seg].lat + t*(bank2[seg+1].lat - bank2[seg].lat)
      };
    }
    centerline.push(L.latLng((b1[k].lat + match.lat) / 2, (b1[k].lng + match.lng) / 2));
  }

  // The windowed search (or its "no match found" fallback, see above) can also
  // desync briefly at a real local complexity partway through the walk — not
  // just at the ends — producing a short interior run of points outside the
  // ring. Confirmed near Hardtack Island on the Willamette: 3 consecutive
  // points (of 150) landed outside the polygon, visibly detouring the reach
  // line off the channel and back. A run with a good point on both sides gets
  // bridged with a straight interpolation between them instead of left as a
  // detour; a run reaching all the way to either end has no "good" neighbor to
  // interpolate from and is left for the edge-trim below to remove instead.
  for (var bi = 0; bi < centerline.length; bi++) {
    if (pointInRing(centerline[bi].lat, centerline[bi].lng, ring)) continue;
    var runStart = bi;
    while (bi < centerline.length && !pointInRing(centerline[bi].lat, centerline[bi].lng, ring)) bi++;
    var runEnd = bi; // first good index after the run (exclusive)
    if (runStart === 0 || runEnd === centerline.length) continue;
    var before = centerline[runStart - 1], after = centerline[runEnd];
    var span = runEnd - (runStart - 1);
    for (var bj = runStart; bj < runEnd; bj++) {
      var bt = (bj - (runStart - 1)) / span;
      centerline[bj] = L.latLng(before.lat + (after.lat - before.lat) * bt, before.lng + (after.lng - before.lng) * bt);
    }
  }

  // The arc-length window has the least bank2 data to search right at the very
  // ends of the walk, so a sample there is the most likely to hit the "no match
  // found" fallback above — which loses the windowing protection entirely and
  // can place a point outside the ring. Confirmed on the Willamette River near
  // Riverwood: the very last sampled point landed on land, not in the channel,
  // producing a reach line that visibly crossed onto the bank. Trimming from
  // each end while the endpoint is outside the ring keeps the well-anchored
  // middle of the walk and only discards the unreliable extremities.
  while (centerline.length > 1 && !pointInRing(centerline[0].lat, centerline[0].lng, ring)) centerline.shift();
  while (centerline.length > 1 && !pointInRing(centerline[centerline.length-1].lat, centerline[centerline.length-1].lng, ring)) centerline.pop();

  // Even after the above, a single pairing step can desync badly at a real
  // local complexity — an island narrow enough that bank2's arc-length
  // position stops tracking physical distance smoothly — without either point
  // ever landing outside the ring, so neither fix above catches it. Confirmed
  // near Hardtack Island on the Willamette: consecutive samples were 376m
  // apart while every neighboring gap was under 75m, visibly "teleporting"
  // the reach line sideways and back. Re-deriving a correct path through a
  // spot the pairing has already proven unreliable at isn't safe to attempt
  // here, so instead: cut at the single largest such jump and keep the longer
  // remaining piece — the same "trust what's well-anchored, leave the rest
  // for the user to extend via Add more stream" principle as the trims above.
  if (centerline.length > 4) {
    var segLens = [];
    for (var si = 1; si < centerline.length; si++) segLens.push(centerline[si-1].distanceTo(centerline[si]));
    var sortedLens = segLens.slice().sort(function(a,b){ return a-b; });
    var medianLen = sortedLens[Math.floor(sortedLens.length/2)];
    var jumpThreshold = Math.max(200, medianLen*6);
    var worstIdx = -1, worstLen = 0;
    for (var sj = 0; sj < segLens.length; sj++) {
      if (segLens[sj] > jumpThreshold && segLens[sj] > worstLen) { worstLen = segLens[sj]; worstIdx = sj; }
    }
    if (worstIdx >= 0) {
      var before = centerline.slice(0, worstIdx+1), after = centerline.slice(worstIdx+1);
      centerline = before.length >= after.length ? before : after;
    }
  }

  return centerline;
}

// Standard ray-casting point-in-polygon test. `ring` is an array of [lng,lat] pairs
// (the raw Esri geometry format, same shape as feature.geometry.rings[0]).
function pointInRing(lat, lng, ring) {
  var inside = false;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

function clearNHDPreview() {
  nhdPreviewLayer = null;
  nhdPreviewData = null;
}

function loadNHDPreview() {
  clearNHDPreview();
  // Starting a new load supersedes any earlier one — clear its layers immediately
  // (don't wait for its fetch to resolve, which may never happen or arrive late)
  // and bump the generation so a late-arriving old response can tell it's stale.
  clearReachAutoLayers();
  var myGen = ++nhdPreviewGeneration;
  var zoom = map.getZoom();
  // Only pre-load vectors at zoom 12+; at lower zoom the envelope is too large
  // and the 3DHP service returns too many (or no) features
  if (zoom < 11) {
    setMapHint('Zoom in to level 11+ (currently '+zoom+'), then click Auto-detect again');
    return;
  }
  var bounds = map.getBounds();
  var toRad = function(d){ return d*Math.PI/180; };
  var R = 6378137;
  var toMerc = function(lat, lng) {
    return [R*toRad(lng), R*Math.log(Math.tan(Math.PI/4+toRad(lat)/2))];
  };
  var sw = toMerc(bounds.getSouth(), bounds.getWest());
  var ne = toMerc(bounds.getNorth(), bounds.getEast());
  var env = sw[0]+','+sw[1]+','+ne[0]+','+ne[1];

  var url = 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer/50/query?' +
    'geometry='+encodeURIComponent(env)+
    '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects' +
    '&where=featuretype+IN+(1,2,3)' +
    '&outFields=gnisidlabel,featuretype,mainstemid&returnGeometry=true&outSR=4326&f=json';

  // Also query waterbody polygons — wide rivers have no flowlines, only a polygon.
  // Layer 60 (Waterbody) mixes rivers in with lakes/ponds/canals/oceans under the
  // same geometry type; featuretype is how the service tells them apart (1=River,
  // 2=Canal, 3=Lake, 4=Ocean or Great Lake — confirmed via a distinct-values query
  // against the live service). Filter server-side so a lake never becomes a
  // clickable "wide river" candidate in the first place.
  var wbUrl = 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer/60/query?' +
    'geometry='+encodeURIComponent(env)+
    '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects' +
    '&where=featuretype=1' +
    '&outFields=gnisidlabel,featuretype,areasqkm&returnGeometry=true&outSR=4326&f=json';

  // Waterbody Connector (featuretype=5, layer 50) — an authoritative centerline
  // through a wide river, same as the type-3 "Artificial Path" lines above are
  // for rivers that have one, just tagged separately. Previously only fetched
  // reactively, after the user clicked inside a waterbody polygon (see
  // fetchWbConnectorCenterline). Fetching it here too, up front, means a real
  // centerline can be offered as the clickable candidate in the FIRST place,
  // instead of only after the polygon-click round trip already committed to it.
  var wbConnUrl = 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer/50/query?' +
    'geometry='+encodeURIComponent(env)+
    '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects' +
    '&where=featuretype=5' +
    '&outFields=gnisidlabel,featuretype,mainstemid&returnGeometry=true&outSR=4326&f=json';

  // Each fetch swallows its own failure into an empty-features fallback (so one bad
  // service doesn't kill the other), but tags _failed so the combined handler below can
  // still tell "genuinely no candidates nearby" apart from "couldn't reach the service".
  Promise.all([
    fetch(url).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).catch(function(){ return {features:[], _failed:true}; }),
    fetch(wbUrl).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).catch(function(){ return {features:[], _failed:true}; }),
    fetch(wbConnUrl).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).catch(function(){ return {features:[], _failed:true}; })
  ]).then(function(results) {
    if (!reachAutoDetecting) return;
    if (myGen !== nhdPreviewGeneration) return; // superseded by a newer load — don't add stale layers
    var data = results[0], wbData = results[1], wbConnData = results[2];
    var anyFailed = data._failed || wbData._failed || data.error || wbData.error;
    if (data.error) { data = {features:[]}; }
    if (wbData.error) { wbData = {features:[]}; }
    if (wbConnData.error) { wbConnData = {features:[]}; }

    var layers = [];      // ordinary (non-major) flowlines — bottom
    var wbLayers = [];    // waterbody polygons — middle (unchanged fallback, always fully interactive)
    var centerlineLayers = []; // authoritative wide-river centerlines (type-3 + type-5) — top, so
    // they win a pixel-exact click over the polygon beneath wherever they exist, while the
    // polygon stays interactive as the fallback everywhere the centerline doesn't reach —
    // z-order alone, no need to detect/suppress "coverage" per polygon.
    nhdPreviewData = data;

    // Stitch featuretype=5 segments into whole-river chains with the same
    // direction-aware stitcher already used for ordinary flowlines (see
    // buildConnectedChains — fixed earlier for exactly this kind of braided/
    // multi-segment data). Only chains that pass a full-length quality check
    // (isWbChainTrustworthy) are trusted enough to show as a clickable centerline.
    var wbConnChains = [];
    try {
      wbConnChains = buildConnectedChains(wbConnData.features || []).filter(function(ch) {
        return isWbChainTrustworthy(ch.pts);
      });
    } catch (e) { wbConnChains = []; }
    wbConnChains.forEach(function(ch) {
      var chainPts = ch.pts;
      var lyr = L.polyline(chainPts, {color: '#1a9abf', weight: 5, opacity: 0.7, interactive: false});
      centerlineLayers.push(lyr);
      var hitLyr = L.polyline(chainPts, {weight: 20, opacity: 0.001, interactive: true});
      hitLyr.bindTooltip('Wide river centerline (click to select)', {sticky: true});
      hitLyr.on('click', function(e) {
        L.DomEvent.stop(e);
        if (!reachAutoDetecting) return;
        var windowed = windowAndValidateWbChain(chainPts, e.latlng, 3000);
        if (!windowed) { setMapHint('Could not resolve a centerline right here — try clicking elsewhere on the line, or draw manually.'); return; }
        var weCw = getActiveWE(); if (!weCw) return;
        clearReachAutoLayers();
        reachAutoDetecting = false;
        if (!weCw.ppData['reach_len']) weCw.ppData['reach_len'] = {};
        weCw.ppData['reach_len']._autoDetecting = false;
        // See acceptAutoReach() — remember the mainstem so extend can prefer it.
        weCw.ppData['reach_len']._mainstemId = (ch.features && ch.features[0] && ch.features[0].attributes.mainstemid) || null;
        document.getElementById('mapwrap').classList.remove('drawing');
        setMapHint('');
        setTimeout(function(){ enterPreTrimStep(windowed, false); }, 50);
      });
      centerlineLayers.push(hitLyr);
    });

    // Draw flowlines. Type-3 ("Artificial Path") is a real centerline through a
    // wide river polygon, same idea as the type-5 chains above — goes in
    // centerlineLayers (top tier) so it wins over a waterbody polygon covering
    // the same water, instead of the polygon shadowing it. Ordinary type-1/2
    // flowlines stay in the bottom tier, unchanged.
    if (data.features && data.features.length) {
      data.features.forEach(function(feat) {
        if (!feat.geometry || !feat.geometry.paths) return;
        var isMajor = feat.attributes.featuretype === 3;
        var bucket = isMajor ? centerlineLayers : layers;
        feat.geometry.paths.forEach(function(path) {
          var pts = path.map(function(c){ return L.latLng(c[1],c[0]); });
          var lyr = L.polyline(pts, {
            color: isMajor ? '#1a9abf' : '#4a8abf',
            weight: isMajor ? 5 : 3,
            opacity: 0.7, interactive: false
          });
          bucket.push(lyr);
          // Invisible, much wider companion carries the actual hover/click — the
          // thin visible line above is too precise a target to click reliably.
          var hitLyr = L.polyline(pts, {weight: 20, opacity: 0.001, interactive: true});
          hitLyr.bindTooltip(feat.attributes.gnisidlabel || 'Unnamed stream', {sticky: true});
          hitLyr.on('click', function(e) {
            L.DomEvent.stop(e);
            if (!reachAutoDetecting) return;
            reachAutoClickFeature(feat, e.latlng);
          });
          bucket.push(hitLyr);
        });
      });
    }

    // Draw waterbody polygons as clickable filled areas.
    // Skip polygons whose bounding box exceeds 1.0° in BOTH dimensions (truly watershed-scale).
    var MAX_WB_DEGREES = 1.0;
    if (wbData.features && wbData.features.length) {
      // A small feature (an island's narrow side channel, or similar NHD micro-detail)
      // can sit entirely inside a much larger river polygon's footprint at the same
      // spot — confirmed on the Klickitat River: a 0.05 km² feature nested inside a
      // 3.6 km² one. Left alone, both become independently clickable, and whichever
      // happens to paint on top wins the click — producing a centerline that's
      // correct FOR THAT TINY FEATURE (a real narrow channel) but wrong for what the
      // user meant to pick, and visually reads as "hugging one edge of the river."
      // Processing largest-first and skipping anything nested inside an
      // already-accepted candidate means the small one never becomes its own pick.
      var acceptedWbRings = [];
      var sortedWb = wbData.features.slice().sort(function(a, b) {
        return (b.attributes.areasqkm || 0) - (a.attributes.areasqkm || 0);
      });
      sortedWb.forEach(function(wb) {
        if (!wb.geometry || !wb.geometry.rings) return;
        // Belt-and-suspenders: the query's own where=featuretype=1 already excludes
        // lakes/canals/oceans, but don't trust a synthesized "wide river" reach to a
        // feature the service didn't actually tag as a river if that filter is ever
        // dropped or ignored upstream.
        if (wb.attributes.featuretype !== 1) return;
        var ring = wb.geometry.rings[0];
        if (!ring || ring.length < 3) return;

        // Sample a handful of this ring's own vertices (not just one) against each
        // already-accepted larger ring — a candidate that only touches or crosses a
        // bigger ring's edge isn't "nested," but one whose sampled points are all
        // inside it almost certainly is.
        var isNestedInLarger = acceptedWbRings.some(function(bigRing) {
          var sampleCount = Math.min(5, ring.length);
          var insideCount = 0;
          for (var si = 0; si < sampleCount; si++) {
            var idx = Math.floor(si * ring.length / sampleCount);
            if (pointInRing(ring[idx][1], ring[idx][0], bigRing)) insideCount++;
          }
          return insideCount === sampleCount;
        });
        if (isNestedInLarger) return;
        acceptedWbRings.push(ring);

        var wbLabel = wb.attributes.gnisidlabel || 'River';
        // Skip truly oversized polygons (watershed-scale)
        var wlngs = ring.map(function(c){return c[0];}), wlats = ring.map(function(c){return c[1];});
        var wlngR = Math.max.apply(null,wlngs)-Math.min.apply(null,wlngs);
        var wlatR = Math.max.apply(null,wlats)-Math.min.apply(null,wlats);
        if (wlngR > MAX_WB_DEGREES && wlatR > MAX_WB_DEGREES) return; // skip only if BOTH exceed

        var polyPts = ring.map(function(c){ return L.latLng(c[1],c[0]); });

        // Visible outline
        var outlineLyr = L.polygon(polyPts, {
          color: '#00d4ff', weight: 2, opacity: 0.7,
          fillColor: '#00d4ff', fillOpacity: 0.08,
          interactive: false
        });
        wbLayers.push(outlineLyr);

        var synthFeat = {
          attributes: {gnisidlabel: wbLabel, featuretype: 1, mainstemid: ''},
          geometry: {paths: [ring]},
          _clickOverride: true,
          _wbGeometry: wb.geometry
        };

        // Transparent filled polygon as hit zone — clickable anywhere inside.
        // The stroke also carries a wide, near-invisible companion (mirrors the
        // flowline hitLyr trick above) so a click that lands just outside the
        // mapped bank — the visible basemap water and the Esri ring rarely align
        // to the pixel — still resolves to this river instead of falling through
        // to whatever thin, unrelated flowline (an irrigation ditch, a dry wash)
        // happens to pass nearby. This polygon is always fully interactive — it's
        // the fallback candidate for wherever no real centerline exists. Where one
        // does (a type-3 Artificial Path or a trustworthy type-5 Waterbody
        // Connector chain, see centerlineLayers above), THAT wins a click on the
        // same pixel purely by z-order: centerlineLayers are added to the map
        // last/on top (see the concat() below), so a precise click on the visible
        // centerline hits its own wide hit-stroke first, while a click anywhere
        // else in this polygon still falls through to this hit zone underneath.
        // No "does a centerline cover this polygon" detection needed — a polygon
        // with no nearby centerline never has anything painted over it to lose to.
        var hitLyr = L.polygon(polyPts, {
          color: '#00d4ff', weight: 24, opacity: 0.001,
          fillColor: '#00d4ff', fillOpacity: 0.001,
          interactive: true
        });
        hitLyr.bindTooltip(wbLabel + ' — wide river (click to select)', {sticky: true});
        hitLyr.on('click', function(e) {
          L.DomEvent.stop(e);
          if (!reachAutoDetecting) return;
          reachAutoClickFeature(synthFeat, e.latlng);
        });
        wbLayers.push(hitLyr);
      });
    }

    if (!layers.length && !wbLayers.length && !centerlineLayers.length) {
      setMapHint(anyFailed
        ? 'Couldn\'t reach the NHD stream service — it may be temporarily down. Try again shortly, or draw manually.'
        : 'Click on or near a stream to auto-detect it');
      return;
    }
    // Add each layer directly to map (not via layerGroup) so click events work reliably.
    // Ordinary flowlines first (bottom), waterbody polygons next (the interactive
    // fallback), authoritative centerlines last (top) — see centerlineLayers above
    // for why that order is what makes a real centerline win over the polygon
    // without needing to detect/suppress anything on the polygon itself.
    layers.concat(wbLayers).concat(centerlineLayers).forEach(function(lyr) {
      lyr.addTo(map);
      reachAutoLayers.push(lyr);
    });
    setMapHint('Click a highlighted stream to select it');
  }).catch(function(err) {
    console.warn('[NHDPreview] fetch failed:', err);
    if (!reachAutoDetecting) return;
    setMapHint('Couldn\'t reach the NHD stream service — it may be temporarily down. Try again shortly, or draw manually.');
  });
}

// Derive a local reach polyline from a waterbody polygon near a click point. Shared by
// the initial auto-detect click (reachAutoClickFeature) AND "Add more stream" while
// extending a reach that came from a polygon in the first place (preTrimExtendClick) —
// wide rivers often have no flowlines in FeatureServer/50 at all (see below), so
// extending such a reach has to grow the SAME polygon-derived centerline rather than
// searching for real flowline segments that may not exist nearby.
// `opts.seedLL`, if given, is where the bank-walk anchors instead of `clickLL` — used
// by preTrimExtendClick to anchor the new segment at the EXISTING reach's endpoint
// rather than at the new click, so the extension is contiguous with the reach by
// construction instead of two independently-sampled windows that may not overlap.
// `clickLL` still drives edgeFallback() and small-ring windowing either way, since
// those exist to center on wherever the user is actually pointing.
// USGS 3DHP's Flowline layer carries a featuretype=5 "Waterbody Connector" — a real,
// pre-computed flowline segment that exists specifically to trace a path THROUGH a
// wide-river/lake polygon (for hydrologic network connectivity across the area
// feature). It's the authoritative version of exactly what deriveWbCenterlinePts()
// below tries to synthesize from the raw polygon boundary. Every prior fix to that
// synthesis (bank-pairing, arc-length bounding, small-ring handling) addressed a real
// failure mode, but each was a heuristic patched against one more real-world polygon
// shape; this sidesteps the whole class of problem by using USGS's own answer when
// one exists. Confirmed against real Klickitat River data: connector points sit
// almost exactly equidistant between the two nearest boundary points (e.g. 23m/23m,
// 18m/28m) — genuinely centered, not synthesized.
//
// Individual connector segments are short and need chaining into one continuous path
// before they're usable as a reach — done via buildConnectedChains() (shared with
// the ordinary flowline network elsewhere), which already handles a confluence
// correctly: where more than one unused segment could continue a chain (the real
// continuation AND a short spur, or a second braid around an island), it scores
// candidates by how sharply they turn and takes the straightest one, and keeps a
// genuinely separate braid as its own chain rather than bridging across the gap
// between them. A separate, simpler single-purpose chainer used to live here with
// a much looser 100m snap tolerance — confirmed live that it could bridge across an
// island a real braid split, producing a reach that visibly cut across land the
// buildConnectedChains()-based path (correctly) would not.

// Fetch nearby Waterbody Connector flowlines, chain them, and window the chain down
// to the neighborhood of `clickLL`. Resolves to an array of L.latLng, or null if none
// exist nearby (the caller should fall back to deriveWbCenterlinePts's own synthesis).
// Window a wide-river connector/centerline chain down to the neighborhood of a
// click point, and sanity-check it. Shared by fetchWbConnectorCenterline() below
// (fetches connector data fresh, reactively, after a polygon click) and clicking
// a Waterbody Connector preview line directly in loadNHDPreview() (the chain is
// already in hand there — built once for the whole viewport via
// buildConnectedChains() — so no fetch is needed, just this same windowing).
function windowAndValidateWbChain(chainLL, clickLL, buf) {
  if (!chainLL || chainLL.length < 2) return null;
  var dists = chainLL.map(function(p){ return clickLL.distanceTo(p); });
  var closestIdx = 0, minD = dists[0];
  for (var i = 1; i < dists.length; i++) if (dists[i] < minD) { minD = dists[i]; closestIdx = i; }
  // The click has to actually be near this chain — otherwise it's connector data
  // for a different, unrelated part of the river system, not this stretch.
  if (minD > buf) return null;
  var lo = closestIdx, hi = closestIdx;
  while (lo > 0 && dists[lo - 1] < buf) lo--;
  while (hi < chainLL.length - 1 && dists[hi + 1] < buf) hi++;
  var windowed = chainLL.slice(lo, hi + 1);

  // A chained result can be real but a tiny, disconnected fragment of the network —
  // a dead-end stub with nothing else close enough (buildConnectedChains' snap
  // tolerance) to continue it either way. That's genuine data, but useless as a
  // reach: confirmed on a Yakima River backwater near Granger, WA, where the only
  // connector data near the click was an isolated 6-point, ~166m stub sitting in a
  // side pond — nowhere near the actual river the click was meant to select, even
  // though the click landed inside the SAME (correct, huge) river polygon. Treat a
  // suspiciously short result the same as "no connector data" so the caller falls
  // back to deriveWbCenterlinePts' ring-based synthesis, which works from the
  // polygon itself and isn't at the mercy of a gap in the connector network.
  var MIN_CONNECTOR_SPAN_M = 300;
  var spanM = 0;
  for (var wi = 0; wi < windowed.length - 1; wi++) spanM += windowed[wi].distanceTo(windowed[wi + 1]);
  if (spanM < MIN_CONNECTOR_SPAN_M) return null;

  // Verified on the Lower Deschutes River near Dry Canyon: USGS's own Waterbody
  // Connector data can contain sharp out-and-back spikes — a real channel
  // centerline doesn't fold back on itself within a few tens of meters, so a
  // near-180° turn between two short consecutive segments is a skeletonization
  // artifact, not real river shape. Comparing this exact case's connector output
  // against deriveWbCenterlinePts' own ring-based synthesis (bearing-checked below
  // against a genuinely clean result) confirmed the synthesized centerline stays
  // smooth where the connector data zigzags. Treat a reversal the same as "no
  // connector data" so the caller falls back to that synthesis rather than
  // trusting a jagged "authoritative" line — same principle as the span check
  // above, just for a different way connector data can be untrustworthy.
  var SHARP_REVERSAL_DEG = 150;
  for (var ri = 1; ri < windowed.length - 1; ri++) {
    var turn = bearingDiff(ptBearing(windowed[ri-1], windowed[ri]), ptBearing(windowed[ri], windowed[ri+1]));
    if (turn > SHARP_REVERSAL_DEG) return null;
  }

  return windowed;
}

// A quick, whole-chain version of windowAndValidateWbChain's quality checks (span
// + no sharp reversal), used before a Waterbody Connector chain is even drawn as
// a preview line or allowed to suppress a waterbody polygon's own clickability
// (see loadNHDPreview) — deliberately stricter than the windowed check, since
// there's no click yet to window around: reject the whole chain if ANY part of
// it looks untrustworthy, rather than risk drawing/relying on a line that would
// fail validation the moment someone actually clicks it.
function isWbChainTrustworthy(pts) {
  if (!pts || pts.length < 2) return false;
  var span = 0;
  for (var i = 1; i < pts.length; i++) span += pts[i-1].distanceTo(pts[i]);
  if (span < 300) return false;
  for (var i = 1; i < pts.length - 1; i++) {
    var turn = bearingDiff(ptBearing(pts[i-1], pts[i]), ptBearing(pts[i], pts[i+1]));
    if (turn > 150) return false;
  }
  return true;
}

function fetchWbConnectorCenterline(clickLL, bufM) {
  var buf = bufM || 3000;
  var toRad = function(d){ return d*Math.PI/180; };
  var R = 6378137;
  var x = R * toRad(clickLL.lng), y = R * Math.log(Math.tan(Math.PI/4 + toRad(clickLL.lat)/2));
  var envelope = (x-buf)+','+(y-buf)+','+(x+buf)+','+(y+buf);
  var url = 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer/50/query?' +
    'geometry='+encodeURIComponent(envelope)+
    '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects' +
    '&where=featuretype=5' +
    '&outFields=gnisidlabel,featuretype,mainstemid&returnGeometry=true&outSR=4326&f=json';
  return fetch(url).then(function(r){ return r.json(); }).then(function(data) {
    if (!data.features || !data.features.length) return null;
    // buildConnectedChains() (not chainWbConnectorSegments() — see its own
    // comment) is island/braid-aware: where a wide river splits, it keeps each
    // braid as its own chain rather than bridging across the gap between them.
    // chainWbConnectorSegments' looser 100m snap tolerance did exactly that
    // bridging — confirmed live: a polygon click produced a long reach that
    // visibly cut across islands, while clicking the (buildConnectedChains-based)
    // centerline preview at the same spot correctly stopped at the braid. Picking
    // whichever resulting chain passes closest to the click keeps this consistent
    // with fetchStreamChainNear()'s own selection.
    var chains = buildConnectedChains(data.features);
    if (!chains.length) return null;
    var best = null, bestD = Infinity;
    chains.forEach(function(ch) {
      var minD = Infinity;
      ch.pts.forEach(function(p) { var d = clickLL.distanceTo(p); if (d < minD) minD = d; });
      if (minD < bestD) { bestD = minD; best = ch; }
    });
    if (!best || bestD > buf) return null;
    return windowAndValidateWbChain(best.pts, clickLL, buf);
  }).catch(function() { return null; });
}

// Fetch ordinary + centerline NHD flowlines (featuretype 1,2,3,5 — streams, plus
// the wide-river "Artificial Path"/"Waterbody Connector" centerlines) around a
// click, stitch them into connected chains (buildConnectedChains already handles
// the branching network, not just a single line like chainWbConnectorSegments
// above), and return whichever chain actually reaches back to anchorLL (the
// reach's own nearest endpoint). Used by reachExtendClick()/preTrimExtendClick()
// to find what to append — replaces treating each fetched feature as an atomic,
// already-connected segment, which broke down once individual NHD edges got much
// shorter and more numerous (any featuretype-5 "Waterbody Connector" edge is
// often just a 2-point link between confluence nodes) — see trimChainToAnchor()
// for why that mattered.
//
// Selecting "whichever chain passes nearest the click" (with no regard for the
// anchor) picked the wrong chain on a real river with nearby tributaries/side
// channels: confirmed on the Klickitat River near the fish hatchery, where a
// short, disconnected side-channel chain passed 100m from the click while the
// actual mainstem chain (the one genuinely continuing from the reach's anchor,
// at 0m) sat 555m away — so the wrong one won and the real one was never even
// considered, always reporting "doesn't connect" regardless of the click. A
// chain has to reach the anchor to be a candidate at all; only among those does
// proximity to the click pick which one the user meant.
//
// A second problem surfaces even among anchor-connected candidates: at a
// confluence, a short tributary/side-channel chain can pass closer to the
// click than the actual river the reach is on — confirmed live near Old River
// Road/George Rogers Park, where a small creek joining the Willamette kept
// getting offered instead of the river itself. preferredMainstemId (the
// reach's own NHD mainstemid, captured when it was first selected — see
// acceptAutoReach()) is used to filter to matching-mainstem candidates first;
// proximity to the click only breaks ties within that preferred set. A
// tributary is still reachable — just by clicking directly on it — since
// showStreamExtendCandidates() still highlights (dimly) and allows clicking
// non-matching chains when nothing on the preferred mainstem connects.
function fetchStreamChainNear(clickLL, anchorLL, radius, preferredMainstemId) {
  var toRad = function(d){ return d*Math.PI/180; };
  var R = 6378137;
  var x = R*toRad(clickLL.lng), y = R*Math.log(Math.tan(Math.PI/4+toRad(clickLL.lat)/2));
  var envelope = (x-radius)+','+(y-radius)+','+(x+radius)+','+(y+radius);
  var url = 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer/50/query?' +
    'geometry='+encodeURIComponent(envelope)+
    '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects'+
    '&where=featuretype+IN+(1,2,3,5)&outFields=gnisidlabel,mainstemid'+
    '&returnGeometry=true&outSR=4326&f=json';
  return fetch(url).then(function(r){ return r.json(); }).then(function(data) {
    if (!data.features || !data.features.length) return null;
    var chains = buildConnectedChains(data.features);
    if (!chains.length) return null;
    // Same tolerance trimChainToAnchor() uses for its own connect check — a chain
    // that doesn't get at least this close to the anchor isn't a real candidate.
    var MAX_CONNECT_GAP_M = 500;
    var candidates = [];
    chains.forEach(function(ch) {
      var minToAnchor = Infinity, minToClick = Infinity;
      ch.pts.forEach(function(p) {
        var dA = anchorLL.distanceTo(p); if (dA < minToAnchor) minToAnchor = dA;
        var dC = clickLL.distanceTo(p); if (dC < minToClick) minToClick = dC;
      });
      if (minToAnchor > MAX_CONNECT_GAP_M) return;
      var mainstemId = (ch.features && ch.features[0] && ch.features[0].attributes.mainstemid) || null;
      candidates.push({ch: ch, minToClick: minToClick, mainstemId: mainstemId});
    });
    if (!candidates.length) return null;

    var pool = candidates;
    if (preferredMainstemId) {
      var onMainstem = candidates.filter(function(c) { return c.mainstemId === preferredMainstemId; });
      if (onMainstem.length) pool = onMainstem;
    }

    var best = null, bestD = Infinity;
    pool.forEach(function(c) { if (c.minToClick < bestD) { bestD = c.minToClick; best = c.ch; } });
    if (!best || bestD > radius) return null;
    return best.pts;
  }).catch(function() { return null; });
}

// Trim a stitched stream chain down to the run between an existing reach's
// nearest endpoint (the "anchor" — whichever end of the reach is closer to the
// click) and the click itself, so extending only ever appends what's actually
// between them instead of the whole fetched chain. Returns null if the chain
// doesn't genuinely reach back to the anchor within MAX_CONNECT_GAP_M — a real
// stitched chain should touch the anchor at ~0m (it's the same node the reach
// already ends on); a large gap means the click resolved to an unrelated,
// disconnected part of the network.
function trimChainToAnchor(existPts, chainLL, clickLL) {
  var reachStart = existPts[0], reachEnd = existPts[existPts.length - 1];
  var extendFromStart = reachStart.distanceTo(clickLL) < reachEnd.distanceTo(clickLL);
  var anchorLL = extendFromStart ? reachStart : reachEnd;

  var anchorIdx = 0, minA = Infinity, clickIdx = 0, minC = Infinity;
  for (var i = 0; i < chainLL.length; i++) {
    var dA = chainLL[i].distanceTo(anchorLL); if (dA < minA) { minA = dA; anchorIdx = i; }
    var dC = chainLL[i].distanceTo(clickLL); if (dC < minC) { minC = dC; clickIdx = i; }
  }
  var segment = anchorIdx <= clickIdx ? chainLL.slice(anchorIdx, clickIdx + 1) : chainLL.slice(clickIdx, anchorIdx + 1).slice().reverse();

  var MAX_CONNECT_GAP_M = 500;
  if (segment.length < 2 || segment[0].distanceTo(anchorLL) > MAX_CONNECT_GAP_M) return null;

  var newSegmentOnly = segment.slice(1);

  // Reject a "new" segment that folds back onto ground the reach already covers
  // NEAR THE ANCHOR — showStreamExtendCandidates() highlights the whole nearby
  // network, including whatever chain the reach itself was originally built
  // from, and a click that lands on the already-included stretch right next to
  // the anchor (rather than beyond the reach's real end) resolves
  // anchorIdx/clickIdx to two points on that SAME already-selected run,
  // producing a near-zero "extension" that's actually just re-tracing part of
  // the reach backward. Confirmed live: clicking mid-way along a highlighted
  // candidate that was the reach's own source chain produced a 2-point "new"
  // segment whose points were already in existPts.
  //
  // Only check existPts near the anchor end (not the whole reach): a real,
  // winding creek can legitimately pass close to its own earlier/later points
  // elsewhere along its length without actually retracing anything — confirmed
  // live on a long, meandering stitched chain, where comparing against the
  // FULL existing reach produced false-positive rejections tens of points away
  // from the anchor, geometrically close only because the creek curves back
  // near itself, not because anything was really being re-added.
  // Tolerance is deliberately tight (not the ~20m used elsewhere for "is this
  // the same real-world point") — the original bug case was an exact/near-0m
  // duplicate (the click resolved to the reach's own already-included chain),
  // whereas a real creek can have a tight bend where the reach's approach to
  // the anchor and the new segment's initial departure from it pass within a
  // a few meters of each other without actually being the same ground.
  // Confirmed live: a genuine, correct 90-point extension around such a bend
  // had 3 points 6.7-19m from the reach's own last few points and was
  // incorrectly rejected at the old 20m tolerance.
  var ANCHOR_NEIGHBORHOOD = 10;
  var nearbyExisting = extendFromStart ? existPts.slice(0, ANCHOR_NEIGHBORHOOD) : existPts.slice(-ANCHOR_NEIGHBORHOOD);
  var OVERLAP_TOLERANCE_M = 5;
  var overlapsExisting = newSegmentOnly.some(function(p) {
    return nearbyExisting.some(function(ep) { return ep !== anchorLL && ep.distanceTo(p) < OVERLAP_TOLERANCE_M; });
  });
  if (overlapsExisting) return null;

  var combinedPts = extendFromStart
    ? newSegmentOnly.slice().reverse().concat(existPts)
    : existPts.concat(newSegmentOnly);
  return { combinedPts: combinedPts, newSegmentOnly: newSegmentOnly, extendFromStart: extendFromStart };
}

// Find what a click should append to an existing reach, preferring the
// reach's own mainstem when that's known but never letting it block an
// otherwise-valid extension. Shared by reachExtendClick() and
// preTrimExtendClick()'s generic branch.
//
// A plain river confluence (see fetchStreamChainNear()) genuinely needs the
// mainstem preference — without it, a short tributary chain can win purely on
// proximity to the click. But an ORDINARY creek's own NHD segments aren't
// necessarily all tagged with the exact same mainstemid along their whole
// length either (confirmed live on Fanno Creek: the reach's own captured
// mainstemid matched only a 15-point fragment of a 246-point chain that
// otherwise connected cleanly) — so requiring the preferred mainstem
// unconditionally rejected a perfectly good, connected extension. Try the
// preferred search first; only fall back to the unfiltered one if that
// didn't actually yield a valid, connecting trim.
function findExtendMatch(clickLL, anchorLL, radius, existPts, preferredMainstemId) {
  return fetchStreamChainNear(clickLL, anchorLL, radius, preferredMainstemId).then(function(chainLL) {
    var trimmed = chainLL ? trimChainToAnchor(existPts, chainLL, clickLL) : null;
    if (trimmed || !preferredMainstemId) return trimmed;
    return fetchStreamChainNear(clickLL, anchorLL, radius, null).then(function(fallbackChainLL) {
      return fallbackChainLL ? trimChainToAnchor(existPts, fallbackChainLL, clickLL) : null;
    });
  });
}

// Highlight nearby NHD flowlines (ordinary streams + centerlines) across the
// current map view so there's something visible to click when extending a
// reach — mirrors loadNHDPreview()'s network highlighting, just scoped to the
// current view instead of running a fresh auto-detect. Without this, "Add more
// stream"/"Extend reach" only set a hint and drew nothing — reported live as
// "no segments of stream displayed to add, it just shows the originally
// selected reach": the user hadn't clicked yet at all, they expected the
// network to light up first, the same way auto-detect's own selection step
// does, before ever clicking. Whatever the user clicks still goes through
// clickHandler (reachExtendClick/preTrimExtendClick), which independently
// re-derives the connecting chain from the click point — these lines are
// purely a visual aid, not the actual candidate data.
function showStreamExtendCandidates(clickHandler) {
  var zoom = map.getZoom();
  if (zoom < 11) {
    setMapHint('Zoom in to level 11+ (currently '+zoom+') to see nearby streams to extend onto');
    return;
  }
  var bounds = map.getBounds();
  var toRad = function(d){ return d*Math.PI/180; };
  var R = 6378137;
  var toMerc = function(lat, lng) { return [R*toRad(lng), R*Math.log(Math.tan(Math.PI/4+toRad(lat)/2))]; };
  var sw = toMerc(bounds.getSouth(), bounds.getWest());
  var ne = toMerc(bounds.getNorth(), bounds.getEast());
  var env = sw[0]+','+sw[1]+','+ne[0]+','+ne[1];
  var url = 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer/50/query?' +
    'geometry='+encodeURIComponent(env)+
    '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects'+
    '&where=featuretype+IN+(1,2,3,5)&outFields=gnisidlabel,mainstemid'+
    '&returnGeometry=true&outSR=4326&f=json';
  var we = getActiveWE();
  var preferredMainstemId = (we && we.ppData['reach_len'] && we.ppData['reach_len']._mainstemId) || null;
  fetch(url).then(function(r){ return r.json(); }).then(function(data) {
    // Extend may have been cancelled (or the append already confirmed) while
    // this was in flight — don't draw a highlight the user can no longer act on.
    if (!preReachExtend && !reachExtending) return;
    if (!data.features || !data.features.length) return;
    data.features.forEach(function(feat) {
      if (!feat.geometry || !feat.geometry.paths) return;
      // A confluence can put a small tributary/side-channel right next to the
      // reach's own river — dim (but still show and still allow clicking) any
      // segment that isn't on the reach's own mainstem, so the intended river
      // reads as the obvious thing to click and an offshoot only gets picked
      // when the user deliberately clicks it.
      var onMainstem = !preferredMainstemId || feat.attributes.mainstemid === preferredMainstemId;
      feat.geometry.paths.forEach(function(path) {
        var pts = path.map(function(c){ return L.latLng(c[1], c[0]); });
        var lyr = L.polyline(pts, {color:'#4a8abf', weight: onMainstem?3:2, opacity: onMainstem?0.6:0.25, interactive:false});
        lyr.addTo(map);
        reachAutoLayers.push(lyr);
        // Invisible, much wider companion carries the actual hover/click — the
        // thin visible line above is too precise a target to click reliably.
        var hitLyr = L.polyline(pts, {weight:20, opacity:0.001, interactive:true});
        hitLyr.bindTooltip(feat.attributes.gnisidlabel || 'Click to append', {sticky:true});
        hitLyr.on('click', function(e) { L.DomEvent.stop(e); clickHandler(e.latlng); });
        hitLyr.addTo(map);
        reachAutoLayers.push(hitLyr);
      });
    });
  }).catch(function() {});
}

// `opts.radius`, if given, overrides the default 3km search radius — used the same
// way, sized to comfortably span the gap being extended across.
function deriveWbCenterlinePts(wbGeometry, clickLL, opts) {
  var ring = wbGeometry.rings[0];
  var RADIUS_M = (opts && opts.radius) || 3000;
  var seedLL = (opts && opts.seedLL) || clickLL;
  var n = ring.length;
  var ringLL = ring.map(function(c) { return L.latLng(c[1], c[0]); });

  // Always-safe fallback: the nearest bank's boundary vertices verbatim (this is the
  // pre-centerline behavior — it hugs an edge, but it's guaranteed to stay on the
  // river). Used whenever the centerline math below can't be trusted for this polygon.
  function edgeFallback() {
    var inRadius = ringLL.map(function(p) { return clickLL.distanceTo(p) < RADIUS_M; });
    var bestStart = 0, bestLen = 0, curStart = -1, curLen = 0;
    var doubled = inRadius.concat(inRadius);
    for (var i = 0; i < doubled.length; i++) {
      if (doubled[i]) {
        if (curStart < 0) { curStart = i % n; curLen = 1; } else { curLen++; }
        if (curLen > bestLen && curLen <= n) { bestLen = curLen; bestStart = curStart; }
      } else { curStart = -1; curLen = 0; }
    }
    var pts;
    if (bestLen >= 2) {
      pts = [];
      for (var j = 0; j < bestLen; j++) pts.push(ringLL[(bestStart + j) % n]);
    } else {
      var withDist = ringLL.map(function(p, idx) { return {idx: idx, d: clickLL.distanceTo(p)}; });
      withDist.sort(function(a,b){return a.d-b.d;});
      pts = withDist.slice(0, 20).sort(function(a,b){return a.idx-b.idx;}).map(function(x){ return ringLL[x.idx]; });
    }
    if (pts.length > 4) {
      var startPt = pts[0];
      var minReturnDist = Infinity, turnIdx = pts.length;
      var quarter = Math.floor(pts.length / 4);
      for (var ti = quarter * 2; ti < pts.length; ti++) {
        var dReturn = startPt.distanceTo(pts[ti]);
        if (dReturn < minReturnDist) { minReturnDist = dReturn; turnIdx = ti; }
      }
      if (minReturnDist < 500 && turnIdx < pts.length - 2) pts = pts.slice(0, turnIdx + 1);
    }
    return pts;
  }

  // Identify the two local banks near the click and splice them into a small local
  // ring (the far bank reversed, so it reads like an ordinary "there and back"
  // polygon), then hand THAT to polygonCenterline() — used for large/regional rings,
  // where the click's neighborhood is a small fraction of the whole ring.
  //
  // Previous approach: mark every ring vertex within RADIUS_M of the click, find
  // contiguous runs of marked vertices, take the two longest as bank1/bank2. That
  // breaks constantly on a real meandering creek: a nearby loop elsewhere on the
  // river can contribute its own "near" run (so "top 2 by length" grabs an unrelated
  // bend instead of the true opposite bank), and a narrow local channel can merge
  // both true banks into a single run with no gap at all. Measured against real
  // Shitike Creek geometry, that produced a good centerline only ~23% of the time —
  // the rest silently fell back to edgeFallback() (hugging one raw edge, which is
  // literally the pre-centerline bug this whole file exists to fix).
  //
  // This version anchors on the single ring vertex closest to the click (unambiguous
  // — it's on whichever bank the click is nearest to) and walks outward along the
  // RING ITSELF, bounding each bank by how far you've walked (arc length along the
  // ring), not by raw distance back to the click. Raw-distance bounding is what let a
  // walk "leak" across to an unrelated nearby loop — arc length along the ring only
  // ever increases, so a walk can't jump to a spatially-close-but-topologically-far
  // stretch no matter how tightly the river doubles back nearby. The opposite bank's
  // seed is then the nearest ring vertex to the first seed that ISN'T part of bank1,
  // walked the same way (excluding bank1's own indices so it can't wrap back into
  // it). Verified against real Shitike Creek and Yakima River geometry: this reaches
  // a trustworthy centerline far more often than the run-based approach on both
  // (100% vs 23% on Shitike Creek; 74% vs 55% on Yakima), and never worse.
  //
  // One more bound is needed on top of RADIUS_M: for a genuinely small feature (a
  // short side-channel around an island, say a few hundred meters long), RADIUS_M
  // alone lets a single walk consume the WHOLE ring in both directions before it
  // ever hits the 3km cap — bank1's walk eats every vertex, so there's nothing left
  // to seed an opposite bank from, and the result silently falls back to
  // edgeFallback() (hugging one raw edge — confirmed live on a ~3.6km-perimeter
  // Klickitat River side-channel polygon). Capping the walk to a fraction of the
  // ring's OWN total perimeter guarantees room remains for the far side regardless
  // of how small the feature is; for a real multi-km river ring this cap is far
  // larger than RADIUS_M and never binds.
  function buildLocalCenterline() {
    var ringPerimeterM = 0;
    for (var pi = 0; pi < n; pi++) { ringPerimeterM += ringLL[pi].distanceTo(ringLL[(pi+1) % n]); }
    var walkRadius = Math.min(RADIUS_M, ringPerimeterM * 0.4);

    var dists = ringLL.map(function(p) { return seedLL.distanceTo(p); });
    var seedIdx = 0, minSeedD = dists[0];
    for (var si = 1; si < n; si++) if (dists[si] < minSeedD) { minSeedD = dists[si]; seedIdx = si; }

    // Walk outward from `start` in direction `dir` (+1/-1), stopping once cumulative
    // ring-following distance exceeds walkRadius or the next step would land on an
    // already-claimed index (so bank2's walk can't wrap back into bank1).
    function walkByArcLength(start, dir, exclude) {
      var out = [start];
      var idx = start, total = 0, steps = 0;
      while (steps < n) {
        var next = (idx + dir + n) % n;
        if (next === start) break;
        if (exclude && exclude.has(next)) break;
        total += ringLL[idx].distanceTo(ringLL[next]);
        if (total > walkRadius) break;
        out.push(next);
        idx = next;
        steps++;
      }
      return out;
    }

    var fwd1 = walkByArcLength(seedIdx, 1, null);
    var bwd1 = walkByArcLength(seedIdx, -1, null);
    var bank1Idx = bwd1.slice(1).reverse().concat(fwd1);
    if (bank1Idx.length < 2) return null;
    var bank1Set = new Set(bank1Idx);

    var seed2Idx = -1, minSeed2D = Infinity;
    for (var oi = 0; oi < n; oi++) {
      if (bank1Set.has(oi)) continue;
      var d2 = ringLL[seedIdx].distanceTo(ringLL[oi]);
      if (d2 < minSeed2D) { minSeed2D = d2; seed2Idx = oi; }
    }
    if (seed2Idx < 0) return null;

    var fwd2 = walkByArcLength(seed2Idx, 1, bank1Set);
    var bwd2 = walkByArcLength(seed2Idx, -1, bank1Set);
    var bank2Idx = bwd2.slice(1).reverse().concat(fwd2);
    if (bank2Idx.length < 2) return null;

    var bankA = bank1Idx.map(function(idx) { return ring[idx]; });
    var bankB = bank2Idx.map(function(idx) { return ring[idx]; });
    // Orient bankB opposite to bankA (a normal ring visits one bank forward and the
    // other backward) — try both and keep whichever lines the endpoints up.
    var aStart = L.latLng(bankA[0][1], bankA[0][0]), aEnd = L.latLng(bankA[bankA.length-1][1], bankA[bankA.length-1][0]);
    var bStart = L.latLng(bankB[0][1], bankB[0][0]), bEnd = L.latLng(bankB[bankB.length-1][1], bankB[bankB.length-1][0]);
    if (aStart.distanceTo(bStart) + aEnd.distanceTo(bEnd) < aStart.distanceTo(bEnd) + aEnd.distanceTo(bStart)) {
      bankB = bankB.slice().reverse();
    }
    var localRing = bankA.concat(bankB);
    localRing.push(localRing[0]);
    var centerline = polygonCenterline({rings: [localRing]});
    return centerline && centerline.length >= 2 && centerlineTrustworthy(centerline, localRing) ? centerline : null;
  }

  // A real centerline must stay inside the river footprint it was built from — if
  // bank-pairing went wrong (a tight oxbow, or a ring too complex for the axis-sort
  // heuristic), points fall outside it, and the result should be discarded.
  function centerlineTrustworthy(centerline, boundsRing) {
    var insideCount = centerline.filter(function(p) {
      return pointInRing(p.lat, p.lng, boundsRing);
    }).length;
    return insideCount / centerline.length >= 0.8;
  }

  // Used to branch small-vs-large rings by diagonal size, calling polygonCenterline()
  // on the whole ring directly for a "small" one. That's what was actually hugging
  // one edge on the Klickitat River case above -- a real single-segment feature
  // (ring diagonal well under the old 8km threshold) fed whole into
  // polygonCenterline(), whose own internal axis-sort bank-split has no ring-size
  // safeguard and produced an unbalanced split for this feature's shape. The
  // seed-anchored walk above (with its own perimeter-fraction cap) handles small
  // rings correctly on its own -- it just walks close to the whole ring when the
  // ring is short -- so there's no reason to keep a separate, less-robust path for
  // them; one approach for every ring size, verified above on both ends of the
  // scale (a few-hundred-vertex local feature up to a ~15,000-vertex multi-tributary
  // system).
  var localPts = buildLocalCenterline();
  if (!localPts) localPts = edgeFallback();
  return localPts;
}

// Called when user clicks directly on a previewed NHD feature
function reachAutoClickFeature(feat, latlng) {
  clearNHDPreview();
  var we = getActiveWE(); if (!we) return;

  // If this is a waterbody polygon synthetic feature: most wide rivers have no
  // ordinary flowline running through them (that's the whole reason this polygon
  // path exists), but USGS still often provides a real "Waterbody Connector"
  // flowline for exactly this case — an authoritative, pre-computed path through the
  // polygon, not something synthesized from its boundary. Try that first; only fall
  // back to deriving our own centerline from the raw polygon if none exists nearby.
  if (feat._wbGeometry) {
    clearReachAutoLayers();
    var clickLL = L.latLng(latlng.lat, latlng.lng);
    setMapHint('Looking for a mapped stream centerline...');
    fetchWbConnectorCenterline(clickLL).then(function(connectorPts) {
      var localPts = connectorPts || deriveWbCenterlinePts(feat._wbGeometry, clickLL);

      reachAutoDetecting = false;
      if (!we.ppData['reach_len']) we.ppData['reach_len'] = {};
      we.ppData['reach_len']._autoDetecting = false;
      // Stash the source polygon so "Add more stream" can grow the SAME centerline
      // later (falling back to it the same way) if it also finds no connector data
      // near the extension point.
      we.ppData['reach_len']._wbGeometry = feat._wbGeometry;
      document.getElementById('mapwrap').classList.remove('drawing');
      setMapHint('');
      setTimeout(function(){ enterPreTrimStep(localPts, false); }, 50);
    });
    return;
  }

  setMapHint('Querying USGS NHD streams...');
  var toRad = function(d){ return d*Math.PI/180; };
  var R = 6378137;
  var x = R * toRad(latlng.lng);
  var y = R * Math.log(Math.tan(Math.PI/4 + toRad(latlng.lat)/2));
  var buf = 3000;
  var envelope = (x-buf)+','+(y-buf)+','+(x+buf)+','+(y+buf);

  // featuretype 5 ("Waterbody Connector") included alongside ordinary streams and
  // the type-3 "Artificial Path" — some wide rivers (e.g. the Willamette near a
  // creek confluence) have no continuous type-1/3 representation of their own
  // through this exact stretch, only fragmented type-5 pieces, so leaving it out
  // meant the river could never even be a candidate here, guaranteeing the
  // click resolved to whatever named tributary happened to have a longer, more
  // complete ordinary flowline nearby instead. See the "prefer major type" bias
  // below for how this is weighted against ordinary streams.
  var url = 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer/50/query?' +
    'geometry='+encodeURIComponent(envelope)+
    '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects' +
    '&where=featuretype+IN+(1,2,3,5)' +
    '&outFields=gnisidlabel,featuretype,mainstemid&returnGeometry=true&outSR=4326&f=json';

  fetch(url).then(function(r){ return r.json(); }).then(function(data) {
    clearReachAutoLayers();
    var clickedInResults = data.features && data.features.some(function(f) {
      return f.attributes.gnisidlabel === feat.attributes.gnisidlabel &&
             f.attributes.featuretype === feat.attributes.featuretype;
    });
    if (data.features && !clickedInResults) {
      data.features.unshift(feat);
    }
    if (data.features) {
      data.features.forEach(function(f) { f._clickOverride = false; });
    }
    feat._clickOverride = true;
    processAutoDetectResults(we, data, latlng, envelope, feat.attributes.gnisidlabel || '');
  }).catch(function(err) {
    console.error('reachAutoClickFeature error:', err);
    setMapHint('Error — try clicking again or draw manually.');
  });
}

function cancelReachAutoDetect() {
  reachAutoDetecting = false;
  clearNHDPreview();
  clearReachAutoLayers();
  var we = getActiveWE();
  if (we && we.ppData['reach_len']) {
    we.ppData['reach_len']._autoDetecting = false;
    we.ppData['reach_len']._autoResults = null;
  }
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  renderPMRow(m);
}

function clearReachAutoLayers() {
  reachAutoLayers.forEach(function(l){ map.removeLayer(l); });
  reachAutoLayers = [];
}

// ── Wetland auto-detect (National Wetlands Inventory) ─────────────────────
// Mirrors the NHD reach auto-detect pattern above (envelope query against a
// USGS/USFWS ArcGIS FeatureServer -> clickable preview layers -> accept into the
// app's data model) but wetlands are plain closed polygons, so there's no
// centerline/trim step — a clicked ring is committed to the pp_wetland
// multi-entry list directly, the same way a hand-drawn one would be.
var wetlandAutoDetecting = false;
var wetlandAutoLayers = []; // temp highlight layers for detected wetland candidates

// USGS NAIP imagery-year lookup — queries the USGS NAIP Plus catalog (The National
// Map) for whatever source image covers the current map center, and shows its real
// acquisition year in the bottom-right control. Only relevant while the USGS NAIP
// basemap is selected; hidden otherwise. NAIP is refreshed per state every 2-3
// years and this service keeps just the latest vintage per area (not a historical
// archive), so this is a single "as of" year, not a pickable range.
var naipYearReqSeq = 0;
function updateNaipYearDisplay() {
  var div = document.getElementById('naip-year-display');
  if (!div) return;
  if (activeBasemap !== 'USGS NAIP') { div.style.display = 'none'; return; }
  div.style.display = 'block';
  div.textContent = 'USGS NAIP imagery: loading…';
  var seq = ++naipYearReqSeq;
  var center = map.getCenter();
  var url = 'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/query?' +
    'geometry=' + encodeURIComponent(center.lng + ',' + center.lat) +
    '&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects' +
    '&where=' + encodeURIComponent('Year IS NOT NULL') +
    '&outFields=Year&returnGeometry=false&f=json';
  fetch(url).then(function(r){ return r.json(); }).then(function(data) {
    if (seq !== naipYearReqSeq) return; // a newer request superseded this one
    var years = (data.features || []).map(function(f){ return f.attributes.Year; }).filter(function(y){ return y; });
    if (!years.length) { div.textContent = 'USGS NAIP imagery: no coverage here'; return; }
    var minY = Math.min.apply(null, years), maxY = Math.max.apply(null, years);
    div.textContent = 'USGS NAIP imagery: ' + (minY === maxY ? minY : minY + '–' + maxY);
  }).catch(function() {
    if (seq !== naipYearReqSeq) return;
    div.textContent = 'USGS NAIP imagery: unavailable';
  });
}

function clearWetlandAutoLayers() {
  wetlandAutoLayers.forEach(function(l){ map.removeLayer(l); });
  wetlandAutoLayers = [];
}

function startWetlandAutoDetect() {
  var we = getActiveWE(); if (!we) return;
  // Cancel any in-progress manual polygon draw first (e.g. from "+ Add Wetland area") —
  // otherwise both modes stay active at once and the user gets stuck with no way to
  // finish either one.
  if (sowDrawing) {
    sowDrawing = null; drawPts = []; clearPreview();
    document.getElementById('mapwrap').classList.remove('drawing');
    document.querySelectorAll('.draw-btn').forEach(function(b){b.classList.remove('active');});
  }
  wetlandAutoDetecting = true;
  if (wizardMode) renderWizardStep();
  loadWetlandPreview();
}

function cancelWetlandAutoDetect() {
  wetlandAutoDetecting = false;
  clearWetlandAutoLayers();
  setMapHint('');
  if (wizardMode) renderWizardStep();
}

function loadWetlandPreview() {
  clearWetlandAutoLayers();
  var zoom = map.getZoom();
  // Same rationale as the NHD preview: below this zoom the envelope is too large
  // and the service returns too many (or zero, once past its record cap) features.
  if (zoom < 11) {
    setMapHint('Zoom in to level 11+ (currently '+zoom+'), then click Auto-detect again');
    if (wizardMode) wizardRefreshIfActive();
    return;
  }
  var bounds = map.getBounds();
  var toRad = function(d){ return d*Math.PI/180; };
  var R = 6378137;
  var toMerc = function(lat, lng) {
    return [R*toRad(lng), R*Math.log(Math.tan(Math.PI/4+toRad(lat)/2))];
  };
  var sw = toMerc(bounds.getSouth(), bounds.getWest());
  var ne = toMerc(bounds.getNorth(), bounds.getEast());
  var env = sw[0]+','+sw[1]+','+ne[0]+','+ne[1];

  // Field names: this service used to require fully-qualified names
  // ("Wetlands.FIELD") in outFields, but now rejects them — any query whose
  // outFields is qualified returns {"error":{"code":400}}, which silently broke
  // auto-detect (checked against the live service 2026-12-04). Bare names work
  // in both outFields and where. Attributes are read under either key below in
  // case the service flips back.
  // Riverine features are the stream/river channel itself, not a pre-project
  // wetland area to preserve — exclude them so only actual wetlands show up here.
  var url = 'https://fwspublicservices.wim.usgs.gov/wetlandsmapservice/rest/services/Wetlands/MapServer/0/query?' +
    'geometry='+encodeURIComponent(env)+
    '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects' +
    '&outFields='+encodeURIComponent('WETLAND_TYPE,ACRES')+
    '&where='+encodeURIComponent("WETLAND_TYPE <> 'Riverine'")+
    '&returnGeometry=true&outSR=4326&f=json';

  var seq = ++nwiReqSeq;
  var stillWanted = function(){ return seq === nwiReqSeq && wetlandAutoDetecting; };
  setMapHint('Loading NWI wetlands...');
  fetchNwiWithRetry(url, stillWanted, function(attempt, max) {
    setMapHint('NWI wetlands service is busy — retrying (' + attempt + ' of ' + max + ')...');
  }).then(function(data) {
    if (!stillWanted()) return; // cancelled, or a newer Auto-detect superseded this one
    if (data.error || !data.features || !data.features.length) {
      setMapHint(data.error ? 'NWI service returned an error — try a smaller area, try again shortly, or draw manually' : 'No mapped wetlands found in this view');
      if (wizardMode) wizardRefreshIfActive();
      return;
    }
    data.features.forEach(function(feat) {
      if (!feat.geometry || !feat.geometry.rings || !feat.geometry.rings.length) return;
      var parts = nwiRingsToParts(feat.geometry.rings);
      if (!parts.length) return;
      var attrs = feat.attributes || {};
      var typeLabel = attrs.WETLAND_TYPE || attrs['Wetlands.WETLAND_TYPE'] || 'Wetland';
      var acVal = attrs.ACRES != null ? attrs.ACRES : attrs['Wetlands.ACRES'];
      var tip = typeLabel + (acVal ? ' ('+acVal.toFixed(2)+' ac, NWI)' : '') + ' — click to add';
      // One clickable candidate per outer part (holes ride along inside it), so a
      // multipart NWI feature becomes several separately addable wetland areas —
      // the same one-ring-per-item shape the rest of the pp_wetland model expects.
      parts.forEach(function(part) {
        var lyr = L.polygon([part.outer].concat(part.holes), {
          color:'#2a7a5c', weight:2, opacity:0.85, fillColor:'#2a7a5c', fillOpacity:0.3, interactive:true
        }).bindTooltip(tip, {sticky:true});
        lyr.on('click', function(e) {
          L.DomEvent.stop(e);
          if (!wetlandAutoDetecting) return;
          wetlandAutoClickFeature(part, lyr);
        });
        lyr.addTo(map);
        wetlandAutoLayers.push(lyr);
      });
    });
    // The service caps a query at maxRecordCount (500) and flags the cut with
    // exceededTransferLimit — without saying so here, a busy view (lots of small
    // ponds/emergent patches, common at zoom 11-12) silently shows a partial set
    // and the wetland the user is looking for may just not be there.
    var truncated = !!data.exceededTransferLimit;
    setMapHint(!wetlandAutoLayers.length ? 'No mapped wetlands found in this view'
      : truncated ? 'Showing the first ' + data.features.length + ' mapped wetlands only — zoom in, then click Auto-detect again to see the rest'
      : 'Click a highlighted wetland to add it');
    if (wizardMode) wizardRefreshIfActive();
  }).catch(function(err) {
    console.warn('[NWI] fetch failed:', err);
    if (!stillWanted()) return;
    // A blocked/rejected fetch (network error, CORS, or the service itself down) all
    // surface identically as a generic TypeError here — the browser hides the actual
    // status once a response is blocked, so we can't say more specifically what failed.
    setMapHint('Couldn\'t reach the NWI wetlands service — it may be temporarily down. Try again shortly, or draw manually.');
    if (wizardMode) wizardRefreshIfActive();
  });
}

// The NWI service sheds load: on 2026-12-04 roughly a third of identical
// queries (sometimes 7 in 8 during a burst) came back as an instant 503 with no
// CORS header, which the browser reports as a bare TypeError — so one try was
// enough to make Auto-detect look broken. The 503s are fast and clear up within
// a few seconds, so retry with a short linear backoff before giving up.
// Retries: network/CORS errors, HTTP 429/5xx, and Esri error bodies with
// code >= 500. A 4xx error body (a bad query) is returned as-is — retrying
// can't fix it.
var nwiReqSeq = 0;
var NWI_MAX_ATTEMPTS = 8; // ~28s of backoff in all — one live test needed 6 tries
function fetchNwiWithRetry(url, stillWanted, onRetry) {
  var attempt = 1;
  function once() {
    return fetch(url).then(function(r) {
      if (r.status === 429 || r.status >= 500) throw new Error('NWI service returned HTTP ' + r.status);
      if (!r.ok) { var e = new Error('NWI service returned HTTP ' + r.status); e.noRetry = true; throw e; }
      return r.json();
    }).then(function(data) {
      if (data && data.error && data.error.code >= 500) throw new Error('NWI service error ' + data.error.code);
      return data;
    }).catch(function(err) {
      if (err.noRetry || attempt >= NWI_MAX_ATTEMPTS || !stillWanted()) throw err;
      attempt++;
      onRetry(attempt, NWI_MAX_ATTEMPTS);
      return new Promise(function(res){ setTimeout(res, 1000 * (attempt - 1)); }).then(function() {
        if (!stillWanted()) throw err;
        return once();
      });
    });
  }
  return once();
}

// NWI (Esri JSON) polygons are a flat list of rings: exterior rings run clockwise,
// interior holes (islands/upland inside the wetland) counter-clockwise, and one
// feature can have several exteriors. Using only rings[0] filled every island in
// as wetland — one feature near the Klickitat had ~200 of them. Group each hole
// under the exterior that contains it. Returns [{outer:[LatLng], holes:[[LatLng]]}].
function nwiRingsToParts(rings) {
  var outers = [], holes = [];
  rings.forEach(function(r) {
    if (!r || r.length < 4) return; // closed ring: 3 distinct pts + repeat of first
    var signed = 0;
    for (var i = 0; i < r.length - 1; i++) signed += r[i][0]*r[i+1][1] - r[i+1][0]*r[i][1];
    var pts = r.map(function(c){ return L.latLng(c[1], c[0]); });
    (signed < 0 ? outers : holes).push(pts); // < 0 = clockwise in lng/lat = exterior
  });
  var parts = outers.map(function(o){ return {outer: o, holes: []}; });
  holes.forEach(function(h) {
    var owner = parts.filter(function(p){ return ptInsidePoly(h[0], p.outer); })
      // nested parts (a wetland on an island in a lake): the smallest container owns it
      .sort(function(a, b){ return geoAreaM2(a.outer) - geoAreaM2(b.outer); })[0];
    if (owner) owner.holes.push(h);
  });
  return parts;
}

// Accept one clicked NWI candidate ring directly into the pp_wetland multi-entry
// list (same shape finishSOWDraw() produces for a hand-drawn polygon), then
// remove just that candidate from the preview so it can't be double-added —
// detecting mode stays on so the user can keep clicking more in the same view.
function wetlandAutoClickFeature(part, previewLyr) {
  var we = getActiveWE(); if (!we) return;
  var pts = clipPtsToPerimeter(we, part.outer, 'polygon');
  if (!pts || pts.length < 3) { setMapHint('That wetland falls outside the project boundary'); return; }
  // Keep only the part of each hole that's still inside the (possibly clipped)
  // outline — a hole the project boundary cut through becomes just its inside piece.
  var holes = [];
  part.holes.forEach(function(h) {
    if (h.every(function(p){ return ptOnOrInsidePoly(p, pts); })) { holes.push(h); return; }
    if (!h.some(function(p){ return ptInsidePoly(p, pts); })) return;
    (clipConcave(h, pts) || []).forEach(function(piece){ if (piece && piece.length >= 3) holes.push(piece); });
  });

  if (!we.fpMulti) we.fpMulti = {grade:[], road:[], berm:[], revet:[], tailings:[], wood:[], pp_wetland:[], fp_wetland_enhance:[]};
  if (!we.fpMulti['pp_wetland']) we.fpMulti['pp_wetland'] = [];
  var n = we.fpMulti['pp_wetland'].length + 1;
  var id = 'fp-pp_wetland-' + Date.now();
  we.fpMulti['pp_wetland'].push({id: id, vol: ''});

  // pp_wetland is pre-project — matches the dash finishSOWDraw() now applies
  // to a hand-drawn one of these, so auto-detected and hand-drawn wetlands
  // look the same regardless of which path created them.
  var col = WETLAND_COLOR.existing;
  var layer = L.polygon([pts].concat(holes), {color:col, fillColor:col, fillOpacity:.2, weight:2, dashArray:PRE_PROJECT_DASH, interactive:true})
    .bindTooltip('Wetland area ' + n).addTo(map);
  var valueM = polyNetAreaM2(layer, pts), acres = valueM * 0.000247105;
  we.sowLayers[id] = {layer:layer, valueM:valueM, acres:acres, geo:'polygon', label:'Wetland area', _pts:null};
  we.sowLayers[id]._labelMarker = addFPMultiLabelMarker(layer, n, col);
  refreshWetlandWork(we);

  if (previewLyr) {
    map.removeLayer(previewLyr);
    wetlandAutoLayers = wetlandAutoLayers.filter(function(l){ return l !== previewLyr; });
  }
  updateSOWCalcs();
  renderLegend();
  if (wizardMode) { renderWizardStep(); wizardRefreshIfActive(); }
}

function reachAutoClick(latlng) {
  var we = getActiveWE(); if (!we) return;
  // If the NHD preview is loaded, the user clicked empty space — reload preview for new view
  if (nhdPreviewData) {
    loadNHDPreview();
    return;
  }
  clearNHDPreview();
  setMapHint('Querying USGS NHD streams...');

  // Convert click to Web Mercator
  var toRad = function(d){ return d * Math.PI / 180; };
  var R = 6378137;
  var x = R * toRad(latlng.lng);
  var y = R * Math.log(Math.tan(Math.PI/4 + toRad(latlng.lat)/2));
  var buf = 3000; // ~3km to catch centerlines through wide river polygons
  var envelope = (x-buf)+','+(y-buf)+','+(x+buf)+','+(y+buf);

  var baseUrl = 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer/50/query?';

  var url = baseUrl +
    'geometry='+encodeURIComponent(envelope)+
    '&geometryType=esriGeometryEnvelope'+
    '&inSR=102100'+
    '&spatialRel=esriSpatialRelIntersects'+
    '&where=featuretype+IN+(1,2,3)'+   // Channel Line, Canal, Artificial Path (through wide rivers)
    '&outFields=gnisidlabel,featuretype,mainstemid'+
    '&returnGeometry=true'+
    '&outSR=4326'+
    '&f=json';

  // Query waterbody layer near the click point — if the user clicked inside (or near)
  // a wide river polygon, use that polygon's geometry to build a centerline. Layer 60
  // mixes rivers in with lakes/ponds/canals/oceans (featuretype 1/2/3/4 respectively —
  // confirmed via a distinct-values query against the live service); filter to rivers
  // only so a click inside a pond doesn't get treated as a wide-river reach.
  // Buffered (Intersects+distance), not exact containment (Within) — a click can miss
  // the true river ring by a couple hundred meters and still clearly mean the river:
  // the basemap tile's water rendering (and marsh/wetland fringe symbology right at a
  // bank) doesn't line up pixel-for-pixel with the authoritative Esri polygon.
  // Confirmed on a Klickitat click that landed ~240m from the ring, over the Fisher
  // Hill Wildlife Area wetland bordering the river: with exact containment wbName came
  // back empty, so the generic "nearest flowline vertex within 3km, any type" fallback
  // below picked an unrelated dry-land ditch instead — producing a reach that cut
  // straight across a road. 300m is generous enough to cover that miss while staying
  // far short of the 3km/8km flowline search radii, so it won't reach past the
  // river's own bank to a genuinely different, unrelated waterbody.
  var WB_POINT_BUFFER_M = 300;
  var wbPointUrl = 'https://3dhp.nationalmap.gov/arcgis/rest/services/usgs_3dhp_all/FeatureServer/60/query?' +
    'geometry='+encodeURIComponent(x+','+y)+
    '&geometryType=esriGeometryPoint&inSR=102100&spatialRel=esriSpatialRelIntersects' +
    '&distance='+WB_POINT_BUFFER_M+'&units=esriSRUnit_Meter' +
    '&where=featuretype=1' +
    '&outFields=gnisidlabel,featuretype,areasqkm&returnGeometry=true&outSR=4326&f=json';

  Promise.all([
    fetch(url).then(function(r){
      if(!r.ok) throw new Error('HTTP '+r.status);
      return r.json();
    }),
    fetch(wbPointUrl).then(function(r){ return r.json(); }).catch(function(){ return {features:[]}; })
  ]).then(function(results2) {
    var data = results2[0], wbData = results2[1];
    clearReachAutoLayers();

    // A click point can land inside more than one overlapping river polygon at once
    // (e.g. a small island/side-channel feature nested inside the main channel's much
    // larger polygon) — put the largest first so every wbData.features[0] read below
    // means "the river," not whichever one the service happened to list first.
    if (wbData.features && wbData.features.length > 1) {
      wbData.features.sort(function(a, b) { return (b.attributes.areasqkm || 0) - (a.attributes.areasqkm || 0); });
    }

    // Found a wide-river polygon at (or near) the click — hand off to
    // reachAutoClickFeature's wbGeometry branch, which tries the real USGS Waterbody
    // Connector flowline first and only falls back to its own bank-pairing synthesis
    // (see fetchWbConnectorCenterline / deriveWbCenterlinePts). That's the same
    // connector-preferring logic "Try different stream" already gets; routing the
    // very first click through it too (instead of the generic nearest-flowline-vertex
    // search below) matters most exactly when it's needed most — many real river
    // polygons (including the one this fix was verified against) have no GNIS name,
    // so the old wbName-driven filtering silently no-op'd for them even when the
    // point-in/near-polygon lookup above succeeded.
    if (wbData.features && wbData.features.length && wbData.features[0].attributes.featuretype === 1 && wbData.features[0].geometry) {
      var wbHit = wbData.features[0];
      var synthFeat = {
        attributes: {gnisidlabel: wbHit.attributes.gnisidlabel || 'River', featuretype: 1, mainstemid: ''},
        geometry: wbHit.geometry,
        _clickOverride: true,
        _wbGeometry: wbHit.geometry
      };
      reachAutoClickFeature(synthFeat, latlng);
      return;
    }

    // wbName from point-in-polygon query — non-empty means the user clicked inside a river
    // polygon. Belt-and-suspenders: the query's own where=featuretype=1 already excludes
    // lakes/canals/oceans, but don't trust a lake/pond hit here if that filter is ever
    // dropped or ignored upstream.
    var wbName = '';
    if (wbData.features && wbData.features.length && wbData.features[0].attributes.featuretype === 1) {
      wbName = wbData.features[0].attributes.gnisidlabel || '';
    }

    // A real, authoritative flowline is always preferable to a polygon-derived
    // centerline when one actually exists nearby — the polygon path is a synthesized
    // approximation for when NHD has no flowline at all, not a first choice. So before
    // giving up on flowlines at the initial buf (3km), retry once at a wider radius —
    // real coverage is often just sparse/patchy near a click, not absent.
    function useWbPolygonOrGiveUp() {
      // No flowlines found even at the wider radius — if we have a river waterbody
      // polygon (not a lake/pond), derive a centerline from it. See wbName above re:
      // the featuretype=1 belt-and-suspenders check.
      if (wbData.features && wbData.features.length && wbData.features[0].geometry &&
          wbData.features[0].attributes.featuretype === 1) {
        var wbPoly = wbData.features[0];
        var centerPts = polygonCenterline(wbPoly.geometry);
        if (centerPts && centerPts.length >= 2) {
          var wbLabel = wbPoly.attributes.gnisidlabel || 'Stream';
          var syntheticFeat = {
            attributes: {gnisidlabel: wbLabel, featuretype: 1, mainstemid: ''},
            geometry: {paths: [centerPts.map(function(p){ return [p.lng, p.lat]; })]},
            _clickOverride: true
          };
          processAutoDetectResults(we, {features: [syntheticFeat]}, latlng, envelope, wbLabel);
          return;
        }
      }
      setMapHint('No streams found nearby — try clicking closer to a stream, or draw manually.');
      setTimeout(function(){ setMapHint('Click on or near a stream to auto-detect it from USGS NHD'); }, 3000);
    }

    if (!data.features || !data.features.length) {
      var WIDER_BUF_M = 8000; // matches the type-3 widening query below
      var envWider = (x-WIDER_BUF_M)+','+(y-WIDER_BUF_M)+','+(x+WIDER_BUF_M)+','+(y+WIDER_BUF_M);
      var urlWider = baseUrl +
        'geometry='+encodeURIComponent(envWider)+
        '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects' +
        '&where=featuretype+IN+(1,2,3)' +
        '&outFields=gnisidlabel,featuretype,mainstemid&returnGeometry=true&outSR=4326&f=json';
      fetch(urlWider).then(function(r){ return r.json(); }).then(function(dataWider) {
        if (dataWider.features && dataWider.features.length) {
          data.features = dataWider.features;
          // Re-run the same wbName-based filtering/labeling the narrow-radius path
          // would have applied, then continue as if these were the original results.
          if (wbName) {
            var namedFeatsWider = data.features.filter(function(f) { return f.attributes.gnisidlabel === wbName; });
            if (namedFeatsWider.length > 0) {
              processAutoDetectResults(we, {features: namedFeatsWider}, latlng, envelope, wbName);
              return;
            }
            data.features.forEach(function(f) {
              if (!f.attributes.gnisidlabel && f.attributes.featuretype === 3) f.attributes.gnisidlabel = wbName;
            });
          }
          processAutoDetectResults(we, data, latlng, envelope, wbName);
        } else {
          useWbPolygonOrGiveUp();
        }
      }).catch(function() {
        useWbPolygonOrGiveUp();
      });
      return;
    }

    // If click was inside a named river polygon, use that name to filter flowlines —
    // this is far more reliable than vertex proximity for wide rivers.
    if (wbName) {
      var namedFeats = data.features.filter(function(f) {
        return f.attributes.gnisidlabel === wbName;
      });
      if (namedFeats.length > 0) {
        // Inject a synthetic wbName-matched dataset and skip the normal bestFeat logic
        processAutoDetectResults(we, {features: namedFeats}, latlng, envelope, wbName);
        return;
      }
      // Name exists in waterbody but no flowlines match — label type-3 features and fall through
      data.features.forEach(function(f) {
        if (!f.attributes.gnisidlabel && f.attributes.featuretype === 3) {
          f.attributes.gnisidlabel = wbName;
        }
      });
    }

    // If no type-3 artificial paths found, try a wider 8km query for wide-river centerlines.
    var hasType3 = data.features.some(function(f){ return f.attributes.featuretype === 3; });
    if (!hasType3) {
      var buf2 = 8000;
      var env2 = (x-buf2)+','+(y-buf2)+','+(x+buf2)+','+(y+buf2);
      var url2 = baseUrl +
        'geometry='+encodeURIComponent(env2)+
        '&geometryType=esriGeometryEnvelope&inSR=102100&spatialRel=esriSpatialRelIntersects' +
        '&where=featuretype+IN+(3)'+
        '&outFields=gnisidlabel,featuretype,mainstemid&returnGeometry=true&outSR=4326&f=json';
      fetch(url2).then(function(r){ return r.json(); }).then(function(d2) {
        if (d2.features && d2.features.length) {
          data.features = data.features.concat(d2.features);
        }
        processAutoDetectResults(we, data, latlng, envelope, wbName);
      }).catch(function() {
        processAutoDetectResults(we, data, latlng, envelope, wbName);
      });
    } else {
      processAutoDetectResults(we, data, latlng, envelope, wbName);
    }
  }).catch(function(err) {
    console.error('reachAutoClick error:', err);
    setMapHint('Auto-detect error: '+err.message+' — try drawing manually.');
    setTimeout(function(){ cancelReachAutoDetect(); }, 4000);
  });
}

function processAutoDetectResults(we, data, latlng, envelope, wbName) {
    wbName = wbName || '';
    var clickPt = L.latLng(latlng.lat, latlng.lng);

    // Find closest feature for each featuretype separately
    var bestByType = {}; // featuretype → {feat, dist}
    var overrideFeat = null;
    data.features.forEach(function(feat) {
      if (feat._clickOverride) { overrideFeat = feat; }
      if (!feat.geometry || !feat.geometry.paths) return;
      var ft = feat.attributes.featuretype;
      feat.geometry.paths.forEach(function(path) {
        path.forEach(function(coord) {
          var d = clickPt.distanceTo(L.latLng(coord[1], coord[0]));
          if (!bestByType[ft] || d < bestByType[ft].dist) {
            bestByType[ft] = {feat: feat, dist: d};
          }
        });
      });
    });

    // If user clicked directly on a previewed NHD line, use that feature exactly
    var bestFeat, bestDist;
    if (overrideFeat) {
      bestFeat = overrideFeat;
      bestDist = 0;
    } else {
      bestFeat = null; bestDist = Infinity;
      Object.keys(bestByType).forEach(function(ft) {
        var b = bestByType[ft];
        if (b.dist < bestDist) { bestDist = b.dist; bestFeat = b.feat; }
      });
      // Prefer a wide-river centerline (type 3 "Artificial Path" or type 5
      // "Waterbody Connector") over an ordinary stream/tributary even when the
      // tributary's own vertex is a bit closer — a small named creek can have a
      // long, complete flowline right at a confluence while the actual river it
      // joins is only sparsely represented there, so pure nearest-vertex too
      // easily favors the tributary. Only overridden when the ordinary stream is
      // decisively closer (more than 2x), so a real, deliberate tributary click
      // still wins.
      ['1', '2'].forEach(function(ordinaryFt) {
        if (!bestByType[ordinaryFt]) return;
        ['3', '5'].forEach(function(majorFt) {
          if (bestByType[majorFt] && bestByType[majorFt].dist <= bestByType[ordinaryFt].dist * 2) {
            bestFeat = bestByType[majorFt].feat;
          }
        });
      });
    }
    if (!bestFeat) { setMapHint('Could not find nearest stream segment.'); return; }

    // If bestFeat is a featuretype=3 artificial path, collect other type-3/5
    // features ON THE SAME MAINSTEM — they form the main channel centerline
    // through wide river polygons. Otherwise group by GNIS name or mainstemid.
    var targetName = bestFeat.attributes.gnisidlabel || wbName || '';
    var targetMainstemId = bestFeat.attributes.mainstemid || '';
    var matchingFeats;
    if (bestFeat.attributes.featuretype === 3) {
      // Previously grouped ALL type-3 features in the fetch envelope with no
      // mainstem check at all — at a confluence, an unrelated type-3 "Artificial
      // Path" belonging to a different named water body can sit within the same
      // 3km envelope and get stitched in by buildConnectedChains() if its
      // endpoint happens to land within snap tolerance of this one's, producing
      // a reach that jumps to a completely different feature. Restrict to the
      // same mainstem when we know it; only fall back to "every type-3 nearby"
      // when mainstemid is missing (matches the original behavior for that case).
      matchingFeats = data.features.filter(function(feat) {
        if (feat.attributes.featuretype !== 3 && feat.attributes.featuretype !== 5) return false;
        if (!targetMainstemId) return feat.attributes.featuretype === 3;
        return (feat.attributes.mainstemid || '') === targetMainstemId;
      });
      if (matchingFeats.length === 0) matchingFeats = [bestFeat];
    } else {
      // mainstemid is a full geoconnex.us URI — compare it exactly (a leading-digit
      // check + 8-char prefix here used to be dead code: every real value starts
      // with "https://", not a digit, so this grouping never actually fired and
      // reaches silently fell back to name-only matching).
      // Label bestFeat if unnamed but waterbody name is known
      if (!bestFeat.attributes.gnisidlabel && wbName) {
        bestFeat.attributes.gnisidlabel = wbName;
      }

      matchingFeats = data.features.filter(function(feat) {
        if (feat === bestFeat) return true;
        var name = feat.attributes.gnisidlabel;
        if (targetName && name && name === targetName) return true;
        if (targetMainstemId && feat.attributes.mainstemid === targetMainstemId) return true;
        return false;
      });
      // If nothing matched by name/mainstem, just use bestFeat alone.
      // The pre-trim extend step lets the user grow the reach from there.
      if (matchingFeats.length === 0) matchingFeats = [bestFeat];
    }

    // Step 4: build connected polylines by grouping matching segments
    var chains;
    try {
      chains = buildConnectedChains(matchingFeats);
    } catch(e) {
      console.error('[process] buildConnectedChains threw:', e.message, e.stack);
      chains = [{features:[bestFeat], pts: bestFeat.geometry.paths[0].map(function(c){return L.latLng(c[1],c[0]);})}];
    }

    // Step 5: find the chain containing our best feature and offer others as alternatives
    var primaryChain = null;
    chains.forEach(function(chain) {
      if (!primaryChain) {
        chain.features.forEach(function(f) {
          if (f === bestFeat) primaryChain = chain;
        });
      }
    });
    if (!primaryChain && chains.length) primaryChain = chains[0];

    var results = [];

    if (primaryChain) {
      var name = targetName || wbName || 'Stream';
      var layer = L.polyline(primaryChain.pts, {color:'#1a9abf', weight:4, opacity:0.8, interactive:false}).addTo(map);
      reachAutoLayers.push(layer);
      // Invisible, wider companion carries the click/hover — see note above.
      var hitLine = L.polyline(primaryChain.pts, {weight:20, opacity:0.001, interactive:true})
        .bindTooltip(name + ' (' + primaryChain.features.length + ' segments)').addTo(map);
      hitLine.on('click', function(e){ L.DomEvent.stop(e); acceptAutoReach(0); });
      reachAutoLayers.push(hitLine);
      results.push({name: name, pts: primaryChain.pts, layer: layer, mainstemId: bestFeat.attributes.mainstemid || null});
    }

    we.ppData['reach_len']._autoResults = results;
    we.ppData['reach_len']._displayResults = results;
    acceptAutoReach(0);
    if (wizardMode) renderWizardStep();
}

// ── Reach extend mode ─────────────────────────────────────────────────────
var reachExtending = false;

function startReachExtend() {
  var we = getActiveWE(); if (!we) return;
  if (!we.ppData['reach_len'] || !we.ppData['reach_len'].layer) return;
  reachExtending = true;
  we.ppData['reach_len']._extendMode = true;
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint('Click a highlighted stream segment to append it to your reach');
  showStreamExtendCandidates(reachExtendClick);
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  renderPMRow(m);
}

function cancelReachExtend() {
  var we = getActiveWE(); if (!we) return;
  reachExtending = false;
  if (we.ppData['reach_len']) we.ppData['reach_len']._extendMode = false;
  clearReachAutoLayers();
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  renderPMRow(m);
}

function reachExtendClick(latlng) {
  var we = getActiveWE(); if (!we) return;
  setMapHint('Querying NHD for nearby segments...');

  var reachD = we.ppData['reach_len'];
  var existPts = reachD.layer.getLatLngs();
  if (existPts.length && Array.isArray(existPts[0])) existPts = existPts[0];
  var clickLL = L.latLng(latlng.lat, latlng.lng);
  var reachStart = existPts[0], reachEnd = existPts[existPts.length - 1];
  var anchorLL = reachStart.distanceTo(clickLL) < reachEnd.distanceTo(clickLL) ? reachStart : reachEnd;
  // Sized off the anchor-to-click gap, same idiom as preTrimExtendClick's
  // wbGeometry branch — comfortably covers real sinuosity between them.
  var radius = Math.min(20000, Math.max(1000, anchorLL.distanceTo(clickLL) * 2.5));
  var preferredMainstemId = reachD._mainstemId || null;

  findExtendMatch(clickLL, anchorLL, radius, existPts, preferredMainstemId).then(function(trimmed) {
    clearReachAutoLayers();
    if (!trimmed) {
      setMapHint('That\'s already part of your reach, or doesn\'t connect — click further along a highlighted segment, past the existing reach\'s end');
      showStreamExtendCandidates(reachExtendClick);
      return;
    }

    // A reach originally selected as a short auto-detect result leaves the map
    // fit-zoomed tightly around just those few points — a genuinely new segment
    // found some distance away can render entirely outside the current view,
    // invisible regardless of styling. Grow (never shrink) the view to include it.
    var newBounds = L.latLngBounds(trimmed.newSegmentOnly);
    if (!map.getBounds().contains(newBounds)) {
      map.fitBounds(newBounds.extend(map.getBounds()), {padding:[60,60]});
    }

    // Show preview
    // Prepend the anchor: newSegmentOnly can be a single point (the click
    // resolved to the very next vertex in the chain, adjacent to the anchor —
    // the underlying NHD vertex spacing is often sparse, not necessarily close
    // by), and a 1-point Leaflet polyline renders nothing and has no hit area at
    // all — confirmed live as an orange dot with no line, "does nothing" on
    // click. Always drawing from the anchor guarantees 2+ points, so the line
    // itself is always visible — no separate end marker needed.
    // Weight 6 (vs. the weight-3 candidate highlight) — a short find (a few tens
    // of meters) could otherwise be nearly invisible against a large river view,
    // exactly the "I see nothing orange" report.
    var previewPts = [anchorLL].concat(trimmed.newSegmentOnly);
    var preview = L.polyline(previewPts, {color:'#c07820', weight:6, opacity:0.95, interactive:false}).addTo(map);
    reachAutoLayers.push(preview);
    // Invisible, wider companion carries the click/hover — see note above.
    var previewHit = L.polyline(previewPts, {weight:20, opacity:0.001, interactive:true})
      .bindTooltip('Append stream segment — click to confirm').addTo(map);
    reachAutoLayers.push(previewHit);

    // Confirm on click of preview
    previewHit.on('click', function(e) {
      L.DomEvent.stop(e);
      clearReachAutoLayers();
      // Rebuild reach with combined pts
      map.removeLayer(reachD.layer);
      reachD.layer = L.polyline(trimmed.combinedPts, {color:'#c07820', weight:2.5, interactive:true}).bindTooltip('Reach length').addTo(map);
      reachD.valueM = geoLen(trimmed.combinedPts);
      // Every other reach-replacing path (commitLineEdit, finishPPDraw, acceptAutoReach)
      // re-fans flow arrows after changing the geometry — this one didn't, so the
      // arrows stayed at their pre-extension positions until the next zoom silently
      // rebuilt them via refreshAllFlowArrows().
      addReachArrow(we);
      cancelReachExtend();
      var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
      renderPMRow(m); rerenderCalcs(); updatePPProgress(); updateSOWCalcs();
      updateAreaChBuffer(we); updateAreaFpBuffer(we);
      updateWELabel(we, true);
      setTimeout(function(){ fetchElevationProfile(we); }, 300);
    });

    setMapHint('Click the orange segment to append it, or click elsewhere to pick a different one');
  }).catch(function() {
    setMapHint('Could not reach USGS NHD — try again');
  });
}

function fetchSOWElevationProfile(we) {
  var pc = getActivePC(we);
  var reachSL = pc && pc.sowLayers && pc.sowLayers['pc-reach'];
  if (!reachSL || !reachSL.layer) return;
  var pts = reachSL.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  if (!pts || pts.length < 2) return;
  if (!pc.sowElev) pc.sowElev = {};
  pc.sowElev._loading = true;
  pc.sowElev._profile = null;
  pc.sowElev._error = null;
  updateSOWSlopePanel(we);
  var samples = sampleReachPts(pts, ELEV_SAMPLES);
  Promise.all(samples.map(function(p){ return fetchElevation(p.lat, p.lng); }))
    .then(function(elevs) {
      var valid = elevs.filter(function(e){ return e !== null && !isNaN(e) && e > -100; });
      if (valid.length < 2) { pc.sowElev._loading=false; pc.sowElev._error='No elevation data — outside USGS coverage?'; updateSOWSlopePanel(we); return; }
      var upElev = elevs[0] !== null ? elevs[0] : valid[0];
      var dnElev = elevs[elevs.length-1] !== null ? elevs[elevs.length-1] : valid[valid.length-1];
      // Auto-orient: if downstream is higher, reverse
      if (dnElev > upElev) {
        elevs = elevs.slice().reverse();
        var tmp = upElev; upElev = dnElev; dnElev = tmp;
      }
      var lenM = reachSL.valueM || 1;
      var changeM = upElev - dnElev;
      pc.sowElev._loading = false;
      pc.sowElev._profile = elevs;
      pc.sowElev._upstreamElev = upElev;
      pc.sowElev._downstreamElev = dnElev;
      pc.sowElev._elevChangeM = changeM;
      pc.sowElev._slopePct = (changeM / lenM) * 100;
      pc.sowElev._slopeDeg = Math.atan(changeM / lenM) * (180 / Math.PI);
      // Store in sowLayers for SOW export
      if (!pc.sowLayers['pc-slope']) pc.sowLayers['pc-slope'] = {};
      pc.sowLayers['pc-slope'].value = pc.sowElev._slopeDeg.toFixed(3);
      updateSOWSlopePanel(we);
      if (wizardMode) wizardRefreshIfActive();
    })
    .catch(function() {
      pc.sowElev._loading = false;
      pc.sowElev._error = 'Could not reach USGS elevation service.';
      updateSOWSlopePanel(we);
      if (wizardMode) wizardRefreshIfActive();
    });
}

function updateSOWSlopePanel(we) {
  var wrap = document.getElementById('dr-pc-slope-wrap');
  if (!wrap || !we) return;
  var sd = getActivePC(we).sowElev || {};
  var canvasId = 'sow-elev-chart-'+we.id;
  if (sd._loading) {
    wrap.innerHTML = '<span class="pm-waiting" style="font-size:10px">Querying USGS elevation service…</span>';
    return;
  }
  if (sd._error) {
    wrap.innerHTML = '<span style="font-size:10px;color:var(--msow-error-soft,#c05050)">'+sd._error+'</span> ' +
      '<span class="drawn-redo" onclick="fetchSOWElevationProfile(getActiveWE())">retry</span>';
    return;
  }
  if (!sd._profile) {
    wrap.innerHTML = '<span class="pm-waiting" style="font-size:10px">Auto-calculates from USGS elevation after reach is drawn</span>';
    return;
  }
  var h = '<span class="drawn-result">'+(sd._slopeDeg||0).toFixed(2)+'° / '+(sd._slopePct||0).toFixed(2)+'%</span> ';
  h += '<span class="drawn-redo" onclick="fetchSOWElevationProfile(getActiveWE())">&#8635; refresh</span>';
  h += '<div class="elev-panel">';
  h += '<div class="elev-title">&#9650; Elevation profile</div>';
  h += '<canvas id="'+canvasId+'" class="elev-chart" style="width:100%;height:90px;display:block"></canvas>';
  h += '<div class="elev-stats">';
  h += '<div class="elev-stat"><div class="elev-stat-label">Upstream</div><div class="elev-stat-val">'+Math.round((sd._upstreamElev||0)*3.28084)+' ft</div></div>';
  h += '<div class="elev-stat"><div class="elev-stat-label">Downstream</div><div class="elev-stat-val">'+Math.round((sd._downstreamElev||0)*3.28084)+' ft</div></div>';
  h += '<div class="elev-stat"><div class="elev-stat-label">Drop</div><div class="elev-stat-val">'+Math.round(Math.abs(sd._elevChangeM||0)*3.28084)+' ft</div></div>';
  h += '<div class="elev-stat"><div class="elev-stat-label">Slope</div><div class="elev-stat-val">'+(sd._slopeDeg||0).toFixed(2)+'° / '+(sd._slopePct||0).toFixed(2)+'%</div></div>';
  h += '</div></div>';
  wrap.innerHTML = h;
  setTimeout(function(){ drawElevChart(canvasId, sd._profile); }, 80);
}

function onFInputChange(id, val) {
  var we = getActiveWE(); if (!we) return;
  var owner = sowOwner(we,id);
  if (!owner.sowLayers[id]) owner.sowLayers[id] = {};
  owner.sowLayers[id].value = val;
  updateSOWCalcs();
}

function restoreFInputValues(we) {
  // Restore persisted fInput values after panel rebuild
  if (!we || !we.sowLayers) return;
  Object.keys(we.sowLayers).forEach(function(id) {
    var el = document.getElementById('f-'+id);
    if (el && we.sowLayers[id] && we.sowLayers[id].value !== undefined) {
      el.value = we.sowLayers[id].value;
    }
  });
}

// ── Channel Complexity Metrics — multi-reach system ──────────────────────

function newChannelReach() {
  return {
    id: 'cr-' + Date.now(),
    name: '',
    collapsed: false,
    sowLayers: {},
    sowElev: null
  };
}

function addChannelReach() {
  var we = getActiveWE(); if (!we) return;
  if (!we.channelReaches) we.channelReaches = [];
  we.channelReaches.push(newChannelReach());
  renderChannelReaches();
}

function delChannelReach(id) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, id); if (!r) return;
  // Remove map layers
  ['pc-reach','pc-area'].forEach(function(k){
    if (r.sowLayers[k] && r.sowLayers[k].layer) map.removeLayer(r.sowLayers[k].layer);
  });
  ['pcw1','pcw2','pcw3','pc-gravel'].forEach(function(k){
    if (r.sowLayers[k] && r.sowLayers[k].layer) map.removeLayer(r.sowLayers[k].layer);
  });
  if (r._pcAreaAutoLayer) map.removeLayer(r._pcAreaAutoLayer);
  we.channelReaches = we.channelReaches.filter(function(x){return x.id!==id;});
  renderChannelReaches();
}

function getCR(we, id) {
  return we.channelReaches && we.channelReaches.filter(function(r){return r.id===id;})[0];
}

function toggleCRCollapse(id) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, id); if (!r) return;
  r.collapsed = !r.collapsed;
  renderChannelReaches();
}

function updateCRName(id, val) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, id); if (!r) return;
  r.name = val;
}

function renderChannelReaches() {
  var el = document.getElementById('channel-reaches-list');
  if (!el) return;
  var we = getActiveWE(); if (!we) return;
  if (!we.channelReaches) we.channelReaches = [];
  el.innerHTML = '';
  we.channelReaches.forEach(function(r, i) {
    var div = document.createElement('div');
    div.className = 'multi-entry';
    div.style.marginBottom = '8px';
    var globalNum = i + 1;
    var label = r.name || ('Reach ' + globalNum);
    // Summary stats for header
    var reachSL = r.sowLayers['pc-reach'];
    var reachFt = reachSL && reachSL.valueM ? Math.round(reachSL.valueM * 3.28084).toLocaleString() + ' ft' : null;
    var sinuosity = crCalcSinuosity(r);
    var slope = r.sowElev && r.sowElev._slopeDeg !== undefined ? r.sowElev._slopeDeg.toFixed(2) + '°' : null;
    var summaryParts = [];
    if (reachFt) summaryParts.push(reachFt);
    if (sinuosity) summaryParts.push('sin: ' + sinuosity);
    if (slope) summaryParts.push(slope);
    var summary = summaryParts.length ? ' <span style="font-size:10px;color:#5a8abf;font-weight:400">'+summaryParts.join(' · ')+'</span>' : '';

    var h = '<div class="multi-entry-head" style="cursor:pointer" onclick="toggleCRCollapse(&apos;'+r.id+'&apos;)">';
    h += 'Reach ' + globalNum + summary;
    h += '<span style="display:flex;gap:8px;align-items:center">';
    h += '<span style="color:var(--msow-helper-text,#7a96b0);font-size:12px">'+(r.collapsed?'&#9654;':'&#9660;')+'</span>';
    h += '<span class="multi-entry-del" onclick="event.stopPropagation();delChannelReach(&apos;'+r.id+'&apos;)">&#10005;</span>';
    h += '</span></div>';

    if (!r.collapsed) {
      h += '<div class="f-row"><esa-text-field label="Name" value="'+r.name+'" placeholder="e.g. Main Channel" size="sm" onchange="updateCRName(&apos;'+r.id+'&apos;,this.value)"></esa-text-field></div>';

      // Reach Length
      var rl = r.sowLayers['pc-reach'];
      var rlVal = rl && rl.valueM ? Math.round(rl.valueM*3.28084).toLocaleString()+' ft' : null;
      h += '<div class="f-row"><label>Reach length</label>';
      if (rlVal) h += '<span class="drawn-result">&#10003; '+rlVal+'</span> <span class="drawn-redo" onclick="startCRDraw(&apos;'+r.id+'&apos;,&apos;pc-reach&apos;,&apos;line&apos;,&apos;Reach&apos;)">redo</span>';
      else h += '<button class="draw-btn" style="font-size:11px" onclick="startCRDraw(&apos;'+r.id+'&apos;,&apos;pc-reach&apos;,&apos;line&apos;,&apos;Reach&apos;)">&#128207; draw line</button>';
      h += '</div>';

      // Valley length + sinuosity (auto-calc)
      var vl = crCalcValleyLen(r);
      h += '<div class="f-row"><label>Valley length</label><div class="f-calc">'+(vl ? Math.round(vl*3.28084).toLocaleString()+' ft' : '—')+'</div></div>';
      h += '<div class="f-row"><label>Sinuosity</label><div class="f-calc">'+(sinuosity||'—')+'</div></div>';

      // Slope
      h += '<div class="f-row" style="flex-direction:column;align-items:flex-start;gap:4px"><label>Avg reach slope</label>';
      h += '<div id="cr-slope-'+r.id+'">';
      h += crSlopeHTML(r);
      h += '</div></div>';

      // Channel widths
      h += '<div class="f-row" style="flex-direction:column;align-items:flex-start;gap:4px"><label>Avg channel width</label>';
      h += '<div style="display:flex;flex-direction:column;gap:4px;width:100%">';
      ['pcw1','pcw2','pcw3'].forEach(function(k, wi) {
        var wsl = r.sowLayers[k];
        var wval = wsl && wsl.valueM ? Math.round(wsl.valueM*3.28084)+' ft' : null;
        h += '<div style="display:flex;align-items:center;gap:6px">';
        if (wval) h += '<span class="drawn-result" style="font-size:11px">&#10003; '+wval+'</span> <span class="drawn-redo" onclick="startCRDraw(&apos;'+r.id+'&apos;,&apos;'+k+'&apos;,&apos;segment&apos;,&apos;Width '+(wi+1)+'&apos;)">redo</span>';
        else h += '<button class="draw-btn" style="font-size:11px" onclick="startCRDraw(&apos;'+r.id+'&apos;,&apos;'+k+'&apos;,&apos;segment&apos;,&apos;Width '+(wi+1)+'&apos;)">&#128207; Meas. '+(wi+1)+'</button>';
        h += '</div>';
      });
      var avgW = crAvgWidth(r);
      if (avgW) h += '<div style="font-size:11px;color:var(--msow-muted-text,#8aaccc);margin-top:2px">Avg: '+Math.round(avgW)+' ft</div>';
      h += '</div></div>';

      // Bank height
      var bh = r.sowLayers['pc-bankht'] && r.sowLayers['pc-bankht'].value ? r.sowLayers['pc-bankht'].value : '';
      h += '<div class="f-row"><label>Avg bank height (ft)</label><input type="number" value="'+bh+'" placeholder="0" style="font-size:12px" oninput="updateCRInput(&apos;'+r.id+'&apos;,&apos;pc-bankht&apos;,this.value)"/></div>';

      // Area of Restored Channel
      h += '<div class="f-row" style="flex-direction:column;align-items:flex-start;gap:4px"><label>Area of restored channel</label>';
      h += '<div id="cr-area-'+r.id+'">';
      h += crAreaHTML(r);
      h += '</div></div>';

      // Excavation volume
      var excav = crCalcExcav(r);
      h += '<div class="f-row"><label>Channel excavation vol. (CY)</label><div class="f-calc">'+(excav!==null?excav.toLocaleString()+' CY':avgW&&bh?'—':'Enter bank height')+'</div></div>';

      // Gravel placements — multiple segments
      if (!r.gravelPlacements) r.gravelPlacements = [];
      h += '<div class="f-row" style="flex-direction:column;align-items:flex-start;gap:4px"><label>Gravel placements</label>';
      h += '<div style="width:100%">';
      r.gravelPlacements.forEach(function(gp, gi) {
        h += '<div style="background:#f3f7fc;border:1px solid #dcdcdc;border-radius:4px;padding:7px;margin-bottom:6px">';
        h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">';
        h += '<span style="font-size:11px;font-weight:600;color:#3d3d3d">Placement '+(gi+1)+'</span>';
        h += '<span style="cursor:pointer;color:#ef4444;font-size:12px" onclick="delCRGravel(&apos;'+r.id+'&apos;,'+gi+')">&#10005;</span>';
        h += '</div>';
        if (gp.pts && gp.lenM) {
          var lenFt = Math.round(gp.lenM * 3.28084).toLocaleString();
          h += '<div style="font-size:11px;color:#0f6849;margin-bottom:4px">&#10003; '+lenFt+' ft <span class="drawn-redo" onclick="startCRGravelDraw(&apos;'+r.id+'&apos;,'+gi+')">redo</span></div>';
        } else {
          h += '<button class="draw-btn" style="margin-bottom:4px;width:100%" onclick="startCRGravelDraw(&apos;'+r.id+'&apos;,'+gi+')">&#128207; Draw start &amp; end</button>';
        }
        h += '<div style="display:flex;align-items:center;gap:8px;font-size:11px;color:#525252">';
        h += '<label style="flex:1">Avg depth (ft)</label>';
        h += '<input type="number" min="0" step="0.1" value="'+(gp.depth||'')+'" placeholder="0.0" ';
        h += 'style="width:70px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:3px 6px;border-radius:3px;font-size:11px" ';
        h += 'oninput="setCRGravelDepth(&apos;'+r.id+'&apos;,'+gi+',this.value)">';
        h += '</div>';
        h += '</div>';
      });
      h += '<button class="add-entry-btn" style="width:100%;margin-top:2px" onclick="addCRGravel(&apos;'+r.id+'&apos;)">+ Add gravel placement</button>';
      h += '</div></div>';
    }

    div.innerHTML = h;
    el.appendChild(div);

    // Draw elevation chart if available
    if (!r.collapsed && r.sowElev && r.sowElev._profile) {
      setTimeout(function(){ drawElevChart('cr-elev-'+r.id, r.sowElev._profile); }, 80);
    }
  });

  renderChannelReachSummary();
}

function crAreaHTML(r) {
  var reachSL = r.sowLayers['pc-reach'];
  var areaSL = r.sowLayers['pc-area'];
  var avgW = crAvgWidth(r);
  if (areaSL && areaSL.layer && !areaSL._auto) {
    var ac = ((areaSL.valueM||0)*0.000247105).toFixed(3);
    return '<span class="drawn-result">~ '+ac+' acres</span> <span class="drawn-redo" onclick="startCRDraw(&apos;'+r.id+'&apos;,&apos;pc-area&apos;,&apos;polygon&apos;,&apos;Area&apos;)">draw from scratch</span>';
  } else if (areaSL && areaSL.layer && areaSL._auto) {
    var ac2 = ((areaSL.valueM||0)*0.000247105).toFixed(3);
    return '<span class="drawn-result">~ '+ac2+' acres</span> <span style="font-size:10px;color:var(--msow-desc-text,#5a7a9a)">(estimated)</span> '+
      '<span class="drawn-redo" onclick="startCRPolyEdit(&apos;'+r.id+'&apos;)">edit</span> '+
      '<span class="drawn-redo" onclick="startCRDraw(&apos;'+r.id+'&apos;,&apos;pc-area&apos;,&apos;polygon&apos;,&apos;Area&apos;)">draw from scratch</span>';
  } else if (reachSL && reachSL.layer && avgW) {
    return '<span class="pm-waiting" style="font-size:10px">Generating…</span>';
  } else {
    return '<span class="pm-waiting" style="font-size:10px">Auto-calculates from reach × width</span> '+
      '<span class="drawn-redo" onclick="startCRDraw(&apos;'+r.id+'&apos;,&apos;pc-area&apos;,&apos;polygon&apos;,&apos;Area&apos;)">draw manually</span>';
  }
}

function crSlopeHTML(r) {
  var sd = r.sowElev || {};
  if (sd._loading) return '<span class="pm-waiting" style="font-size:10px">Querying USGS…</span>';
  if (sd._error) return '<span style="font-size:10px;color:var(--msow-error-soft,#c05050)">'+sd._error+'</span> <span class="drawn-redo" onclick="fetchCRElevProfile(&apos;'+r.id+'&apos;)">retry</span>';
  if (sd._profile) {
    var h = '<span class="drawn-result">'+(sd._slopeDeg||0).toFixed(2)+'° / '+(sd._slopePct||0).toFixed(2)+'%</span> ';
    h += '<span class="drawn-redo" onclick="fetchCRElevProfile(&apos;'+r.id+'&apos;)">&#8635; refresh</span>';
    h += '<div class="elev-panel"><div class="elev-title">&#9650; Elevation profile</div>';
    h += '<canvas id="cr-elev-'+r.id+'" class="elev-chart" style="width:100%;height:90px;display:block"></canvas>';
    h += '<div class="elev-stats">';
    h += '<div class="elev-stat"><div class="elev-stat-label">Upstream</div><div class="elev-stat-val">'+Math.round((sd._upstreamElev||0)*3.28084)+' ft</div></div>';
    h += '<div class="elev-stat"><div class="elev-stat-label">Downstream</div><div class="elev-stat-val">'+Math.round((sd._downstreamElev||0)*3.28084)+' ft</div></div>';
    h += '<div class="elev-stat"><div class="elev-stat-label">Drop</div><div class="elev-stat-val">'+Math.round(Math.abs(sd._elevChangeM||0)*3.28084)+' ft</div></div>';
    h += '<div class="elev-stat"><div class="elev-stat-label">Slope</div><div class="elev-stat-val">'+(sd._slopeDeg||0).toFixed(2)+'° / '+(sd._slopePct||0).toFixed(2)+'%</div></div>';
    h += '</div></div>';
    return h;
  }
  return '<span class="pm-waiting" style="font-size:10px">Auto-calculates from USGS elevation after reach is drawn</span>';
}

function crCalcValleyLen(r) {
  var sl = r.sowLayers['pc-reach'];
  if (!sl || !sl.layer) return null;
  var pts = sl.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  if (!pts || pts.length < 2) return null;
  var toRad = function(d){return d*Math.PI/180;};
  var R=6378137, p1=pts[0], p2=pts[pts.length-1];
  var dLat=toRad(p2.lat-p1.lat), dLng=toRad(p2.lng-p1.lng);
  var a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(toRad(p1.lat))*Math.cos(toRad(p2.lat))*Math.sin(dLng/2)*Math.sin(dLng/2);
  return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}

function crCalcSinuosity(r) {
  var rl = r.sowLayers['pc-reach'] && r.sowLayers['pc-reach'].valueM;
  var vl = crCalcValleyLen(r);
  if (!rl || !vl || vl === 0) return null;
  return (rl/vl).toFixed(2);
}

function crAvgWidth(r) {
  var vals = [];
  ['pcw1','pcw2','pcw3'].forEach(function(k){
    var sl = r.sowLayers[k];
    if (sl && sl.valueM) vals.push(sl.valueM * 3.28084);
  });
  return vals.length ? vals.reduce(function(a,v){return a+v;},0)/vals.length : null;
}

function crCalcExcav(r) {
  var sl = r.sowLayers['pc-reach'];
  var reachFt = sl && sl.valueM ? sl.valueM * 3.28084 : 0;
  var avgW = crAvgWidth(r);
  var bh = r.sowLayers['pc-bankht'] && r.sowLayers['pc-bankht'].value ? parseFloat(r.sowLayers['pc-bankht'].value) : 0;
  if (!reachFt || !avgW || !bh) return null;
  return Math.round(reachFt * avgW * bh / 27);
}

function updateCRInput(id, key, val) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, id); if (!r) return;
  if (!r.sowLayers[key]) r.sowLayers[key] = {};
  r.sowLayers[key].value = val;
  updateCRAutoArea(r);
  renderChannelReaches();
}

// Draw tool for channel reach metrics
var crDrawing = null; // {reachId, key, geo, label}

function startCRDraw(reachId, key, geo, label) {
  var we = getActiveWE(); if (!we) return;
  if (lineEditing) cancelLineEdit();
  ppDrawing = null; sowDrawing = null;
  crDrawing = {reachId: reachId, key: key, geo: geo, label: label, weId: we.id};
  drawPts = [];
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint('Draw ' + label + ' — click to place points' + (geo==='segment'?' (2 clicks)':geo==='line'?', double-click to finish':', double-click to close polygon'));
}

function finishCRDraw() {
  if (!crDrawing) return;
  var geo = crDrawing.geo;
  if ((geo==='segment'||geo==='line') && drawPts.length < 2) return;
  if (geo==='polygon' && drawPts.length < 3) return;
  clearPreview();
  var we = getWE(crDrawing.weId); if (!we) return;
  var r = getCR(we, crDrawing.reachId); if (!r) return;
  var pts = drawPts.slice(); drawPts = [];
  var NO_CLIP_CR = {pcw1:1,pcw2:1,pcw3:1};
  if(!NO_CLIP_CR[crDrawing.key]) pts = clipPtsToPerimeter(we, pts, geo);
  if (!pts) {
    crDrawing = null;
    document.getElementById('mapwrap').classList.remove('drawing');
    setMapHint('That falls entirely outside your project boundary — not saved.');
    return;
  }
  var key = crDrawing.key;
  var label = crDrawing.label;
  var noDisplay = {pcw1:1, pcw2:1, pcw3:1};
  // Gravel placement special case
  if (key === 'pc-gravel' && crDrawing.gravelIdx !== undefined) {
    if (!r.gravelPlacements) r.gravelPlacements = [];
    var gp = r.gravelPlacements[crDrawing.gravelIdx];
    var clicks = crDrawing.clicks || [];
    if (gp && clicks.length >= 2) {
      // Remove old layer
      if (gp.layers) gp.layers.forEach(function(l){ map.removeLayer(l); });
      else if (gp.layer) map.removeLayer(gp.layer);

      // Get area of restored channel polygon pts
      var areaSL = r.sowLayers['pc-area'];
      var areaPts = null;
      if (areaSL && areaSL.layer) {
        var aLls = areaSL.layer.getLatLngs();
        areaPts = (aLls.length && Array.isArray(aLls[0])) ? aLls[0] : aLls;
      }

      var polyLayer = null;
      if (areaPts && areaPts.length > 2) {
        function extendGravelLine(pts, channelPts) {
          var allLats = channelPts.map(function(p){return p.lat;});
          var allLngs = channelPts.map(function(p){return p.lng;});
          var ext = Math.max(
            Math.max.apply(null,allLats)-Math.min.apply(null,allLats),
            Math.max.apply(null,allLngs)-Math.min.apply(null,allLngs)
          ) * 2 + 0.001;
          var dLat = pts[0].lat-pts[1].lat, dLng = pts[0].lng-pts[1].lng;
          var len = Math.sqrt(dLat*dLat+dLng*dLng)||1;
          return [
            L.latLng(pts[0].lat+(dLat/len)*ext, pts[0].lng+(dLng/len)*ext),
            L.latLng(pts[1].lat-(dLat/len)*ext, pts[1].lng-(dLng/len)*ext)
          ];
        }

        function polyContainsApprox(pts, pt) {
          var minLat = Math.min.apply(null,pts.map(function(p){return p.lat;}));
          var maxLat = Math.max.apply(null,pts.map(function(p){return p.lat;}));
          var minLng = Math.min.apply(null,pts.map(function(p){return p.lng;}));
          var maxLng = Math.max.apply(null,pts.map(function(p){return p.lng;}));
          return pt.lat>=minLat&&pt.lat<=maxLat&&pt.lng>=minLng&&pt.lng<=maxLng;
        }

        var line1 = extendGravelLine(clicks[0].perp, areaPts);
        var line2 = extendGravelLine(clicks[1].perp, areaPts);

        var split1 = splitPolyWithLine(areaPts, line1);
        var midPoly = areaPts;
        if (split1) {
          var c2 = clicks[1].latlng;
          midPoly = polyContainsApprox(split1[0], c2) ? split1[0] : split1[1];
        }

        var split2 = splitPolyWithLine(midPoly, line2);
        var finalPoly = midPoly;
        if (split2) {
          var c1latlng = clicks[0].latlng;
          finalPoly = polyContainsApprox(split2[0], c1latlng) ? split2[0] : split2[1];
        }

        polyLayer = L.polygon(finalPoly, {
          color:'#c07820', fillColor:'#c07820', fillOpacity:0.35,
          weight:1.5, interactive:false
        }).bindTooltip('Gravel placement '+(crDrawing.gravelIdx+1)).addTo(map);
      }

      gp.pts = [clicks[0].latlng, clicks[1].latlng];
      gp.layers = polyLayer ? [polyLayer] : [];
      gp.layer = polyLayer;
      gp.lenM = clicks[0].latlng.distanceTo(clicks[1].latlng);
    }
    crDrawing = null;
    document.getElementById('mapwrap').classList.remove('drawing');
    setMapHint('');
    clearPreview();
    if (crDrawing && crDrawing._firstPreview) { map.removeLayer(crDrawing._firstPreview); }
    renderChannelReaches();
    return;
  }

  if (!r.sowLayers[key]) r.sowLayers[key] = {};
  var old = r.sowLayers[key].layer;
  if (old) map.removeLayer(old);

  var layer = null;
  if (!noDisplay[key]) {
    if (geo === 'polygon') {
      layer = L.polygon(pts, {color:'#2a7abf', fillColor:'#2a7abf', fillOpacity:.15, weight:2, interactive:false}).bindTooltip(label).addTo(map);
    } else {
      layer = L.polyline(pts, {color:'#2a7abf', weight:2.5, interactive:false}).bindTooltip(label).addTo(map);
    }
  }
  var valueM = geo === 'polygon' ? geoAreaM2(pts) : geoLen(pts);
  r.sowLayers[key] = {layer:layer, valueM:valueM, geo:geo, label:label, _pts: noDisplay[key]?pts:null};

  crDrawing = null;
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');

  // Auto-generate area buffer if reach drawn
  if (key === 'pc-reach') {
    setTimeout(function(){ fetchCRElevProfile(r.id); }, 300);
    updateCRAutoArea(r);
  }
  if (['pcw1','pcw2','pcw3'].indexOf(key) >= 0) updateCRAutoArea(r);

  renderChannelReaches();
}

function updateCRAutoArea(r) {
  var reachSL = r.sowLayers['pc-reach'];
  var avgW = crAvgWidth(r);
  var areaSL = r.sowLayers['pc-area'];
  if (!reachSL || !reachSL.layer || !avgW) return;
  if (areaSL && areaSL.layer && !areaSL._auto) return; // user drew manually

  // Remove old auto layer
  if (areaSL && areaSL._auto && areaSL.layer) { map.removeLayer(areaSL.layer); }
  if (r._pcAreaAutoLayer) { map.removeLayer(r._pcAreaAutoLayer); }

  var pts = reachSL.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  var halfW = (avgW / 3.28084) / 2;
  var ring = buildBufferPoly(pts, halfW);
  if (!ring) return;
  var bufLayer = L.polygon(ring, {color:'#1a7abf', fillColor:'#1a7abf', fillOpacity:.15, weight:2, dashArray:'6,4', interactive:false})
    .bindTooltip('Area of restored channel (estimated)').addTo(map);
  r._pcAreaAutoLayer = bufLayer;
  var areaM2 = geoAreaM2(ring);
  r.sowLayers['pc-area'] = {layer:bufLayer, valueM:areaM2*0.000247105, geo:'polygon', label:'Area of restored channel', _auto:true};
  renderChannelReaches();
}

function startCRPolyEdit(reachId) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, reachId); if (!r) return;
  var sl = r.sowLayers['pc-area']; if (!sl || !sl.layer) return;
  // Use existing line edit system — store context
  lineEditing = {type:'cr-poly', id:'pc-area', reachId:reachId, weId:we.id, layer:sl.layer};
  buildPolyEditHandles(sl.layer);
  document.getElementById('edit-done-bar').style.display='flex'; document.getElementById('mapwrap').classList.add('editing');
  repositionMapOverlays();
}

function fetchCRElevProfile(reachId) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, reachId); if (!r) return;
  var sl = r.sowLayers['pc-reach'];
  if (!sl || !sl.layer) return;
  var pts = sl.layer.getLatLngs();
  if (pts.length && Array.isArray(pts[0])) pts = pts[0];
  if (!pts || pts.length < 2) return;
  if (!r.sowElev) r.sowElev = {};
  r.sowElev._loading = true; r.sowElev._profile = null; r.sowElev._error = null;
  renderChannelReaches();
  Promise.all(sampleReachPts(pts, ELEV_SAMPLES).map(function(p){ return fetchElevation(p.lat, p.lng); }))
    .then(function(elevs) {
      var valid = elevs.filter(function(e){ return e!==null&&!isNaN(e)&&e>-100; });
      if (valid.length < 2) { r.sowElev._loading=false; r.sowElev._error='No elevation data returned'; renderChannelReaches(); return; }
      var up = elevs[0]!==null?elevs[0]:valid[0], dn = elevs[elevs.length-1]!==null?elevs[elevs.length-1]:valid[valid.length-1];
      if (dn > up) { elevs=elevs.slice().reverse(); var tmp=up;up=dn;dn=tmp; }
      var lenM = sl.valueM || 1;
      var chg = up - dn;
      r.sowElev._loading=false; r.sowElev._profile=elevs;
      r.sowElev._upstreamElev=up; r.sowElev._downstreamElev=dn;
      r.sowElev._elevChangeM=chg;
      r.sowElev._slopePct=(chg/lenM)*100;
      r.sowElev._slopeDeg=Math.atan(chg/lenM)*(180/Math.PI);
      renderChannelReaches();
      setTimeout(function(){ drawElevChart('cr-elev-'+reachId, elevs); }, 80);
    })
    .catch(function(){ r.sowElev._loading=false; r.sowElev._error='Could not reach USGS'; renderChannelReaches(); });
}

function renderChannelReachSummary() {
  // Update any SOW summary fields if needed
}

function addCRGravel(reachId) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, reachId); if (!r) return;
  if (!r.gravelPlacements) r.gravelPlacements = [];
  r.gravelPlacements.push({pts: null, depth: '', layer: null});
  renderChannelReaches();
  // Auto-start drawing for the new placement
  startCRGravelDraw(reachId, r.gravelPlacements.length - 1);
}

function delCRGravel(reachId, idx) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, reachId); if (!r || !r.gravelPlacements) return;
  var gp = r.gravelPlacements[idx];
  if (gp) {
    if (gp.layers) gp.layers.forEach(function(l){ map.removeLayer(l); });
    else if (gp.layer) map.removeLayer(gp.layer);
  }
  r.gravelPlacements.splice(idx, 1);
  renderChannelReaches();
}

function setCRGravelDepth(reachId, idx, val) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, reachId); if (!r || !r.gravelPlacements) return;
  r.gravelPlacements[idx].depth = val;
}

function startCRGravelDraw(reachId, idx) {
  var we = getActiveWE(); if (!we) return;
  var r = getCR(we, reachId);
  if (!r || !r.sowLayers['pc-reach'] || !r.sowLayers['pc-reach'].layer) {
    setMapHint('Draw the reach line first before adding gravel placements.');
    setTimeout(function(){setMapHint('');}, 3000);
    return;
  }
  if (lineEditing) cancelLineEdit();
  ppDrawing = null; sowDrawing = null;
  crDrawing = {reachId: reachId, key: 'pc-gravel', geo: 'gravel-perp', label: 'Gravel placement', weId: we.id, gravelIdx: idx, clicks: []};
  drawPts = [];
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint('Click to mark the <b>start</b> of gravel placement (1 of 2)');
}

function crGravelPerpendicularLine(latlng, r) {
  var sl = r.sowLayers['pc-reach']; if (!sl || !sl.layer) return null;
  var reachPts = sl.layer.getLatLngs();
  if (reachPts.length && Array.isArray(reachPts[0])) reachPts = reachPts[0];
  if (!reachPts || reachPts.length < 2) return null;

  // Find nearest reach segment
  var bestDist = Infinity, bestA = null, bestB = null;
  for (var i = 0; i < reachPts.length - 1; i++) {
    var a = reachPts[i], b = reachPts[i+1];
    var near = nearestOnSegment(latlng, a, b);
    var d = Math.sqrt(Math.pow(latlng.lat-near.lat,2)+Math.pow(latlng.lng-near.lng,2));
    if (d < bestDist) { bestDist = d; bestA = a; bestB = b; }
  }
  if (!bestA) return null;

  // Snap to nearest point on segment
  var snapped = nearestOnSegment(latlng, bestA, bestB);

  // Perpendicular with cosLat correction — same as chuPerpendicularLine
  var toRad = function(x){ return x * Math.PI / 180; };
  var midLat = (bestA.lat + bestB.lat) / 2;
  var cosLat = Math.cos(toRad(midLat));
  var dLat = bestB.lat - bestA.lat;
  var dLng = (bestB.lng - bestA.lng) * cosLat;
  var len = Math.sqrt(dLat*dLat + dLng*dLng);
  if (len < 1e-10) return null;
  var perpLat = -dLng / len;
  var perpLng =  dLat / len / cosLat;

  // Scale like chuPerpendicularLine: 3x channel half-width
  var avgWM = crAvgWidth(r);
  var ext;
  if (avgWM) {
    ext = (avgWM / 2 * 3) / 111320;
  } else {
    var areaSL2 = r.sowLayers['pc-area'];
    ext = 0.0003;
    if (areaSL2 && areaSL2.layer) {
      var aLls2 = areaSL2.layer.getLatLngs();
      var aPts2 = (aLls2.length && Array.isArray(aLls2[0])) ? aLls2[0] : aLls2;
      if (aPts2 && aPts2.length > 2) {
        var aLats2 = aPts2.map(function(p){return p.lat;});
        var aLngs2 = aPts2.map(function(p){return p.lng;});
        ext = Math.min(
          Math.max.apply(null,aLats2)-Math.min.apply(null,aLats2),
          Math.max.apply(null,aLngs2)-Math.min.apply(null,aLngs2)
        ) * 1.5;
      }
    }
  }

  return [
    L.latLng(snapped.lat + perpLat * ext, snapped.lng + perpLng * ext),
    L.latLng(snapped.lat - perpLat * ext, snapped.lng - perpLng * ext)
  ];
}

// Bearing in degrees (0=north, 90=east) from point a to point b.
function ptBearing(a, b) {
  var y = Math.sin((b.lng-a.lng)*Math.PI/180) * Math.cos(b.lat*Math.PI/180);
  var x = Math.cos(a.lat*Math.PI/180)*Math.sin(b.lat*Math.PI/180) -
          Math.sin(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.cos((b.lng-a.lng)*Math.PI/180);
  return Math.atan2(y, x) * 180/Math.PI;
}
function bearingDiff(a, b) {
  var d = Math.abs(a-b) % 360;
  return d > 180 ? 360-d : d;
}

function buildConnectedChains(features) {
  // Stitch NHD segments into continuous chains by matching endpoints
  var segs = features.map(function(feat) {
    var pts = [];
    if (feat.geometry && feat.geometry.paths) {
      feat.geometry.paths.forEach(function(path){
        path.forEach(function(c){ pts.push(L.latLng(c[1], c[0])); });
      });
    }
    return {feat: feat, pts: pts, used: false};
  }).filter(function(s){ return s.pts.length >= 2; });

  var chains = [];
  var SNAP = 0.0002; // ~20m snapping tolerance in degrees

  function ptClose(a, b) {
    return Math.abs(a.lat-b.lat) < SNAP && Math.abs(a.lng-b.lng) < SNAP;
  }

  function findMatches(pts, usedFlags) {
    var chainEnd = pts[pts.length-1], chainStart = pts[0];
    var n = pts.length;
    var endBearing = ptBearing(pts[Math.max(0,n-2)], chainEnd);
    var startBearing = ptBearing(pts[1], chainStart);
    var endMatches = [], startMatches = [];
    segs.forEach(function(s, idx) {
      if (usedFlags[idx]) return;
      var sn = s.pts.length;
      if (ptClose(chainEnd, s.pts[0])) endMatches.push({seg:s, idx:idx, reversed:false, bearing: ptBearing(s.pts[0], s.pts[1])});
      else if (ptClose(chainEnd, s.pts[sn-1])) endMatches.push({seg:s, idx:idx, reversed:true, bearing: ptBearing(s.pts[sn-1], s.pts[sn-2])});
      if (ptClose(chainStart, s.pts[sn-1])) startMatches.push({seg:s, idx:idx, reversed:false, bearing: ptBearing(s.pts[sn-1], s.pts[sn-2])});
      else if (ptClose(chainStart, s.pts[0])) startMatches.push({seg:s, idx:idx, reversed:true, bearing: ptBearing(s.pts[0], s.pts[1])});
    });
    return {endMatches: endMatches, startMatches: startMatches, endBearing: endBearing, startBearing: startBearing};
  }

  function straightestPick(matches, incomingBearing) {
    var best = matches[0], bestDiff = Infinity;
    matches.forEach(function(m) {
      var diff = bearingDiff(m.bearing, incomingBearing);
      if (diff < bestDiff) { bestDiff = diff; best = m; }
    });
    return best;
  }

  // Cheap, turn-angle-only walk used purely to ESTIMATE how far a candidate
  // continuation could reach (never touches the real used[] flags) — lets
  // pickBestMatch compare "how much river is actually this way" between
  // candidates at a real fork, not just each candidate's own turn angle.
  // Bounded (200 segments) as a sanity guard; real fetches are a few dozen.
  function lookaheadLength(startPts, usedFlags) {
    var localUsed = usedFlags.slice();
    var pts = startPts;
    var changed = true, guard = 0;
    while (changed && guard++ < 200) {
      changed = false;
      var found = findMatches(pts, localUsed);
      if (found.endMatches.length) {
        var m = straightestPick(found.endMatches, found.endBearing);
        pts = m.reversed ? pts.concat(m.seg.pts.slice(0,-1).reverse()) : pts.concat(m.seg.pts.slice(1));
        localUsed[m.idx] = true; changed = true;
      } else if (found.startMatches.length) {
        var m2 = straightestPick(found.startMatches, found.startBearing);
        pts = m2.reversed ? m2.seg.pts.slice().reverse().concat(pts.slice(1)) : m2.seg.pts.concat(pts.slice(1));
        localUsed[m2.idx] = true; changed = true;
      }
    }
    return pts.length;
  }

  // Where a river splits around an island, the braid's two ends are each a
  // junction shared by 3+ segments (trunk + both braids) — walking down one
  // braid arrives back at a point that ALSO matches the sibling braid's far
  // end. Taking whichever candidate segment happened to match first (the old
  // behavior) could walk down one braid then double back up the other, since
  // both its ends coincide with the junction — producing a chain that
  // reverses on itself instead of continuing to the trunk below the island
  // (confirmed via a synthetic braided-segment test: the naive version
  // produced trunkAbove->braidLeft->braidRight, skipping trunkBelow entirely).
  // Prefer whichever continues most closely in the direction the chain was
  // already heading — a real reach doesn't reverse itself.
  //
  // Turn angle alone isn't reliable at every junction, though: confirmed live
  // on the Willamette near a confluence, where a short cross-channel connector
  // happened to continue straighter (smaller turn) than the true, much-longer
  // north-south mainstem — so a click clearly south of the junction, on the
  // unambiguous single channel, still resolved to the wrong short spur once
  // the walk reached that node. Mainstemid can't reliably arbitrate this
  // either: the segment right at a confluence can itself be natively tagged
  // with either river's id, so "prefer the seed's own mainstem" can just as
  // easily reinforce the wrong choice. What's actually diagnostic is length —
  // a real mainstem continues much further than a short creek-mouth connector
  // or cross-channel stub. Only let a decisive (2x) length advantage override
  // turn angle, so this doesn't fight the (comparable-length) island/braid
  // case above, which turn angle already handles correctly.
  function pickBestMatch(matches, incomingBearing, usedFlags) {
    if (matches.length === 1) return matches[0];
    var straight = straightestPick(matches, incomingBearing);
    var scored = matches.map(function(m) {
      var orientedPts = m.reversed ? m.seg.pts.slice().reverse() : m.seg.pts.slice();
      var localUsed = usedFlags.slice(); localUsed[m.idx] = true;
      return {m: m, len: lookaheadLength(orientedPts, localUsed)};
    });
    var straightLen = scored.filter(function(s){ return s.m === straight; })[0].len;
    var longest = scored.reduce(function(a,b){ return b.len > a.len ? b : a; });
    if (longest.len >= straightLen * 2) return longest.m;
    return straight;
  }

  // Process seeds longest-potential-first, not in whatever order the API
  // happened to return them. A shared junction segment can only ever be
  // claimed by whichever chain reaches it first — pickBestMatch only
  // arbitrates when two live candidates are both still unused at the SAME
  // step, but a short spur processed as an early seed can walk up to and
  // consume the junction segment before the real (longer) mainstem's own
  // seed is ever tried, with no "choice" ever presented to pickBestMatch at
  // all. Confirmed live: pickBestMatch's length-aware tie-break made no
  // difference here because the split had already happened via seed order,
  // not a live comparison. Estimating each segment's reachable length up
  // front (against the untouched network) and building in that order lets
  // the real mainstem claim shared junctions first.
  var seedOrder = segs.map(function(s, i){ return i; });
  seedOrder.sort(function(a, b) {
    var la = lookaheadLength(segs[a].pts.slice(), segs.map(function(s, i){ return i === a; }));
    var lb = lookaheadLength(segs[b].pts.slice(), segs.map(function(s, i){ return i === b; }));
    return lb - la;
  });

  seedOrder.forEach(function(seedIdx) {
    var seed = segs[seedIdx];
    if (seed.used) return;
    seed.used = true;
    var chain = {pts: seed.pts.slice(), features: [seed.feat]};

    var changed = true;
    while (changed) {
      changed = false;
      var usedFlags = segs.map(function(s){ return s.used; });
      var found = findMatches(chain.pts, usedFlags);

      // Grow one end per pass (favoring forward growth) — the outer while
      // loop still reaches a fixed point, this just makes each step's choice
      // direction-aware instead of taking whichever end matched first.
      if (found.endMatches.length) {
        var m = pickBestMatch(found.endMatches, found.endBearing, usedFlags);
        chain.pts = m.reversed
          ? chain.pts.concat(m.seg.pts.slice(0,-1).reverse())
          : chain.pts.concat(m.seg.pts.slice(1));
        chain.features.push(m.seg.feat); m.seg.used = true; changed = true;
      } else if (found.startMatches.length) {
        var m2 = pickBestMatch(found.startMatches, found.startBearing, usedFlags);
        chain.pts = m2.reversed
          ? m2.seg.pts.slice().reverse().concat(chain.pts.slice(1))
          : m2.seg.pts.concat(chain.pts.slice(1));
        chain.features.push(m2.seg.feat); m2.seg.used = true; changed = true;
      }
    }
    chains.push(chain);
  });

  // Sort chains by length descending
  chains.sort(function(a,b){ return b.pts.length - a.pts.length; });
  return chains;
}

// ── Reach trimming mode ───────────────────────────────────────────────────
var reachTrimming = false;
var reachTrimPts  = null;   // full pts of selected waterway
var reachTrimLayer = null;  // preview highlight layer
var reachTrimClicks = [];   // [upstream click latlng, downstream click latlng]

// ── Pre-trim extend step ───────────────────────────────────────────────────
var preReachExtend = false;   // true while user is in pre-trim extend mode
var preReachPts = null;       // accumulated pts before trimming

function enterPreTrimStep(pts, skipFit) {
  // Show the waterway and offer extend-before-trim
  preReachPts = pts;
  preReachExtend = false;
  if (reachTrimLayer) map.removeLayer(reachTrimLayer);
  reachTrimLayer = L.polyline(pts, {color:'#1a9abf', weight:3, dashArray:'6,4', interactive:false}).addTo(map);
  if (!skipFit) map.fitBounds(L.polyline(pts).getBounds(), {padding:[60,60]});
  setMapHint('Wrong stream? Click <b>Try different stream</b> in the sidebar. Otherwise extend if needed, then click <b>Pick endpoints</b>');
  // Refresh sidebar to show the pre-trim panel
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  var we = getActiveWE(); if (!we) return;
  if (!we.ppData['reach_len']) we.ppData['reach_len'] = {};
  we.ppData['reach_len']._preTrim = true;
  we.ppData['reach_len']._preTrimPts = pts;
  // A fresh selection shouldn't inherit "Cancel extend" as its button label
  // from whatever a prior selection on this SAME reach_len object left set —
  // see redetectReach() for the same fix, needed for any path (not just
  // "Try different stream") that lands here after extend mode was used once.
  we.ppData['reach_len']._preTrimExtending = false;
  renderPMRow(m);
  if (wizardMode) renderWizardStep();
}

function preTrimExtendClick(latlng) {
  // Same as reachExtendClick but appends to preReachPts instead of committed reach
  var we = getActiveWE(); if (!we) return;

  // If the reach we're extending came from a waterbody polygon (a wide river with no
  // flowlines — see reachAutoClickFeature), extending it by searching for real flowline
  // segments to connect to (below) essentially never works: the existing reach is a
  // synthesized centerline, not a point on any real NHD flowline, so it rarely sits
  // within the flowline-connect tolerance of anything, and a genuinely wide river often
  // has no nearby flowlines to find at all. So instead, grow the SAME polygon-derived
  // centerline out to the new click.
  var wbGeometry = we.ppData['reach_len'] && we.ppData['reach_len']._wbGeometry;
  if (wbGeometry) {
    var clickLL = L.latLng(latlng.lat, latlng.lng);
    var existPts = preReachPts || (we.ppData['reach_len'] && we.ppData['reach_len']._preTrimPts);
    if (!existPts) {
      setMapHint('No stream found nearby — click elsewhere or proceed to Pick endpoints');
      return;
    }

    // Anchor the new segment's bank-walk AT THE REACH'S OWN ENDPOINT nearest the
    // click (not at the click itself), sized to comfortably span the gap to the
    // click. Deriving two independently-seeded windows and just connecting whichever
    // endpoints came out closest — the previous approach — drew a straight line
    // across the real gap between them whenever the click was far enough that the
    // windows didn't naturally overlap (a wide, gently-curving river makes that easy
    // to trigger with an ordinary "extend further" click). Anchoring here means the
    // new segment starts at the existing endpoint by construction, so there's no gap
    // to accidentally straight-line across.
    var reachStart = existPts[0], reachEnd = existPts[existPts.length - 1];
    var dStart = reachStart.distanceTo(clickLL), dEnd = reachEnd.distanceTo(clickLL);
    var extendFromStart = dStart < dEnd;
    var anchorLL = extendFromStart ? reachStart : reachEnd;
    var straightDist = anchorLL.distanceTo(clickLL);
    // 2.5x the straight-line distance covers real river sinuosity between the two
    // points; clamp to a sane range so a click right next to the reach doesn't
    // shrink the walk below the base radius, and a wild click can't request an
    // enormous walk across most of a watershed-scale ring.
    var radius = Math.min(20000, Math.max(3000, straightDist * 2.5));

    // Prefer a real, authoritative Waterbody Connector flowline over our own
    // synthesized centerline here too (see reachAutoClickFeature) — try it first,
    // fall back to deriveWbCenterlinePts if none covers this stretch.
    setMapHint('Looking for a mapped stream centerline...');
    fetchWbConnectorCenterline(clickLL, radius).then(function(connectorPts) {
      var newPts = connectorPts || deriveWbCenterlinePts(wbGeometry, clickLL, {seedLL: anchorLL, radius: radius});
      if (!newPts || newPts.length < 2) {
        setMapHint('No stream found nearby — click elsewhere or proceed to Pick endpoints');
        return;
      }

      // Trim the new window to just the stretch between the anchor and the click —
      // the walk covers `radius` in both directions from the anchor (or a connector
      // chain can extend well past both ends), so whatever's beyond the click, or
      // behind the anchor, is redundant with the existing reach and must be dropped.
      var distsToAnchor = newPts.map(function(p) { return p.distanceTo(anchorLL); });
      var distsToClick = newPts.map(function(p) { return p.distanceTo(clickLL); });
      var anchorIdx = 0, minA = distsToAnchor[0];
      for (var ai = 1; ai < distsToAnchor.length; ai++) if (distsToAnchor[ai] < minA) { minA = distsToAnchor[ai]; anchorIdx = ai; }
      var clickIdx = 0, minC = distsToClick[0];
      for (var ci = 1; ci < distsToClick.length; ci++) if (distsToClick[ci] < minC) { minC = distsToClick[ci]; clickIdx = ci; }
      var segment = anchorIdx <= clickIdx ? newPts.slice(anchorIdx, clickIdx + 1) : newPts.slice(clickIdx, anchorIdx + 1).slice().reverse();

      // Sanity check: the trimmed segment's own end should actually be near the
      // anchor — if the walk (or connector chain) didn't reach back to it, don't
      // silently draw whatever gap resulted.
      var MAX_CONNECT_GAP_M = 500;
      if (segment.length < 2 || segment[0].distanceTo(anchorLL) > MAX_CONNECT_GAP_M) {
        setMapHint('That\'s too far from your reach to connect cleanly — click closer to one end, or Pick endpoints');
        return;
      }

      var newSegmentOnly = segment.slice(1); // drop the duplicate anchor point itself
      var combinedPts = extendFromStart
        ? newSegmentOnly.slice().reverse().concat(existPts)
        : existPts.concat(newSegmentOnly);

      preReachPts = combinedPts;
      if (reachTrimLayer) map.removeLayer(reachTrimLayer);
      reachTrimLayer = L.polyline(combinedPts, {color:'#1a9abf', weight:3, dashArray:'6,4', interactive:false}).addTo(map);
      we.ppData['reach_len']._preTrimPts = combinedPts;
      // Stay in extend mode so the user can keep adding without re-clicking the button
      preReachExtend = true;
      we.ppData['reach_len']._preTrimExtending = true;
      setMapHint('Segment added — click further along the stream to keep extending, or click <b>Pick endpoints</b> in the sidebar');
      var mWb = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
      renderPMRow(mWb);
      if (wizardMode) renderWizardStep();
    });
    return;
  }

  setMapHint('Querying NHD for nearby segments...');

  var existPts0 = preReachPts || (getActiveWE() && getActiveWE().ppData['reach_len'] && getActiveWE().ppData['reach_len']._preTrimPts);
  if (!existPts0) return;
  var clickLL = L.latLng(latlng.lat, latlng.lng);
  var reachStart0 = existPts0[0], reachEnd0 = existPts0[existPts0.length - 1];
  var anchorLL = reachStart0.distanceTo(clickLL) < reachEnd0.distanceTo(clickLL) ? reachStart0 : reachEnd0;
  var radius = Math.min(20000, Math.max(1000, anchorLL.distanceTo(clickLL) * 2.5));
  var preferredMainstemId = (getActiveWE() && getActiveWE().ppData['reach_len'] && getActiveWE().ppData['reach_len']._mainstemId) || null;

  findExtendMatch(clickLL, anchorLL, radius, existPts0, preferredMainstemId).then(function(trimmed) {
    clearReachAutoLayers(); // clear any previous preview before showing new one
    if (!trimmed) {
      setMapHint('That\'s already part of your reach, or doesn\'t connect — click further along a highlighted segment, past the existing reach\'s end');
      showStreamExtendCandidates(preTrimExtendClick);
      return;
    }

    // See reachExtendClick() — a tightly fit-zoomed view (from a short original
    // reach) can put a genuinely new, valid segment entirely outside the current
    // view. Grow (never shrink) the view to include it.
    var newBounds = L.latLngBounds(trimmed.newSegmentOnly);
    if (!map.getBounds().contains(newBounds)) {
      map.fitBounds(newBounds.extend(map.getBounds()), {padding:[60,60]});
    }

    // Prepend the anchor — see reachExtendClick() for why: newSegmentOnly can be
    // a single point, and a 1-point Leaflet polyline renders nothing and has no
    // hit area at all (confirmed live as an orange dot with no line, click does
    // nothing). Always drawing from the anchor guarantees 2+ points, so the line
    // itself is always visible — no separate end marker needed.
    // Weight 6 (vs. the weight-3 candidate highlight) — a short find (a few tens
    // of meters) could otherwise be nearly invisible against a large river view,
    // exactly the "I see nothing orange" report.
    var previewPts = [anchorLL].concat(trimmed.newSegmentOnly);
    var preview = L.polyline(previewPts, {color:'#c07820', weight:6, opacity:0.95, interactive:false}).addTo(map);
    reachAutoLayers.push(preview);
    // Invisible, wider companion carries the click/hover — see note above.
    var previewHit = L.polyline(previewPts, {weight:20, opacity:0.001, interactive:true})
      .bindTooltip('Append stream segment — click to confirm').addTo(map);
    reachAutoLayers.push(previewHit);

    previewHit.on('click', function(e) {
      L.DomEvent.stop(e);
      clearReachAutoLayers();
      preReachPts = trimmed.combinedPts;
      if (reachTrimLayer) map.removeLayer(reachTrimLayer);
      reachTrimLayer = L.polyline(trimmed.combinedPts, {color:'#1a9abf', weight:3, dashArray:'6,4', interactive:false}).addTo(map);
      var we2 = getActiveWE(); if (!we2) return;
      we2.ppData['reach_len']._preTrimPts = trimmed.combinedPts;
      // Stay in extend mode so user can keep adding without re-clicking the button
      preReachExtend = true;
      we2.ppData['reach_len']._preTrimExtending = true;
      setMapHint('Segment added — click another highlighted stream to keep extending, or click <b>Pick endpoints</b> in the sidebar');
      showStreamExtendCandidates(preTrimExtendClick);
      var m2 = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
      renderPMRow(m2);
    });

    setMapHint('Click the orange segment to append it, or click elsewhere for a different one');
  }).catch(function() {
    setMapHint('Could not reach USGS NHD — try again');
  });
}

function startPreTrimExtend() {
  preReachExtend = true;
  document.getElementById('mapwrap').classList.add('drawing');
  var we = getActiveWE(); if (!we) return;

  // A reach built from a waterbody polygon (a wide river with no ordinary flowlines —
  // see reachAutoClickFeature) has no candidate segments to light up: preTrimExtendClick
  // just grows the SAME polygon-derived centerline toward wherever you click next, no
  // pre-highlighted flowlines involved. Left with only the generic hint below, that
  // read as "click a highlighted segment" with nothing highlighted anywhere on the
  // map — reported as "append isn't working, no more streams show up." Outline the
  // river polygon itself so there's something to click on, and say so.
  var wbGeometry = we.ppData['reach_len']._wbGeometry;
  if (wbGeometry && wbGeometry.rings && wbGeometry.rings[0]) {
    var outlinePts = wbGeometry.rings[0].map(function(c){ return L.latLng(c[1], c[0]); });
    var outlineLyr = L.polygon(outlinePts, {
      color: '#00d4ff', weight: 2, opacity: 0.6,
      fillColor: '#00d4ff', fillOpacity: 0.05,
      interactive: false
    }).addTo(map);
    reachAutoLayers.push(outlineLyr);
    setMapHint('Click anywhere on the highlighted river to extend your reach toward that point');
  } else {
    setMapHint('Click a highlighted stream segment to append it to the highlighted reach');
    showStreamExtendCandidates(preTrimExtendClick);
  }

  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  we.ppData['reach_len']._preTrimExtending = true;
  renderPMRow(m);
}

function cancelPreTrimExtend() {
  preReachExtend = false;
  clearReachAutoLayers();
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('Wrong stream? Click <b>Try different stream</b> in the sidebar. Otherwise extend if needed, then click <b>Pick endpoints</b>');
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  var we = getActiveWE(); if (!we) return;
  we.ppData['reach_len']._preTrimExtending = false;
  renderPMRow(m);
}

function proceedToTrim() {
  var we = getActiveWE(); if (!we) return;
  var pts = preReachPts || (we.ppData['reach_len'] && we.ppData['reach_len']._preTrimPts);
  if (!pts) return;
  we.ppData['reach_len']._preTrim = false;
  we.ppData['reach_len']._preTrimPts = null;
  preReachPts = null;
  preReachExtend = false;
  if (reachTrimLayer) { map.removeLayer(reachTrimLayer); reachTrimLayer = null; }
  clearReachAutoLayers();
  setTimeout(function(){ startReachTrimMode(pts); }, 50);
}

function cancelPreTrimStep() {
  var we = getActiveWE(); if (!we) return;
  preReachPts = null;
  preReachExtend = false;
  if (we.ppData['reach_len']) {
    we.ppData['reach_len']._preTrim = false;
    we.ppData['reach_len']._preTrimPts = null;
  }
  if (reachTrimLayer) { map.removeLayer(reachTrimLayer); reachTrimLayer = null; }
  clearReachAutoLayers();
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  renderPMRow(m);
  if (wizardMode) renderWizardStep();
}

function redetectReach() {
  // Cancel pre-trim and immediately re-enter auto-detect mode
  var we = getActiveWE(); if (!we) return;
  preReachPts = null;
  preReachExtend = false;
  if (we.ppData['reach_len']) {
    we.ppData['reach_len']._preTrim = false;
    we.ppData['reach_len']._preTrimPts = null;
    we.ppData['reach_len']._autoResults = null;
    // Otherwise a reach picked here inherits "Cancel extend" as its button
    // label from whatever a PRIOR selection left behind — the wizard panel
    // reads this flag directly (see renderWizardStep's reach_len case), not
    // the preReachExtend global reset above.
    we.ppData['reach_len']._preTrimExtending = false;
  }
  if (reachTrimLayer) { map.removeLayer(reachTrimLayer); reachTrimLayer = null; }
  clearReachAutoLayers();
  startReachAutoDetect();
}

function startReachTrimMode(pts) {
  var we = getActiveWE(); if (!we) return;
  reachTrimming = true;
  reachTrimPts = pts;
  reachTrimClicks = [];
  // Show full waterway as dashed preview
  if (reachTrimLayer) map.removeLayer(reachTrimLayer);
  reachTrimLayer = L.polyline(pts, {color:'#1a9abf', weight:3, dashArray:'6,4', interactive:false}).addTo(map);
  document.getElementById('mapwrap').classList.add('drawing');
  setMapHint('Click to mark one <b>end</b> of your reach (1 of 2)');
}

function cancelReachTrimMode() {
  reachTrimming = false;
  reachTrimPts = null;
  reachTrimClicks = [];
  if (reachTrimLayer) { map.removeLayer(reachTrimLayer); reachTrimLayer = null; }
  clearPreview();
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
}

function reachTrimClick(latlng) {
  if (!reachTrimPts) return;
  reachTrimClicks.push(latlng);
  if (reachTrimClicks.length === 1) {
    // Draw a hash tick mark perpendicular to the waterway at the clicked point
    var seg = nearestSegmentOnLine(reachTrimPts, latlng);
    var snap = nearestPointOnLine(reachTrimPts, latlng);
    if (seg && snap) {
      var toRad = function(x){return x*Math.PI/180;};
      var cosLat = Math.cos(toRad(snap.lat));
      var dLat = seg.b.lat - seg.a.lat;
      var dLng = (seg.b.lng - seg.a.lng) * cosLat;
      var len = Math.sqrt(dLat*dLat + dLng*dLng);
      if (len > 1e-10) {
        var perpLat = -dLng / len;
        var perpLng =  dLat / len / cosLat;
        var ext = 0.0003;
        var p1 = L.latLng(snap.lat + perpLat*ext, snap.lng + perpLng*ext);
        var p2 = L.latLng(snap.lat - perpLat*ext, snap.lng - perpLng*ext);
        var tick = L.polyline([p1, p2], {color:'#c07820', weight:4, interactive:false}).addTo(map);
        reachTrimClicks[0]._tick = tick;
      }
    }
    setMapHint('Now click the <b>other end</b> of your reach (2 of 2)');
  } else if (reachTrimClicks.length === 2) {
    // Remove tick marks
    if (reachTrimClicks[0]._tick) map.removeLayer(reachTrimClicks[0]._tick);
    var trimmed = trimLineToClicks(reachTrimPts, reachTrimClicks[0], reachTrimClicks[1]);
    cancelReachTrimMode();
    commitAutoReach(trimmed);
  }
}

function reachTrimMove(latlng) {
  if (!reachTrimming || !reachTrimPts) return;
  clearPreview();
  // Show perpendicular line at cursor position snapped to waterway
  var nearest = nearestPointOnLine(reachTrimPts, latlng);
  if (!nearest) return;
  // Draw a small crosshair perpendicular indicator
  var toRad = function(x){return x*Math.PI/180;};
  var seg = nearestSegmentOnLine(reachTrimPts, latlng);
  if (!seg) return;
  var cosLat = Math.cos(toRad(nearest.lat));
  var dLat = seg.b.lat - seg.a.lat;
  var dLng = (seg.b.lng - seg.a.lng) * cosLat;
  var len = Math.sqrt(dLat*dLat + dLng*dLng);
  if (len < 1e-10) return;
  var perpLat = -dLng / len;
  var perpLng =  dLat / len / cosLat;
  var ext = 0.0008;
  var p1 = L.latLng(nearest.lat + perpLat*ext, nearest.lng + perpLng*ext);
  var p2 = L.latLng(nearest.lat - perpLat*ext, nearest.lng - perpLng*ext);
  drawPreview = L.polyline([p1, p2], {color:'#ff3333', weight:2.5, dashArray:'5,3', interactive:false}).addTo(map);
}

// Find nearest point on a polyline to latlng
function nearestPointOnLine(pts, latlng) {
  var best = null, bestD = Infinity;
  for (var i = 0; i < pts.length-1; i++) {
    var n = nearestOnSegment(latlng, pts[i], pts[i+1]);
    var d = Math.pow(n.lat-latlng.lat,2)+Math.pow(n.lng-latlng.lng,2);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

function nearestSegmentOnLine(pts, latlng) {
  var best = null, bestD = Infinity;
  for (var i = 0; i < pts.length-1; i++) {
    var n = nearestOnSegment(latlng, pts[i], pts[i+1]);
    var d = Math.pow(n.lat-latlng.lat,2)+Math.pow(n.lng-latlng.lng,2);
    if (d < bestD) { bestD = d; best = {a: pts[i], b: pts[i+1]}; }
  }
  return best;
}

// Trim a polyline to the segment between two clicked points
function trimLineToClicks(pts, click1, click2) {
  // Find nearest point on line for each click
  var t1 = nearestParamOnLine(pts, click1);
  var t2 = nearestParamOnLine(pts, click2);
  if (t1 > t2) { var tmp = t1; t1 = t2; t2 = tmp; }

  // Walk segments, collecting points between t1 and t2
  var result = [];
  var cumLen = 0;
  var totalLen = 0;
  // compute total param range
  for (var i = 0; i < pts.length-1; i++) {
    totalLen += Math.sqrt(Math.pow(pts[i+1].lat-pts[i].lat,2)+Math.pow(pts[i+1].lng-pts[i].lng,2));
  }
  var segStart = 0;
  for (var i = 0; i < pts.length-1; i++) {
    var segLen = Math.sqrt(Math.pow(pts[i+1].lat-pts[i].lat,2)+Math.pow(pts[i+1].lng-pts[i].lng,2));
    var segEnd = segStart + segLen;
    var tStart = segStart / totalLen, tEnd = segEnd / totalLen;
    if (tEnd < t1 || tStart > t2) { segStart = segEnd; continue; }
    if (result.length === 0) {
      // Add the interpolated start point
      var frac = (t1 - tStart) / (tEnd - tStart);
      frac = Math.max(0, Math.min(1, frac));
      result.push(L.latLng(pts[i].lat + frac*(pts[i+1].lat-pts[i].lat), pts[i].lng + frac*(pts[i+1].lng-pts[i].lng)));
    }
    if (tEnd <= t2) result.push(pts[i+1]);
    else {
      var frac2 = (t2 - tStart) / (tEnd - tStart);
      frac2 = Math.max(0, Math.min(1, frac2));
      result.push(L.latLng(pts[i].lat + frac2*(pts[i+1].lat-pts[i].lat), pts[i].lng + frac2*(pts[i+1].lng-pts[i].lng)));
      break;
    }
    segStart = segEnd;
  }
  return result.length >= 2 ? result : pts;
}

function nearestParamOnLine(pts, latlng) {
  var bestT = 0, bestD = Infinity;
  var totalLen = 0;
  for (var i = 0; i < pts.length-1; i++)
    totalLen += Math.sqrt(Math.pow(pts[i+1].lat-pts[i].lat,2)+Math.pow(pts[i+1].lng-pts[i].lng,2));
  var cum = 0;
  for (var i = 0; i < pts.length-1; i++) {
    var segLen = Math.sqrt(Math.pow(pts[i+1].lat-pts[i].lat,2)+Math.pow(pts[i+1].lng-pts[i].lng,2));
    var n = nearestOnSegment(latlng, pts[i], pts[i+1]);
    var d = Math.pow(n.lat-latlng.lat,2)+Math.pow(n.lng-latlng.lng,2);
    if (d < bestD) {
      bestD = d;
      var frac = segLen > 0 ? Math.sqrt(Math.pow(n.lat-pts[i].lat,2)+Math.pow(n.lng-pts[i].lng,2))/segLen : 0;
      bestT = (cum + frac*segLen) / totalLen;
    }
    cum += segLen;
  }
  return bestT;
}

function commitAutoReach(pts) {
  var we = getActiveWE(); if (!we) return;
  if (we.ppData['reach_len'] && we.ppData['reach_len'].layer && !confirmReachChange(we)) return;
  var clipped = clipPtsToPerimeter(we, pts, 'line');
  if (!clipped) {
    setMapHint('That stream falls entirely outside your project boundary — not saved.');
    return;
  }
  pts = clipped;
  if (!we.ppData['reach_len']) we.ppData['reach_len'] = {};
  if (we.ppData['reach_len'].layer) map.removeLayer(we.ppData['reach_len'].layer);
  var layer = L.polyline(pts, {color:mapColor('reach'), weight:2.5, dashArray:PRE_PROJECT_DASH, interactive:true}).bindTooltip('Reach length').addTo(map);
  we.ppData['reach_len'].layer = layer;
  we.ppData['reach_len'].valueM = geoLen(pts);
  we.ppData['reach_len']._autoDetecting = false;
  we.ppData['reach_len']._autoResults = null;
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  renderPMRow(m); rerenderCalcs(); updatePPProgress(); updateSOWCalcs();
  updateAreaChBuffer(we); updateAreaFpBuffer(we);
  addReachArrow(we);
  updateWELabel(we, true);
  setTimeout(function(){ fetchElevationProfile(we); }, 300);
  // No zoom change — stay at current view
}

function acceptAutoReach(idx) {
  var we = getActiveWE(); if (!we) return;
  var results = we.ppData['reach_len'] && we.ppData['reach_len']._autoResults;
  if (!results || !results[idx]) return;
  var pts = results[idx].pts;
  clearReachAutoLayers();
  reachAutoDetecting = false;
  we.ppData['reach_len']._autoDetecting = false;
  // Remember which real-world river/mainstem this reach is on, so a later
  // "Add more stream"/"Extend reach" can prefer it over a nearby tributary or
  // side channel that happens to pass closer to the click — see
  // showStreamExtendCandidates()/fetchStreamChainNear().
  we.ppData['reach_len']._mainstemId = results[idx].mainstemId || null;
  we.ppData['reach_len']._autoResults = null;
  document.getElementById('mapwrap').classList.remove('drawing');
  setMapHint('');
  var m = PP_DEFS.filter(function(x){return x.id==='reach_len';})[0];
  renderPMRow(m);
  // Enter pre-trim step so user can extend before picking endpoints
  setTimeout(function() { enterPreTrimStep(pts); }, 50);
}

// Clip a polyline to a polygon, returning only the interior segment(s)
function clipLineToPolygon(linePts, polyPts) {
  if (!linePts || linePts.length < 2 || !polyPts || polyPts.length < 3) return linePts;

  function ptInPoly(p, poly) {
    var inside = false;
    for (var i = 0, j = poly.length-1; i < poly.length; j = i++) {
      var xi=poly[i].lng, yi=poly[i].lat, xj=poly[j].lng, yj=poly[j].lat;
      if (((yi>p.lat)!==(yj>p.lat)) && (p.lng < (xj-xi)*(p.lat-yi)/(yj-yi)+xi)) inside=!inside;
    }
    return inside;
  }

  function segPolyIntersections(p1, p2, poly) {
    var hits = [];
    for (var i = 0; i < poly.length; i++) {
      var p3 = poly[i], p4 = poly[(i+1)%poly.length];
      var d1={lat:p2.lat-p1.lat,lng:p2.lng-p1.lng};
      var d2={lat:p4.lat-p3.lat,lng:p4.lng-p3.lng};
      var cross=d1.lat*d2.lng-d1.lng*d2.lat;
      if(Math.abs(cross)<1e-12) continue;
      var t=((p3.lat-p1.lat)*d2.lng-(p3.lng-p1.lng)*d2.lat)/cross;
      var u=((p3.lat-p1.lat)*d1.lng-(p3.lng-p1.lng)*d1.lat)/cross;
      if(t>1e-10&&t<1-1e-10&&u>=0&&u<=1)
        hits.push({lat:p1.lat+t*d1.lat,lng:p1.lng+t*d1.lng,t:t});
    }
    hits.sort(function(a,b){return a.t-b.t;});
    return hits;
  }

  // Walk the line splitting into continuous interior segments, then return
  // only the longest one. Concatenating all interior segments creates false
  // straight-line jumps between crossing points (the spider-web artifact).
  var segments = [], curSeg = [];
  var inside = ptInPoly(linePts[0], polyPts);
  if (inside) curSeg.push(linePts[0]);

  for (var i = 0; i < linePts.length-1; i++) {
    var hits = segPolyIntersections(linePts[i], linePts[i+1], polyPts);
    hits.forEach(function(h) {
      var pt = L.latLng(h.lat, h.lng);
      if (inside) {
        curSeg.push(pt);          // close current interior segment at exit
        if (curSeg.length >= 2) segments.push(curSeg);
        curSeg = [];
      } else {
        curSeg = [pt];            // start new interior segment at entry
      }
      inside = !inside;
    });
    if (inside) curSeg.push(linePts[i+1]);
  }
  if (curSeg.length >= 2) segments.push(curSeg);

  if (!segments.length) return null;

  // Pick the longest segment by approximate arc length
  function arcLen(seg) {
    var d = 0;
    for (var k = 1; k < seg.length; k++) {
      var dlat = seg[k].lat - seg[k-1].lat, dlng = seg[k].lng - seg[k-1].lng;
      d += Math.sqrt(dlat*dlat + dlng*dlng);
    }
    return d;
  }
  var longest = segments[0];
  for (var s = 1; s < segments.length; s++) {
    if (arcLen(segments[s]) > arcLen(longest)) longest = segments[s];
  }
  return longest.length >= 2 ? longest : null;
}

// Global keyboard handler
// Note: we-modal / sowmodal / welcome-modal are esa-dialog elements, which handle
// Escape (and focus restore) internally — no manual check needed here for them.
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    if (structStamp) { stopStructStamp(); return; }
    if (lineEditing) { cancelLineEdit(); return; }
    if (reachTrimming) { cancelReachTrimMode(); return; }
    if (preReachExtend) { cancelPreTrimExtend(); return; }
    if (reachExtending) { cancelReachExtend(); return; }
    if (reachAutoDetecting) { cancelReachAutoDetect(); return; }
    if (crDrawing) { crDrawing=null; drawPts=[]; clearPreview(); document.getElementById('mapwrap').classList.remove('drawing'); setMapHint(''); return; }
    if (chuDrawing) { cancelCHUSplit(); return; }
    if (ppChuDrawing) { cancelPPChuSplit(); return; }
    if (ppDrawing) { ppDrawing=null; drawPts=[]; clearPreview(); document.getElementById('mapwrap').classList.remove('drawing'); setMapHint(''); return; }
    if (sowDrawing) { cancelSOWDraw(); if (wizardMode) wizardRefreshIfActive(); return; }
    // Last: Esc collapses the expanded tool (CBFish's expanded views do the same) —
    // but only when nothing above used it, no dialog is open (esa-dialog closes
    // itself on Esc), and focus isn't in a field or select that closes on Esc.
    if (document.querySelector('.msow-page--expanded')
        && !document.querySelector('esa-dialog[open]')
        && !(e.target.closest && e.target.closest('input, textarea, select, esa-select, esa-combobox, esa-text-field, esa-textarea'))) {
      toggleToolExpanded(false);
    }
  }
});
// ── Map events ────────────────────────────────────────────────────────────
function mapClick(e) {
  if(structStamp){stampStructAt(e.latlng);return;}
  if(pendingStructPoint){placeStructPoint(e.latlng);return;}
  if(pendingGravelPoint){placeGravelPoint(e.latlng);return;}
  if(reachTrimming){reachTrimClick(e.latlng);return;}
  if(preReachExtend){preTrimExtendClick(e.latlng);return;}
  if(reachExtending){reachExtendClick(e.latlng);return;}
  if(reachAutoDetecting){
    // If preview layers are showing, clicking empty map reloads for new view
    if(nhdPreviewData){ loadNHDPreview(); return; }
    reachAutoClick(e.latlng);return;
  }
  if(chuDrawing){chuMapClick(e.latlng);return;}
  if(ppChuDrawing){ppChuMapClick(e.latlng);return;}
  if(crDrawing){
    if(crDrawing.geo==='gravel-perp'){
      var we2=getWE(crDrawing.weId);
      var r2=we2&&getCR(we2,crDrawing.reachId);
      if(r2){
        var perpPts=crGravelPerpendicularLine(e.latlng,r2);
        if(perpPts){
          crDrawing.clicks.push({latlng:e.latlng, perp:perpPts});
          if(crDrawing.clicks.length===1){
            // First click — freeze the line and ask for second
            clearPreview();
            if(crDrawing._firstPreview){map.removeLayer(crDrawing._firstPreview);crDrawing._firstPreview=null;}
            crDrawing._firstPreview=L.polyline(perpPts,{color:'#ff3333',weight:2.5,interactive:false}).addTo(map);
            setMapHint('Now click to mark the <b>end</b> of gravel placement (2 of 2)');
          } else {
            // Second click — commit
            finishCRDraw();
          }
        }
      }
      return;
    }
    drawPts.push(e.latlng);
    redraw();
    if(crDrawing.geo==='segment'&&drawPts.length===2){finishCRDraw();return;}
    return;
  }
  if(ppDrawing){
    var m=PP_DEFS.filter(function(x){return x.id===ppDrawing.metricId;})[0];
    if (WIDTH_PERP_METRICS[ppDrawing.metricId] && widthPerpClick(getActiveWE(), e.latlng)) return;
    var clickPt = (m&&(m.id==='fp_poly'||m.id==='pc_fp')) ? snapToPerimeter(getActiveWE(), e.latlng) : e.latlng;
    drawPts.push(clickPt);redraw();
    if((m.multi>0||m.segment)&&drawPts.length===2)finishPPDraw();
    return;
  }
  if(sowDrawing){
    drawPts.push(e.latlng);redraw();
    if(sowDrawing.geo==='segment'&&drawPts.length===2)finishSOWDraw();
    return;
  }
  // No drawing mode claimed the click: identify StreamNet fish distribution if it's on.
  identifyStreamNet(e.latlng);
}
function mapMove(e) {
  if(reachTrimming){reachTrimMove(e.latlng);return;}
  if(chuDrawing){chuMapMove(e.latlng);return;}
  if(ppChuDrawing){ppChuMapMove(e.latlng);return;}
  if(crDrawing && crDrawing.geo==='gravel-perp'){
    clearPreview();
    var we3=getWE(crDrawing.weId);
    var r3=we3&&getCR(we3,crDrawing.reachId);
    if(r3){
      var prev=crGravelPerpendicularLine(e.latlng,r3);
      if(prev){
        // If first click already placed, show it frozen + new preview
        if(crDrawing.clicks && crDrawing.clicks.length===1){
          drawPreview=L.polyline(prev,{color:'#ff3333',weight:2.5,dashArray:'6,4',interactive:false}).addTo(map);
          // Keep first line visible
          if(!crDrawing._firstPreview){
            crDrawing._firstPreview=L.polyline(crDrawing.clicks[0].perp,{color:'#ff3333',weight:2.5,interactive:false}).addTo(map);
          }
        } else {
          drawPreview=L.polyline(prev,{color:'#ff3333',weight:2.5,dashArray:'6,4',interactive:false}).addTo(map);
        }
      }
    }
    return;
  }
  if (ppDrawing && WIDTH_PERP_METRICS[ppDrawing.metricId] && widthPerpMove(getActiveWE(), e.latlng)) return;
  var geo=ppDrawing?PP_DEFS.filter(function(x){return x.id===ppDrawing.metricId;})[0].geo:sowDrawing?sowDrawing.geo:crDrawing?crDrawing.geo:null;
  if(!geo||geo==='point'||drawPts.length===0)return;redraw(e.latlng);
}
// A double-click also fires two ordinary clicks, so the shape being drawn ends in two
// vertices at (nearly) the same spot. Keep the first, drop the repeat.
var DBL_CLICK_SLOP_PX = 8;
function dropDblClickRepeat() {
  var n = drawPts.length;
  if (n < 2) return;
  var a = map.latLngToContainerPoint(drawPts[n-2]), b = map.latLngToContainerPoint(drawPts[n-1]);
  if (a.distanceTo(b) <= DBL_CLICK_SLOP_PX) drawPts.pop();
}
function mapDbl(e) {
  L.DomEvent.stop(e);
  if(chuDrawing){chuMapDbl(e.latlng);return;}
  if(ppChuDrawing){ppChuMapDbl(e.latlng);return;}
  dropDblClickRepeat();
  if(ppDrawing){finishPPDraw();return;}
  if(crDrawing&&crDrawing.geo!=='segment'){
    if(crDrawing.geo==='line'&&drawPts.length>=2)finishCRDraw();
    else if(crDrawing.geo==='polygon'&&drawPts.length>=3)finishCRDraw();
    return;
  }
  if(sowDrawing&&sowDrawing.geo!=='segment'){
    if(sowDrawing.geo==='line'&&drawPts.length>=2)finishSOWDraw();
    else if(sowDrawing.geo==='polygon'&&drawPts.length>=3)finishSOWDraw();
  }
}
function redraw(cursor) {
  clearPreview();
  var sowRef = sowDrawing && getActiveWE() && findFPMultiRef(getActiveWE(), sowDrawing.id);
  var col = (ppDrawing && ppDrawing.metricId === 'pc_fp') ? mapColor('floodplainDesigned')
           : ppDrawing ? (PP_COLOR[PP_DEFS.filter(function(x){return x.id===ppDrawing.metricId;})[0].geo]||'#c07820')
           : (sowDrawing && sowDrawing.id === 'pc-reach') ? pcChannelColor(getActiveWE(), getActiveWE().activePCId)
           : (sowRef && sowRef.key === 'fp_wetland_enhance') ? WETLAND_COLOR.enhance
           : (sowRef && sowRef.key === 'wood') ? mapColor('woodArea')
           : (sowRef && sowRef.key === 'pp_wetland') ? WETLAND_COLOR.existing
           : sowDrawing ? (SOW_COLOR[sowDrawing.geo]||'#999')
           : crDrawing ? '#2a7abf'
           : '#999';
  var geo = ppDrawing ? PP_DEFS.filter(function(x){return x.id===ppDrawing.metricId;})[0].geo
           : sowDrawing ? sowDrawing.geo
           : crDrawing ? crDrawing.geo
           : null;
  var pts=cursor?drawPts.concat([cursor]):drawPts.slice();if(pts.length<2)return;
  previewPL=L.polyline(pts,{color:col,weight:2,dashArray:'5,4',interactive:false}).addTo(map);
  if(geo==='polygon'&&pts.length>=3)previewPG=L.polygon(pts,{color:col,fillColor:col,fillOpacity:.15,weight:1,dashArray:'4,4',interactive:false}).addTo(map);
}
var drawPreview = null;
function clearPreview(){
  if(previewPL){map.removeLayer(previewPL);previewPL=null;}
  if(previewPG){map.removeLayer(previewPG);previewPG=null;}
  if(drawPreview){map.removeLayer(drawPreview);drawPreview=null;}
  if(crDrawing&&crDrawing._firstPreview){map.removeLayer(crDrawing._firstPreview);crDrawing._firstPreview=null;}
}

// ── Wizard panel collapse ───────────────────────────────────────────────────
// Reclaims the wizard column's width for the map — distinct from the retired
// toggleWizardMode() (Guided/Expert switch, dead code, do not touch/fix).
// Collapses just the step-tree accordion (#wizard-panel); the current step's
// own instructions/action button live in #sidebar and stay usable throughout.
function setWizardPanelCollapsed(collapsed){
  var layout=document.getElementById('msow-layout');
  var btn=document.getElementById('wizard-collapse-toggle');
  if(!layout||!btn)return;
  layout.classList.toggle('wizard-collapsed', collapsed);
  btn.setAttribute('aria-expanded', collapsed?'false':'true');
  btn.title=collapsed?'Expand steps panel':'Collapse steps panel';
  btn.setAttribute('aria-label', btn.title);
}
function toggleWizardPanel(){
  var layout=document.getElementById('msow-layout');
  if(!layout)return;
  setWizardPanelCollapsed(!layout.classList.contains('wizard-collapsed'));
}
// Auto-collapse below ~1600px so the map isn't squeezed on laptop-width browser
// windows (not just short ones — see the max-height compaction in
// map-sow.astro for the height axis). The manual toggle above still works
// freely on either side of this breakpoint; crossing it just resets the
// default, the same way a responsive nav re-snaps its menu on resize.
// (1600, not 1200: on a 1366–1536px laptop the step list and the current step's
// panel together took over 40% of the width.)
var wizardNarrowMQ = window.matchMedia('(max-width: 1600px)');
wizardNarrowMQ.addEventListener('change', function(e){ setWizardPanelCollapsed(e.matches); });
setWizardPanelCollapsed(wizardNarrowMQ.matches);

// ── Expand to full screen ────────────────────────────────────────────────────
// CBFish's Expand pattern for grids and Power BI reports: the toolbar's Expand
// makes the tool card fill the window over the site nav and breadcrumb
// (.msow-page--expanded in map-sow.astro), topped by cbf-expanded-view-bar with a
// Collapse button; Esc also collapses (see the global keyboard handler).
// Remembered for the browser session so a reload keeps the user's choice.
function toggleToolExpanded(expanded){
  var page=document.querySelector('.msow-page');
  if(!page)return;
  page.classList.toggle('msow-page--expanded', expanded);
  var bar=document.querySelector('[data-expanded-view-bar]');
  if(bar) bar.hidden=!expanded;
  try{ sessionStorage.setItem('msow-expanded', expanded?'1':''); }catch(e){}
}
try{ if(sessionStorage.getItem('msow-expanded')) toggleToolExpanded(true); }catch(e){}

// Leaflet only re-measures on window resize. The map's box also changes when the
// steps panel collapses, the tool expands, or a breakpoint flips the chrome, so
// watch the box itself — otherwise new space shows as blank grey tiles.
(function(){
  var mapEl=document.getElementById('map');
  if(!mapEl||!window.ResizeObserver)return;
  new ResizeObserver(function(){ if(typeof map!=='undefined'&&map) map.invalidateSize(); }).observe(mapEl);
})();

// The breadcrumb keeps to one line and truncates the long work-element crumb
// (see map-sow.astro), so give it its full name on hover.
document.querySelectorAll('.msow-crumb-strip .esa-breadcrumbs__item:nth-last-child(2) .esa-breadcrumbs__link')
  .forEach(function(a){ a.title=a.textContent.trim(); });

// ── Shape picker: which drawn shapes are on the map ───────────────────────
// Testers needed to see earlier shapes on later steps, and per-step rules kept
// guessing wrong (each special case in applyStepDefaultVisibility exists because
// someone needed something the blanket rule hid). So the legend lists every kind
// of shape actually drawn, with a checkbox each:
//   - a step's own shapes are always shown (checkbox locked) — hiding what you're
//     working on is never useful. Designed reaches are the exception (canHide):
//     with several, hiding some is how you see the one you're drawing;
//   - every other kind starts at the step's default, and a box the user ticks or
//     unticks wins from then on, across steps (shapeVisOverride), until
//     "Reset to step defaults" or Clear all.
//   - kinds flagged stepOnly (the width cross-sections) exist only while measuring:
//     off their own step they're never on the map and have no row to turn them on.
// Kinds are classified by where a shape is stored, not by individual key. A shape
// type added later needs a row in shapeKinds() (there used to be a catch-all "Other
// design shapes" row, which only told people that something had no name).
//
// Designed reaches also have a checkbox each (reachHidden), which hides everything
// belonging to that reach, whatever the kind.
var shapeVisOverride = {}; // kind id -> true/false: the user's explicit choice
var reachHidden = {};      // reach id -> true: hidden with its own legend checkbox

function shapeKindPush(arr, l) { if (l) arr.push(l); }

// Floodplain work drawn as a list of shapes (we.fpMulti[key]), one legend row each.
var FP_WORK_KINDS = [
  {key:'wood',     label:'Wood placement areas', steps:['fp_structures']},
  {key:'grade',    label:'Floodplain grading',  steps:['fp_grading']},
  {key:'road',     label:'Road removal',        steps:['fp_road']},
  {key:'berm',     label:'Berm removal',        steps:['fp_berm']},
  {key:'revet',    label:'Revetment removal',   steps:['fp_revetment']},
  {key:'tailings', label:'Mine tailings removal', steps:['fp_tailings']}
];

function fpMultiLayers(we, key, out) {
  ((we.fpMulti && we.fpMulti[key]) || []).forEach(function(item){
    var sl = we.sowLayers[item.id]; if (!sl) return;
    shapeKindPush(out.shapes, sl.layer);
    shapeKindPush(out.labels, sl._labelMarker);
  });
}

// [{id, group:'pp'|'design', label, steps:[step ids that work on it], swatch, get(we, out)}]
// get() fills out.shapes (always follow the checkbox) and out.labels (also need
// "Show labels" on).
// Off the map and out of the legend on this step (see stepOnly above).
function shapeKindAbsent(k, stepId) { return !!k.stepOnly && k.steps.indexOf(stepId) < 0; }
function shapeKinds() {
  var dash = 'background:repeating-linear-gradient(90deg,{c} 0 5px,transparent 5px 8px)';
  function poly(role, dashed) { var c = mapColor(role); return {cls:'leg-poly', style: dashed ? dash.replace('{c}', c) : 'background:' + c}; }
  function line(c) { return {cls:'leg-line', style:'background:' + c}; }
  function point(c) { return {cls:'leg-point', style:'background:' + c}; }
  // Translucent fill + solid edge, like the polygon on the map (fillOpacity ~0.15–0.25).
  function area(c) { return {cls:'leg-poly', style:'opacity:1;background:color-mix(in srgb, ' + c + ' 30%, transparent);box-shadow:inset 0 0 0 1.5px ' + c}; }
  // One dot per color, for a kind whose pins come in several (structure types).
  function points(list) { return {html:'<span class="leg-points" title="' + list.map(function(x){ return x[0]; }).join(', ') + '">' + list.map(function(x){ return '<span class="leg-point" style="background:' + x[1] + '"></span>'; }).join('') + '</span>'}; }
  // The Pool/Riffle chips: two little pills in the chip colors.
  function chips() { return {html:'<span class="leg-chips" title="Pool, riffle"><span class="leg-chip" style="background:' + mapColor('chuPool') + '"></span><span class="leg-chip" style="background:' + mapColor('chuRiffle') + '"></span></span>'}; }
  // Two colors side by side, for a kind drawn in two (pools vs riffles).
  function pair(a, b, dashed) { return {cls:'leg-poly', style:'background:linear-gradient(90deg,' + a + ' 50%,' + b + ' 50%)' + (dashed ? ';outline:1px dashed #fff;outline-offset:-2px' : '')}; }
  function pcs(we, fn) { (we.primaryChannels || []).forEach(fn); }
  var kinds = [
    // ── Pre-project ──
    {id:'pp-boundary', group:'pp', label:'Project boundary', steps:['perimeter'], swatch:poly('boundary', true),
      get:function(we, o){ var d = we.ppData['perimeter']; shapeKindPush(o.shapes, d && d.layer); }},
    {id:'pp-reach', group:'pp', label:'Stream reach', steps:['reach'], swatch:poly('reach', true),
      get:function(we, o){
        var d = we.ppData['reach_len']; if (d) { shapeKindPush(o.shapes, d.layer); (d._arrowMarkers || []).forEach(function(m){ shapeKindPush(o.shapes, m); }); }
        var v = we.ppData['valley_len']; shapeKindPush(o.shapes, v && v.layer);
      }},
    {id:'pp-width', group:'pp', label:'Channel width lines', steps:['ch_width'], stepOnly:true, swatch:line(mapColor('widthSegments')),
      get:function(we, o){ var d = we.ppData['ch_width']; ((d && d.lines) || []).forEach(function(l){ if (l) { shapeKindPush(o.shapes, l.layer); shapeKindPush(o.labels, l.labelMarker); } }); }},
    {id:'pp-channel', group:'pp', label:'Channel area', steps:['ch_width'], swatch:poly('channel', true),
      get:function(we, o){ var d = we.ppData['area_ch']; if (d) { shapeKindPush(o.shapes, d.layer); shapeKindPush(o.shapes, d.bufferLayer); } }},
    {id:'pp-floodplain', group:'pp', label:'Existing floodplain', steps:['fp_poly', 'buffers'], swatch:poly('floodplain', true),
      get:function(we, o){
        ['fp_poly', 'fp_left', 'fp_right', 'area_fp'].forEach(function(id){
          var d = we.ppData[id]; if (!d) return;
          shapeKindPush(o.shapes, d.layer); shapeKindPush(o.shapes, d.bufferLayer); shapeKindPush(o.labels, d.labelMarker);
        });
      }},
    {id:'pp-wetlands', group:'pp', label:'Existing wetlands', steps:['pp_wetland'], swatch:poly('wetlandExisting', true),
      get:function(we, o){ fpMultiLayers(we, 'pp_wetland', o); }},
    {id:'pp-pools', group:'pp', label:'Existing pools & riffles', steps:['pp_pools', 'pp_pool_details'], swatch:pair(mapColor('chuPool'), mapColor('chuRiffle'), true),
      get:function(we, o){ (we.ppChuUnits || []).forEach(function(u){ shapeKindPush(o.shapes, u.layer); }); }},
    {id:'pp-pool-labels', group:'pp', label:'Existing pool & riffle labels', steps:['pp_pools', 'pp_pool_details'], onlyOnSteps:true, swatch:chips(),
      get:function(we, o){ (we.ppChuUnits || []).forEach(function(u){ shapeKindPush(o.labels, u.labelMarker); }); }},
    // ── Design ──
    {id:'d-channel', group:'design', label:'Designed reaches', steps:['reaches', 'pc_metrics'], canHide:true, swatch:pair(mapColor('primaryReach1'), mapColor('secondaryReach1')),
      get:function(we, o){ pcs(we, function(pc){ var sl = pc.sowLayers['pc-reach']; if (!sl) return;
        shapeKindPush(o.shapes, sl.layer); (sl._arrowMarkers || []).forEach(function(m){ shapeKindPush(o.shapes, m); }); shapeKindPush(o.labels, sl._labelMarker); }); }},
    {id:'d-channel-area', group:'design', label:'Designed channel area', steps:['pc_width'], swatch:area(mapColor('primaryReach1')), // drawn in its reach's color, like the reach line
      get:function(we, o){ pcs(we, function(pc){ var sl = pc.sowLayers['pc-area']; if (sl) { shapeKindPush(o.shapes, sl.layer); shapeKindPush(o.labels, sl._labelMarker); } }); }},
    {id:'d-width', group:'design', label:'Channel width lines', steps:['pc_width'], stepOnly:true, swatch:line(mapColor('widthSegments')),
      get:function(we, o){ pcs(we, function(pc){ var d = pc.ppData['pc_ch_width']; ((d && d.lines) || []).forEach(function(l){ if (l) shapeKindPush(o.shapes, l.layer); }); }); }},
    {id:'d-floodplain', group:'design', label:'Designed floodplain', steps:['pc_fp'], swatch:poly('floodplainDesigned'),
      get:function(we, o){ pcs(we, function(pc){ var d = pc.ppData['pc_fp']; shapeKindPush(o.shapes, d && d.layer); }); }},
    {id:'d-gravel', group:'design', label:'Gravel placements', steps:['pc_gravel'], swatch:point(mapColor('gravel')),
      get:function(we, o){ pcs(we, function(pc){ (pc.gravelPlacements || []).forEach(function(p){ shapeKindPush(o.shapes, p.marker); }); }); }},
    {id:'d-pools', group:'design', label:'Pools & riffles', steps:['chu_split', 'chu_details'], swatch:pair(mapColor('chuPool'), mapColor('chuRiffle')),
      get:function(we, o){ pcs(we, function(pc){ (pc.chuUnits || []).forEach(function(u){ shapeKindPush(o.shapes, u.layer); }); }); }},
    // The Pool/Riffle chips: a row of their own so they can go once the pool steps
    // are done (they crowd later steps), like the width lines.
    {id:'d-pool-labels', group:'design', label:'Pool & riffle labels', steps:['chu_split', 'chu_details'], onlyOnSteps:true, swatch:chips(),
      get:function(we, o){ pcs(we, function(pc){ (pc.chuUnits || []).forEach(function(u){ shapeKindPush(o.labels, u.labelMarker); }); }); }},
    // Structure pins already hide with "Hide labels" (setLabelsVisible), so they
    // count as labels here: shown only when both this box and labels are on.
    {id:'d-structures', group:'design', label:'Structures', steps:['structures', 'fp_structures'], swatch:points([['Channel margin', mapColor('structCms')], ['Mid channel', mapColor('structMcs')], ['Channel spanning', mapColor('structCss')], ['Floodplain', mapColor('structFps')]]),
      get:function(we, o){
        Object.keys(we.structures || {}).forEach(function(t){ (we.structures[t] || []).forEach(function(s){ shapeKindPush(o.labels, s.marker); }); });
        pcs(we, function(pc){ Object.keys(pc.structures || {}).forEach(function(t){ (pc.structures[t] || []).forEach(function(s){ shapeKindPush(o.labels, s.marker); }); }); });
      }}
  ];
  FP_WORK_KINDS.forEach(function(k){
    kinds.push({id:'d-fp-' + k.key, group:'design', label:k.label, steps:k.steps, swatch:poly(k.key === 'wood' ? 'woodArea' : 'floodplain'),
      get:function(we, o){ fpMultiLayers(we, k.key, o); }});
  });
  kinds.push({id:'d-wetland-enh', group:'design', label:'Wetland addition & enhancement', steps:['fp_wetland_enhance'], swatch:pair(mapColor('wetlandAdd'), mapColor('wetlandEnhance')),
    get:function(we, o){ fpMultiLayers(we, 'fp_wetland_enhance', o); }});
  kinds.push({id:'d-riparian', group:'design', label:'Riparian fencing & planting', steps:['rr_fencing', 'rr_planting'], swatch:line(mapColor('channel')), // SOW_COLOR.line
    get:function(we, o){ Object.keys(we.sowLayers).forEach(function(k){ if (k.indexOf('rr-') === 0) { var sl = we.sowLayers[k]; if (sl) { shapeKindPush(o.shapes, sl.layer); shapeKindPush(o.labels, sl._labelMarker); } } }); }});
  return kinds;
}

function shapeKindLayers(we, kind) {
  var o = {shapes:[], labels:[]};
  if (we) kind.get(we, o);
  return o;
}

function setShapeKindShown(we, kind, show) {
  var o = shapeKindLayers(we, kind);
  o.shapes.forEach(function(l){ if (show) { if (!map.hasLayer(l)) map.addLayer(l); } else if (map.hasLayer(l)) map.removeLayer(l); });
  o.labels.forEach(function(l){ var on = show && labelsVisible; if (on) { if (!map.hasLayer(l)) map.addLayer(l); } else if (map.hasLayer(l)) map.removeLayer(l); });
}

// Whether the step needs this kind on the map, so its checkbox is locked on.
function shapeKindLocked(k, stepId) { return !k.canHide && k.steps.indexOf(stepId) >= 0; }

function currentWizardStep() { return getVisibleSteps()[wizardStep] || null; }

// The step's own guess at what to show — the rules wizardAutoActivate always
// applied, gathered here so "Reset to step defaults" can re-run them. Starts from
// "everything drawn is shown" so a reset also undoes the user's hides.
function applyStepDefaultVisibility(we, step) {
  if (!we || !step) return;
  shapeKinds().forEach(function(k){ setShapeKindShown(we, k, true); });
  if (step.phase === 'pp') setPPLayersVisible(true);
  else if (step.phase === 'work') setPPLayersVisible(false);
  updateFpPolyVisibilityForStep(we, step); // after setPPLayersVisible(true), which would otherwise re-show it
  // Kinds flagged onlyOnSteps (the pool and riffle labels) are working marks: shown
  // on their own step, hidden elsewhere unless turned on in the legend. After
  // setPPLayersVisible(true), which re-adds every pre-project layer.
  shapeKinds().forEach(function(k){ if (k.onlyOnSteps && k.steps.indexOf(step.id) < 0) setShapeKindShown(we, k, false); });
  setGravelMarkersVisible(we, !!step.perReach);
  // Pre-project shapes a design step draws against, shown for reference.
  var REFERENCE = {reaches:['pp-reach'], pc_fp:['pp-floodplain']};
  (REFERENCE[step.id] || []).forEach(function(id){
    var k = shapeKinds().filter(function(x){ return x.id === id; })[0];
    if (k) setShapeKindShown(we, k, true);
  });
  // The project boundary is always on, as a dotted outline.
  var perim = we.ppData['perimeter'];
  if (perim && perim.layer) { if (!map.hasLayer(perim.layer)) map.addLayer(perim.layer); perim.layer.setStyle({opacity:1, weight:2, dashArray:'8 5', fillOpacity:0}); }
}

// The user's choices on top of the step defaults, then a fresh legend. Called on
// step entry and after anything that may re-add shapes (re-renders, zoom, labels).
function applyShapeVisibility() {
  var we = getActiveWE(); if (!we || !map) return;
  var step = currentWizardStep();
  var stepId = (step && step.id) || '';
  styleReachesForStep(we, step);
  shapeKinds().forEach(function(k){
    if (shapeKindAbsent(k, stepId)) setShapeKindShown(we, k, false);
    else if (shapeKindLocked(k, stepId)) setShapeKindShown(we, k, true);
    else if (shapeVisOverride.hasOwnProperty(k.id)) setShapeKindShown(we, k, shapeVisOverride[k.id]);
  });
  enforceCHULabels(we);
  // Last, so it wins over anything above that re-added part of a hidden reach.
  drawnReaches(we).forEach(function(pc){
    if (reachHidden[pc.id] && !reachInUse(we, step, pc)) reachLayers(pc).forEach(function(l){ if (map.hasLayer(l)) map.removeLayer(l); });
  });
  renderLegend();
}

function setShapeKindVisible(id, show) {
  shapeVisOverride[id] = !!show;
  applyShapeVisibility();
}

// The reach a per-reach step is on, or one being drawn or edited, stays visible.
function reachInUse(we, step, pc) {
  if (pc.id !== we.activePCId) return false;
  return !!(step && step.perReach) || !!(sowDrawing && sowDrawing.id === 'pc-reach') || !!(lineEditing && lineEditing.id === 'pc-reach');
}
function setReachVisible(pcId, show) {
  if (show) { delete reachHidden[pcId]; applyStepDefaultVisibility(getActiveWE(), currentWizardStep()); }
  else reachHidden[pcId] = true;
  applyShapeVisibility();
}

// Which reach is which. On a step done reach by reach, the one being worked on is
// drawn heavier and the others fade back; wherever reaches are drawn or worked on,
// each carries its name. Only when there's more than one.
var REACH_NAME_STEPS = {reaches:1, structures:1, pc_channel_done:1};
function styleReachesForStep(we, step) {
  var rs = drawnReaches(we), several = rs.length > 1;
  var focus = several && step && step.perReach;
  var named = several && step && (step.perReach || REACH_NAME_STEPS[step.id]);
  rs.forEach(function(pc){
    var active = pc.id === we.activePCId, dim = focus && !active;
    var sl = pc.sowLayers['pc-reach'], area = pc.sowLayers['pc-area'], widths = pc.ppData['pc_ch_width'];
    sl.layer.setStyle({weight: focus && active ? 5 : 2.5, opacity: dim ? 0.45 : 1});
    (sl._arrowMarkers || []).forEach(function(m){ m.setOpacity(dim ? 0.45 : 1); });
    if (area && area.layer) area.layer.setStyle({opacity: dim ? 0.35 : 1, fillOpacity: dim ? 0.06 : 0.2});
    ((widths && widths.lines) || []).forEach(function(l){ if (l && l.layer) l.layer.setStyle({opacity: dim ? 0.25 : 1, weight: dim ? 1.5 : 3}); });
    if (sl._labelMarker) { map.removeLayer(sl._labelMarker); sl._labelMarker = null; }
    if (!named) return;
    sl._labelMarker = L.marker(reachPtAt(sl.layer, 0.5), {interactive: false, zIndexOffset: 150, icon: L.divIcon({
      className: '', iconSize: null,
      html: '<div class="msow-reach-name' + (dim ? ' is-dim' : '') + '"><span style="background:' + pcChannelColor(we, pc.id) + '"></span>' + gisEscSafe(pc.name) + '</div>'
    })});
    if (labelsVisible) sl._labelMarker.addTo(map);
  });
}

function setShapeGroupVisible(group, show) {
  var step = currentWizardStep(), stepId = step ? step.id : '';
  var we = getActiveWE();
  shapeKinds().forEach(function(k){
    if (k.group !== group || shapeKindLocked(k, stepId) || shapeKindAbsent(k, stepId)) return;
    if (!shapeKindLayers(we, k).shapes.length && !shapeKindLayers(we, k).labels.length) return;
    shapeVisOverride[k.id] = !!show;
  });
  if (group === 'design' && show) reachHidden = {};
  applyShapeVisibility();
}

function resetShapeVisibility() {
  shapeVisOverride = {};
  reachHidden = {};
  applyStepDefaultVisibility(getActiveWE(), currentWizardStep());
  applyShapeVisibility();
}

// Legend rows: one per drawn kind, grouped, each an esa-checkbox (runtime-usable
// Lit lego). Returns '' when nothing is drawn yet.
function shapePickerHtml() {
  var we = getActiveWE(); if (!we || !map) return '';
  var step = currentWizardStep(), stepId = step ? step.id : '';
  var groups = {pp:{title:'Pre-project', rows:[]}, design:{title:'Design', rows:[]}};
  shapeKinds().forEach(function(k){
    if (shapeKindAbsent(k, stepId)) return;
    var o = shapeKindLayers(we, k);
    var all = o.shapes.length ? o.shapes : o.labels;
    if (!all.length) return;
    var shown = all.some(function(l){ return map.hasLayer(l); });
    // Label-only kinds (structure pins) read as shown when their box is on but
    // "Hide labels" has them off — the box is about this kind, not labels.
    if (!o.shapes.length && !labelsVisible) shown = shapeVisOverride.hasOwnProperty(k.id) ? shapeVisOverride[k.id] : (!k.onlyOnSteps || k.steps.indexOf(stepId) >= 0);
    groups[k.group].rows.push({k:k, shown:shown, locked:shapeKindLocked(k, stepId)});
  });
  var h = '';
  ['pp', 'design'].forEach(function(g){
    var rows = groups[g].rows; if (!rows.length) return;
    var nOn = rows.filter(function(r){ return r.shown; }).length;
    h += '<div class="leg-section msow-shape-group">';
    h += '<esa-checkbox size="xs" class="msow-shape-group-cb" data-group="' + g + '" label="' + groups[g].title + '"'
       + (nOn === rows.length ? ' checked' : '') + (nOn > 0 && nOn < rows.length ? ' indeterminate' : '') + '></esa-checkbox>';
    rows.forEach(function(r){
      h += '<div class="leg-row msow-shape-row"' + (r.locked ? ' title="Shown while you work on this step"' : '') + '>'
         + '<esa-checkbox size="xs" data-kind="' + r.k.id + '" label="' + r.k.label + '"' + (r.shown ? ' checked' : '') + (r.locked ? ' disabled' : '') + '></esa-checkbox>'
         + (r.k.swatch.html || '<span class="' + r.k.swatch.cls + '" style="' + r.k.swatch.style + '"></span>') + '</div>';
    });
    h += '</div>';
  });
  var rs = drawnReaches(we);
  if (rs.length > 1) {
    h += '<div class="leg-section msow-shape-group"><div class="leg-sec-title">Reaches</div>';
    rs.forEach(function(pc){
      var locked = reachInUse(we, step, pc);
      h += '<div class="leg-row msow-shape-row"' + (locked ? ' title="Shown while you work on this reach"' : '') + '>'
         + '<esa-checkbox size="xs" data-reach="' + pc.id + '" label="' + pc.name + '"' + (locked || !reachHidden[pc.id] ? ' checked' : '') + (locked ? ' disabled' : '') + '></esa-checkbox>'
         + '<span class="leg-line" style="background:' + pcChannelColor(we, pc.id) + '"></span></div>';
    });
    h += '</div>';
  }
  if (h) {
    var changed = Object.keys(shapeVisOverride).length || Object.keys(reachHidden).length;
    h += '<div class="leg-row msow-shape-reset' + (changed ? '' : ' is-idle') + '" role="button" tabindex="0" onclick="resetShapeVisibility()" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();resetShapeVisibility();}">Reset to step defaults</div>';
  }
  return h;
}

// One delegated listener on the legend body (it's re-rendered wholesale).
function wireShapePicker() {
  var el = document.getElementById('leg-body');
  if (!el || el._shapePickerWired) return;
  el._shapePickerWired = true;
  el.addEventListener('change', function(e){
    var cb = e.target; if (!cb || cb.tagName !== 'ESA-CHECKBOX') return;
    var checked = e.detail ? e.detail.checked : cb.checked;
    if (cb.dataset.kind) setShapeKindVisible(cb.dataset.kind, checked);
    else if (cb.dataset.reach) setReachVisible(cb.dataset.reach, checked);
    else if (cb.dataset.group) setShapeGroupVisible(cb.dataset.group, checked);
  });
}

// ── Legend ────────────────────────────────────────────────────────────────
function toggleLegend(){legCollapsed=!legCollapsed;document.getElementById('leg-body').classList.toggle('collapsed',legCollapsed);document.getElementById('leg-toggle').textContent=legCollapsed?'[+]':'[–]';}
function renderLegend() {
  var el=document.getElementById('leg-body');if(!el)return;
  wireShapePicker();
  // Drawn shapes, with show/hide checkboxes and their colours (shapePickerHtml).
  var h = shapePickerHtml();
  if (!h) h = '<div class="leg-section"><div class="leg-row msow-shape-empty">Shapes you draw are listed here, so you can show or hide them.</div></div>';
  if (streamnetLayer && map.hasLayer(streamnetLayer)) {
    var snId = streamnetLayer.options.layerId;
    h+='<div class="leg-section"><div class="leg-sec-title">StreamNet: '+streamnetSpeciesLabel(snId)+'</div>';
    if (snId === STREAMNET_ALL_ID) h+='<div class="leg-row"><span class="leg-line" style="background:'+STREAMNET_ALL_COLOR+'"></span>Known fish distribution</div>';
    else STREAMNET_USE_TYPES.forEach(function(u){ h+='<div class="leg-row"><span class="leg-line" style="background:'+u.color+'"></span>'+u.label+'</div>'; });
    h+='<div class="leg-row" style="font-size:11px;color:var(--color-text-muted,#888)">Click a stream for species details</div></div>';
  }
  h+='<div class="leg-section"><div class="leg-row" style="cursor:pointer;color:#1e5386;text-decoration:underline;font-size:11px" onclick="openMapColorEditor()">&#127912; Edit map colors</div></div>';
  el.innerHTML=h;
  el.classList.toggle('collapsed', legCollapsed);
  var toggleEl = document.getElementById('leg-toggle');
  if (toggleEl) { toggleEl.textContent = legCollapsed ? '[+]' : '[–]'; toggleEl.setAttribute('aria-expanded', legCollapsed ? 'false' : 'true'); }
}

// ── Map color editor (prototyping tool, opened from the legend) ───────────
// Lets you try different token assignments live against the real map instead
// of guessing in code — every swatch is one of Ecology's tokens (see
// MAP_COLOR_TOKENS), never an arbitrary hex. "Copy
// mapping" prints the resulting MAP_COLOR_ROLES object to paste back into
// map-sow.js once a combination is settled — this edits the running page's
// in-memory assignment, not the source file. Lives in its own esa-dialog
// (see cbf-msow-modals.astro #map-color-modal) rather than inline in the
// legend — with 17 roles x 22 swatches each it ran to hundreds of pixels
// tall and cramped the map far more than a legend entry should.
var MAP_COLOR_ROLE_LABELS = {
  boundary: 'Project boundary', reach: 'Pre-project reach', channel: 'Pre-project channel area',
  primaryReach1: 'Primary channel 1', primaryReach2: 'Primary channel 2', primaryReach3: 'Primary channel 3', primaryReach4: 'Primary channel 4',
  secondaryReach1: 'Secondary channel 1', secondaryReach2: 'Secondary channel 2', secondaryReach3: 'Secondary channel 3', secondaryReach4: 'Secondary channel 4',
  floodplain: 'Existing floodplain', floodplainDesigned: 'Designed floodplain',
  wetlandExisting: 'Existing wetland', wetlandEnhance: 'Wetland enhancement', wetlandAdd: 'Wetland addition', woodArea: 'Wood placement area', chuRiffle: 'CHU: Riffle', chuPool: 'CHU: Pool',
  widthSegments: 'Width segments', structCms: 'Structure: channel margin',
  structMcs: 'Structure: mid-channel', structFps: 'Structure: floodplain', structScs: 'Structure: secondary channel',
  structCss: 'Structure: channel-spanning', gravel: 'Gravel placement'
  // No "Floodplain (right bank)" role: fp_left/fp_right are never both reached (the
  // L/R split wizard step doesn't exist in WIZARD_STEPS), so they share 'floodplain'.
  // Glide/Run CHU types have no row either — see the comment on
  // MAP_COLOR_ROLES (~line 103): they're dead, never assigned by either the
  // pre-project or design CHU workflows.
};
function openMapColorEditor() {
  renderMapColorEditor();
  document.getElementById('map-color-modal').show();
}
function setMapColorRole(role, token) {
  MAP_COLOR_ROLES[role] = token;
  repaintAllMapColors();
  renderMapColorEditor();
}
function resetMapColorRoles() {
  MAP_COLOR_ROLES = Object.assign({}, MAP_COLOR_ROLES_DEFAULT);
  repaintAllMapColors();
  renderMapColorEditor();
}
function exportMapColorRoles() {
  var lines = Object.keys(MAP_COLOR_ROLES).map(function(k){ return '  ' + k + ": '" + MAP_COLOR_ROLES[k] + "'"; });
  var text = 'var MAP_COLOR_ROLES = {\n' + lines.join(',\n') + '\n};';
  var ta = document.getElementById('map-color-export-ta');
  if (ta) { ta.style.display = 'block'; ta.value = text; ta.focus(); ta.select(); }
}
function renderMapColorEditor() {
  var body = document.getElementById('map-color-modal-body');
  if (!body) return;
  var h = '<div style="font-size:11px;color:var(--color-text-muted,#888);margin-bottom:10px">Click a swatch to try it — updates the map immediately. Each designed reach has its own color: blues for primary channels, greens for secondary channels. A fifth channel of either kind reuses the first color.</div>';
  Object.keys(MAP_COLOR_ROLE_LABELS).forEach(function(role) {
    var current = MAP_COLOR_ROLES[role];
    h += '<div style="margin-bottom:10px">';
    h += '<div style="font-size:12px;font-weight:600;margin-bottom:4px">' + MAP_COLOR_ROLE_LABELS[role] + '</div>';
    h += '<div style="display:flex;flex-wrap:wrap;gap:4px">';
    MAP_COLOR_TOKENS.forEach(function(token) {
      var isActive = token === current;
      var swatchCol = resolveColorToken(token);
      h += '<span title="' + token + '" onclick="setMapColorRole(\'' + role + '\',\'' + token + '\')" ' +
        'style="width:20px;height:20px;border-radius:4px;cursor:pointer;display:inline-block;background:' + swatchCol + ';' +
        'border:' + (isActive ? '2px solid #1a3a5c' : '1px solid rgba(0,0,0,0.15)') + '"></span>';
    });
    h += '</div></div>';
  });
  h += '<textarea id="map-color-export-ta" readonly style="display:none;width:100%;height:120px;margin-top:6px;font-family:monospace;font-size:10px" onclick="this.select()"></textarea>';
  body.innerHTML = h;
}

// ── Geometry ──────────────────────────────────────────────────────────────
function geoLen(pts){var d=0;for(var i=0;i<pts.length-1;i++)d+=pts[i].distanceTo(pts[i+1]);return d;}
function geoArea(pts){return geoAreaM2(pts)*0.000247105;}
// Polygons can carry interior holes as extra rings ([outer, hole, hole, ...]) —
// today only auto-detected NWI wetlands do (islands inside a wetland). Most code
// here treats getLatLngs()[0] as "the" ring, which is right for the outline but
// would overstate area and drop the holes on a plain setLatLngs(outer).
function polyHoleRings(layer) {
  var lls = layer ? layer.getLatLngs() : [];
  // A multipolygon ([[outer, holes...], [outer, holes...]]) isn't one outline
  // plus holes — its later entries are separate parts, not holes.
  if (lls.length && Array.isArray(lls[0]) && Array.isArray(lls[0][0])) return [];
  return (lls.length > 1 && Array.isArray(lls[0])) ? lls.slice(1) : [];
}
function polyNetAreaM2(layer, outerPts) {
  var net = geoAreaM2(outerPts);
  polyHoleRings(layer).forEach(function(h){ net -= geoAreaM2(h); });
  return Math.max(0, net);
}
// Replace a polygon's outer ring while keeping any holes.
function setPolyOuterRing(layer, outerPts) {
  var holes = polyHoleRings(layer);
  layer.setLatLngs(holes.length ? [outerPts].concat(holes) : outerPts);
}
function geoAreaM2(pts){var R=6378137,toRad=function(x){return x*Math.PI/180;},area=0,n=pts.length;for(var i=0;i<n;i++){var j=(i+1)%n;area+=toRad(pts[j].lng-pts[i].lng)*(2+Math.sin(toRad(pts[i].lat))+Math.sin(toRad(pts[j].lat)));}return Math.abs(area*R*R/2);}

// ── Misc ──────────────────────────────────────────────────────────────────
function setMapHint(msg){
  var el=document.getElementById('map-hint');
  el.innerHTML=msg;
  el.style.display=msg?'block':'none';
  repositionMapOverlays();
}
// Drop the hint (and, below that, the draw-done/edit-done overlay buttons) under whichever
// top corner control stack — search box + zoom control on the left, layer toggle cluster on
// the right — extends furthest down, so a long/wrapped message never renders under either one.
// Called whenever the hint text changes, and also whenever edit-done-bar is shown directly
// (entering vertex-edit mode doesn't always go through setMapHint).
function repositionMapOverlays(){
  var el = document.getElementById('map-hint');
  var mapEl = document.getElementById('map');
  if (!el || !mapEl) return;
  var msg = el.innerHTML;
  var mapTop = mapEl.getBoundingClientRect().top;
  var topLeft = document.querySelector('.leaflet-top.leaflet-left');
  var topRight = document.querySelector('.leaflet-top.leaflet-right');
  var belowY = 10;
  [topLeft, topRight].forEach(function(c){
    if (c) belowY = Math.max(belowY, c.getBoundingClientRect().bottom - mapTop);
  });
  belowY += 8;
  if (msg && el.style.display !== 'none') {
    el.style.top = belowY + 'px';
    belowY += el.getBoundingClientRect().height + 8;
  }
  var doneBtn = document.getElementById('draw-done-btn');
  var editBar = document.getElementById('edit-done-bar');
  var refBar = document.getElementById('ref-image-position-bar');
  if (doneBtn) doneBtn.style.top = belowY + 'px';
  if (editBar) editBar.style.top = belowY + 'px';
  if (refBar) refBar.style.top = belowY + 'px';
}
// A narrower window rewraps the hint to more lines without any of the setMapHint()/
// edit-done-bar call sites firing, which left draw-done-btn's stale top overlapping it.
window.addEventListener('resize', repositionMapOverlays);
function toggleSec(head){var body=head.nextElementSibling;var open=body.classList.toggle('open');head.querySelector('span').textContent=open?'▾':'▸';}

// ── Wizard Mode ────────────────────────────────────────────────────────────
var wizardMode = true; // Guided wizard is the only mode now; Expert mode is retired but left in place, unreachable.
var wizardStep = 0;
// Collapsible stepper sections: null = auto-follow the current step's section (the
// normal behavior as you move through the wizard); a section key = that section is
// force-open (user manually peeked at it); '__none__' = user collapsed everything.
// Reset to null on every real navigation so the accordion snaps back to following
// wherever you actually are.
var wzOpenSection = null;
var wzLastEffectiveSection = null;

var WIZARD_STEPS = [
  { id:'perimeter',  label:'Project boundary', title:'Draw project boundary',          phase:'pp' },
  { id:'reach',      label:'Stream reach',     title:'Identify your stream reach',     phase:'pp' },
  { id:'ch_width',   label:'Channel width',   title:'Measure channel width',          phase:'pp' },
  { id:'substrate',  label:'Substrate',       title:'Enter reach-averaged substrate', phase:'pp' },
  { id:'fp_poly',    label:'Existing floodplain', title:'Draw existing floodplain boundary',       phase:'pp' },
  { id:'buffers',    label:'Review areas',    title:'Review floodplain areas',        phase:'pp' },
  { id:'pp_wetland', label:'Existing wetlands', title:'Existing wetland areas',       phase:'pp' },
  { id:'pp_pools',        label:'Existing pools', title:'Identify pre-project pools',       phase:'pp' },
  { id:'pp_pool_details', label:'Pool & riffle details', title:'Pre-project pool & riffle details', phase:'pp' },
  { id:'pp_done',    label:'Pre-project done',  title:'Pre-project complete!',          phase:'pp' },
  // Design starts by drawing every reach (primary and secondary, as many of each
  // as needed). Each perReach step after it covers ALL the reaches: a Reach picker
  // at the top chooses which one you're on, and Next walks through the reaches
  // before moving to the next step — width for every reach, then pools, and so on.
  { id:'reaches',    label:'Draw reaches',     title:'Draw designed reaches',          phase:'work', section:'reaches' },
  { id:'pc_width',   label:'Channel width',    title:'Measure channel width',          phase:'work', section:'reaches', perReach:true },
  { id:'chu_split',  label:'Identify pools',   title:'Identify pool locations',        phase:'work', section:'reaches', perReach:true },
  { id:'chu_details', label:'Pool & riffle details', title:'Pool and riffle details', phase:'work', section:'reaches', perReach:true },
  { id:'pc_metrics', label:'Metrics',          title:'Channel metrics',                phase:'work', section:'reaches', perReach:true },
  { id:'pc_gravel',  label:'Gravel placement', title:'Gravel placement',               phase:'work', section:'reaches', perReach:true },
  { id:'pc_fp',      label:'Designed floodplain', title:'Draw designed floodplain',    phase:'work', section:'reaches', perReach:true },
  { id:'structures', label:'Structures',       title:'Wood structures',                phase:'work', section:'reaches' }, // whole project: each structure goes on its nearest reach
  { id:'pc_channel_done', label:'Reaches complete', title:'Reaches complete!',         phase:'work', section:'reaches' },
  { id:'fp_structures',  label:'Floodplain wood', title:'Floodplain wood placement',        phase:'work', types:['fp'] },
  { id:'fp_reach_width', label:'Floodplain width',   title:'Floodplain width at secondary channels', phase:'work', types:['fp'] },
  { id:'fp_grading',     label:'Grading',         title:'Floodplain grading',           phase:'work', types:['fp'] },
  { id:'fp_road',        label:'Road removal',    title:'Road removed/setback',         phase:'work', types:['fp'] },
  { id:'fp_berm',        label:'Berm removal',    title:'Berm/levee removed',           phase:'work', types:['fp'] },
  { id:'fp_revetment',   label:'Revetment removal', title:'Revetment removed',          phase:'work', types:['fp'] },
  { id:'fp_tailings',    label:'Mine tailings',   title:'Mine tailings removed',        phase:'work', types:['fp'] },
  { id:'fp_wetland_enhance', label:'Wetland addition & enhancement', title:'Wetland habitat added or enhanced', phase:'work', types:['fp'] },
  { id:'rr_fencing',  label:'Fencing',           title:'Riparian protection — fencing',      phase:'work', types:['rr'] },
  { id:'rr_planting', label:'Planting & invasive', title:'Riparian planting & regeneration', phase:'work', types:['rr'] },
  { id:'rr_totals',   label:'Bank & totals',     title:'Riparian totals',                    phase:'work', types:['rr'] },
  { id:'done',       label:'Complete',        title:'Design complete!',         phase:'work' }
];

function toggleWizardMode() {
  wizardMode = !wizardMode;
  var btn = document.getElementById('wizard-toggle-btn');
  var wiz = document.getElementById('wizard-panel');
  var wizBody = document.getElementById('wizard-body-panel');
  var exp = document.getElementById('expert-panel');
  if (wizardMode) {
    btn.textContent = '☰ Expert';
    btn.style.background = '#2a7a5c';
    btn.style.color = '#fff';
    btn.setAttribute('aria-pressed', 'true');
    wiz.style.display = 'flex';
    if (wizBody) wizBody.style.display = 'flex';
    if (exp) exp.style.display = 'none';
    if (!activeWEId) wizardStep = 0;
    renderWizardStep();
  } else {
    btn.textContent = '✦ Guided';
    btn.style.background = '';
    btn.style.color = '';
    btn.setAttribute('aria-pressed', 'false');
    wiz.style.display = 'none';
    wiz.innerHTML = '';
    if (wizBody) { wizBody.style.display = 'none'; wizBody.innerHTML = ''; }
    if (exp) exp.style.display = 'flex';
    if (activeWEId) showInnerTab(activeInnerTab);
    updateWetlandLayerVisibility(getActiveWE(), null);
  }
}

// Steps that cover every reach (see WIZARD_STEPS). Their status is "done" only
// when it's done for every drawn reach; pass oneReach to check just the active one.
var PER_REACH_STEPS = {pc_width:1, chu_split:1, chu_details:1, pc_metrics:1, pc_gravel:1, pc_fp:1};
function drawnReaches(we) { return ((we && we.primaryChannels) || []).filter(channelDrawn); }
function wizardStepStatus(we, stepId, oneReach) {
  if (!we) return 'pending';
  if (PER_REACH_STEPS[stepId] && !oneReach) {
    var rs = drawnReaches(we);
    if (!rs.length) return 'pending';
    var savedPC = we.activePCId, allDone = true;
    rs.forEach(function(pc){ we.activePCId = pc.id; if (wizardStepStatus(we, stepId, true) !== 'done') allDone = false; });
    we.activePCId = savedPC;
    return allDone ? 'done' : 'pending';
  }
  switch(stepId) {
    case 'setup':     return activeWEId ? 'done' : 'pending';
    case 'perimeter': return (we.ppData['perimeter'] && we.ppData['perimeter'].layer) ? 'done' : 'pending';
    case 'reach':     return (we.ppData['reach_len'] && we.ppData['reach_len'].layer) ? 'done' : 'pending';
    case 'ch_width': {
      var ch = we.ppData['ch_width'];
      return (ch && ch.lines && ch.lines.filter(function(l){return l&&l.lengthM;}).length >= 3) ? 'done' : 'pending';
    }
    case 'bank_ht':   { var bh=ppCalc(we,'bank_ht'); return bh!==null?'done':'pending'; }
    case 'substrate': return (we.ppData['substrate'] && we.ppData['substrate'].value) ? 'done' : 'pending';
    case 'fp_left':  return (we.ppData['fp_left']  && we.ppData['fp_left'].layer)  ? 'done' : 'pending';
    case 'fp_right': return (we.ppData['fp_right'] && we.ppData['fp_right'].layer) ? 'done' : 'pending';
    case 'fp_poly':  return (we.ppData['fp_poly']  && we.ppData['fp_poly'].layer)  ? 'done' : 'pending';
    case 'pp_wetland': return fpMultiHasAny(we, 'pp_wetland') ? 'done' : 'pending';
    case 'pp_pools':  return (we.ppChuUnits && we.ppChuUnits.length >= 1) ? 'done' : 'pending';
    case 'pp_pool_details': {
      if (!we.ppChuUnits || we.ppChuUnits.length < 1) return 'pending';
      var ppAllMeasured = we.ppChuUnits.every(function(u){
        if (u.type==='pool') return !!(u.avgDepth>0);
        return !!(u.boulderCount>=0 && u.boulderCount!==undefined && u.boulderCount!==null);
      });
      return ppAllMeasured ? 'done' : 'pending';
    }
    case 'buffers': {
      var ach = we.ppData['area_ch'];
      var achDone = ach && (ach.layer || ach.bufferLayer);
      var fpDone = (we.ppData['fp_poly'] && we.ppData['fp_poly'].layer) ||
                   ((we.ppData['fp_left'] && we.ppData['fp_left'].layer) && (we.ppData['fp_right'] && we.ppData['fp_right'].layer));
      return (achDone && fpDone) ? 'done' : 'pending';
    }
    case 'fp_split':  return (we.ppData['area_fp'] && we.ppData['area_fp'].fpSplit) ? 'done' : 'pending';
    case 'pp_done': {
      // Done when every non-skippable pre-project step is complete (substrate and
      // pp_wetland are legitimately skippable, so they don't gate this)
      var corePP = ['perimeter','reach','ch_width','fp_poly','buffers'];
      return corePP.every(function(id){ return wizardStepStatus(we, id) === 'done'; }) ? 'done' : 'pending';
    }
    case 'pc_metrics': {
      return (pcExcavationCY(we) !== null) ? 'done' : 'pending';
    }
    case 'pc_gravel': {
      var anyGravelPlaced = (getActivePC(we).gravelPlacements||[]).some(function(p){ return !!p.latlng; });
      return anyGravelPlaced ? 'done' : 'pending';
    }
    case 'pc_fp':      return (getActivePC(we).ppData['pc_fp'] && getActivePC(we).ppData['pc_fp'].layer) ? 'done' : 'pending';
    case 'reaches': {
      // Every reach slot drawn (an undrawn one would leave its section empty), and
      // every secondary given a flow type.
      var rList = we.primaryChannels || [];
      return (rList.length && rList.every(function(pc){ return channelDrawn(pc) && (channelKind(pc) !== 'secondary' || pc.flowType); })) ? 'done' : 'pending';
    }
    case 'pc_width':   return pcWidthLines(getActivePC(we)).length >= 3 ? 'done' : 'pending';
    case 'chu_split':  return (getActivePC(we).chuUnits && getActivePC(we).chuUnits.length >= 1) ? 'done' : 'pending';
    case 'chu_details': {
      if (!getActivePC(we).chuUnits || getActivePC(we).chuUnits.length < 1) return 'pending';
      var allMeasured = getActivePC(we).chuUnits.every(function(u){
        if (u.type==='pool') return !!(u.avgDepth>0);
        return !!(u.boulderCount>=0 && u.boulderCount!==undefined && u.boulderCount!==null);
      });
      return allMeasured ? 'done' : 'pending';
    }
    case 'structures':
      return (we.primaryChannels || []).some(function(p){ return p.structs && p.structs.length; }) ? 'done' : 'pending';
    case 'pc_channel_done': {
      // Done when every reach is drawn and every non-skippable step is done for all
      // of them (chu_split, structures, and pc_gravel are legitimately skippable)
      var corePC = ['reaches','pc_width','pc_metrics','pc_fp'];
      return corePC.every(function(id){ return wizardStepStatus(we, id) === 'done'; }) ? 'done' : 'pending';
    }
    case 'fp_structures': {
      return (fpMultiHasAny(we, 'wood') || (we.fpStructs && we.fpStructs.length > 0)) ? 'done' : 'pending';
    }
    case 'fp_reach_width': {
      // Nothing to enter here (the post-project connectivity fields were removed
      // per tester feedback): the width is calculated from secondary channels.
      return scAvgWidthFt(we) !== null ? 'done' : 'pending';
    }
    case 'fp_grading': return (fpMultiHasAny(we,'grade') || (we.sowLayers['fp-grade'] && we.sowLayers['fp-grade'].valueM)) ? 'done' : 'pending';
    case 'fp_road': {
      var rdV = we.sowLayers['fp-road-vol'];
      return (fpMultiHasAny(we,'road') || (we.sowLayers['fp-road'] && we.sowLayers['fp-road'].valueM) || (rdV && rdV.value)) ? 'done' : 'pending';
    }
    case 'fp_berm': {
      var bdV = we.sowLayers['fp-berm-vol'];
      return (fpMultiHasAny(we,'berm') || (we.sowLayers['fp-berm'] && we.sowLayers['fp-berm'].valueM) || (bdV && bdV.value)) ? 'done' : 'pending';
    }
    case 'fp_revetment': {
      var vdV = we.sowLayers['fp-revet-vol'];
      return (fpMultiHasAny(we,'revet') || (we.sowLayers['fp-revet'] && we.sowLayers['fp-revet'].valueM) || (vdV && vdV.value)) ? 'done' : 'pending';
    }
    case 'fp_tailings': {
      var tdV = we.sowLayers['fp-tailings-vol'];
      return (fpMultiHasAny(we,'tailings') || (we.sowLayers['fp-tailings'] && we.sowLayers['fp-tailings'].valueM) || (tdV && tdV.value)) ? 'done' : 'pending';
    }
    case 'fp_wetland_enhance': return fpMultiHasAny(we, 'fp_wetland_enhance') ? 'done' : 'pending';
    case 'rr_fencing': {
      var rrFenceDone = ['rr-fence','rr-fence-area'].some(function(k){ return we.sowLayers[k] && we.sowLayers[k].valueM; });
      return rrFenceDone ? 'done' : 'pending';
    }
    case 'rr_planting': {
      var rrPlantVal = we.sowLayers['rr-plants'];
      var rrPlantDone = ['rr-plant-bf','rr-plant-abf','rr-invasive'].some(function(k){ return we.sowLayers[k] && we.sowLayers[k].valueM; })
        || (rrPlantVal && rrPlantVal.value);
      return rrPlantDone ? 'done' : 'pending';
    }
    case 'rr_totals': {
      var rrTotalsDone = ['rr-bank','rr-total'].some(function(k){ return we.sowLayers[k] && we.sowLayers[k].valueM; });
      return rrTotalsDone ? 'done' : 'pending';
    }
    case 'done':      return 'pending';
  }
  return 'pending';
}

// Steps that cover every reach (perReach) appear once; the reach being worked on
// is we.activePCId, chosen with the step's Reach picker or by Next/Back.
function getVisibleSteps() {
  var we = getActiveWE();
  var types = we ? we.types : [];
  var filtered = WIZARD_STEPS.filter(function(s) {
    if (!s.types) return true; // no type restriction
    return s.types.some(function(t){ return types.indexOf(t) >= 0; });
  });
  return filtered;
}

// Collapsible per-step help box — placeholder for now (generic text); will eventually
// hold term definitions and reference photos (e.g. what a riffle looks like, the
// different wood structure types) specific to each step's topic.
function wzHelpBox(topic) {
  return '<div class="wz-help">'
    + '<div class="wz-help-head" onclick="toggleWzHelp(this)">'
    + '<span class="wz-help-icon">&#9432;</span><span>Learn more about ' + (/^[A-Z]{2}/.test(topic) ? topic : topic.charAt(0).toLowerCase() + topic.slice(1)) + '</span>'
    + '<span class="wz-help-caret">&#9660;</span>'
    + '</div>'
    + '<div class="wz-help-body">Help content coming soon — this will define key terms and show reference photos for this step.</div>'
    + '</div>';
}
function toggleWzHelp(head) {
  var body = head.nextElementSibling;
  var open = body.classList.toggle('open');
  head.classList.toggle('open', open);
}
// Insert the help box right after the step's own <div class="wz-step-desc"> intro
// (every step case leads with one); if that pattern isn't found, fall back to
// placing it at the very top of the step body.
function wzInsertHelpBox(bodyHtml, topic) {
  var helpBox = wzHelpBox(topic);
  // Prefer right after the step's <div class="wz-step-desc"> (wherever it falls — every
  // case emits a wz-step-num + wz-step-title header first, then its own description).
  var descStart = bodyHtml.indexOf('<div class="wz-step-desc">');
  if (descStart > -1) {
    var descEnd = bodyHtml.indexOf('</div>', descStart);
    if (descEnd > -1) {
      var insertAt = descEnd + '</div>'.length;
      return bodyHtml.slice(0, insertAt) + helpBox + bodyHtml.slice(insertAt);
    }
  }
  // Fallback: right after the (always-present) step title, above any per-case content.
  var titleStart = bodyHtml.indexOf('<div class="wz-step-title">');
  if (titleStart > -1) {
    var titleEnd = bodyHtml.indexOf('</div>', titleStart);
    if (titleEnd > -1) {
      var insertAt2 = titleEnd + '</div>'.length;
      return bodyHtml.slice(0, insertAt2) + helpBox + bodyHtml.slice(insertAt2);
    }
  }
  return helpBox + bodyHtml;
}

// Leaving a field by pressing a button (Next, most often) saves the field first,
// and saving re-renders the panel. That replaced the button between press and
// release, so the browser never fired its click and Next had to be clicked twice.
// Renders asked for while a press is under way wait until its click has fired.
var wzPressing = false, wzRenderWaiting = false;
document.addEventListener('pointerdown', function(e){
  wzPressing = !!(e.target.closest && e.target.closest('#wizard-panel, #wizard-body-panel'));
}, true);
['pointerup', 'pointercancel'].forEach(function(type){
  document.addEventListener(type, function(){
    if (!wzPressing) return;
    wzPressing = false;
    if (wzRenderWaiting) setTimeout(function(){ if (wzRenderWaiting) renderWizardStep(); }, 50);
  }, true);
});

function renderWizardStep() {
  if (!wizardMode) return;
  if (wzPressing) { wzRenderWaiting = true; return; }
  wzRenderWaiting = false;
  var panel = document.getElementById('wizard-panel');
  if (!panel) return;
  var we = getActiveWE();
  var visSteps = getVisibleSteps();
  var step = visSteps[wizardStep] || visSteps[visSteps.length-1];
  if (!step) return;
  updateWetlandLayerVisibility(we, step);
  updateFpPolyVisibilityForStep(we, step);

  // ── Vertical stepper (vendor-invoice pattern), grouped into collapsible sections ──
  var workSectionLabels = {reaches: 'Reaches', fp: 'Floodplain', rr: 'Riparian restoration'};
  var savedActivePCId = we ? we.activePCId : null;

  // Group steps into sections first (Pre-Project, each Primary Channel, Secondary
  // Channels, Floodplain, Riparian) so each can be collapsed as a unit.
  var sections = [];
  var prevSectionKey = null;
  visSteps.forEach(function(s, i) {
    // Steps repeated per primary channel must resolve status against THEIR channel,
    // not whichever one the user currently has active — swap it in for this check only.
    var st = wizardStepStatus(we, s.id);
    var isActive = (i === wizardStep);
    var isDone = st === 'done';
    var isLast = (i === visSteps.length - 1);

    var sectionKey = null, sectionLabel = null, sectionPhase = (s.phase === 'pp') ? 'pp' : 'work';
    if (s.phase === 'pp') {
      sectionKey = 'pp'; sectionLabel = 'Pre-project';
    } else if (s.section || (s.types && s.types.length)) {
      sectionKey = s.section || s.types[0];
      sectionLabel = workSectionLabels[sectionKey] || sectionKey;
    }
    // Steps with no section info of their own (e.g. the final 'done' step) tack onto
    // whichever section came last, same as the old flat rendering did.
    if (sectionKey !== null && sectionKey !== prevSectionKey) {
      sections.push({key: sectionKey, label: sectionLabel, phase: sectionPhase, items: []});
      prevSectionKey = sectionKey;
    }
    if (!sections.length) sections.push({key: 'main', label: '', phase: sectionPhase, items: []});
    sections[sections.length - 1].items.push({s:s, i:i, isActive:isActive, isDone:isDone, isLast:isLast});
  });

  // Accordion state: current step's section auto-opens unless the user explicitly
  // opened/closed a different one (wzOpenSection), which resets on real navigation.
  var activeSectionKey = null;
  sections.forEach(function(sec){ if (sec.items.some(function(it){ return it.isActive; })) activeSectionKey = sec.key; });
  var effectiveOpenKey = (wzOpenSection !== null) ? wzOpenSection : activeSectionKey;
  wzLastEffectiveSection = effectiveOpenKey;

  var stepsHtml = '<div class="wz-v-steps">';
  var workPhaseOpened = false;
  sections.forEach(function(sec) {
    // Mark the Pre-Project → Project Design transition with a banner the first time
    // a 'work'-phase section appears, so the sidebar reads as two distinct phases
    // rather than one flat list of same-looking sections.
    if (sec.phase === 'work' && !workPhaseOpened) {
      stepsHtml += '<div class="wz-phase-group" data-phase="work">';
      stepsHtml += '<div class="wz-phase-group-title">Project design</div>';
      workPhaseOpened = true;
    }
    var isOpen = sec.key === effectiveOpenKey;
    var doneCount = sec.items.filter(function(it){ return it.isDone; }).length;
    var totalCount = sec.items.length;
    stepsHtml += '<div class="wz-v-section' + (isOpen ? ' open' : '') + '">';
    stepsHtml += '<div class="wz-v-phase-head" onclick="toggleWzSection(\''+sec.key+'\')">';
    stepsHtml += '<span class="wz-v-phase-caret">' + (isOpen ? '&#9660;' : '&#9656;') + '</span>';
    stepsHtml += '<span class="wz-v-phase-label">' + sec.label + '</span>';
    stepsHtml += '<span class="wz-v-phase-count' + (doneCount===totalCount ? ' done' : '') + '">' + doneCount + '/' + totalCount + '</span>';
    stepsHtml += '</div>';
    stepsHtml += '<div class="wz-v-section-body">';
    sec.items.forEach(function(it) {
      var s=it.s, i=it.i, isActive=it.isActive, isDone=it.isDone, isLast=it.isLast;
      stepsHtml += '<div class="wz-v-item wz-v-item--nav" onclick="wizardGoToStep('+i+')" title="Go to: '+s.label+'">';
      stepsHtml += '<div class="wz-v-left">';
      stepsHtml += '<div class="wz-v-circle' + (isDone && isActive ? ' done active' : isDone ? ' done' : isActive ? ' active' : '') + '">';
      stepsHtml += isDone ? '&#10003;' : (i + 1);
      stepsHtml += '</div>';
      if (!isLast) stepsHtml += '<div class="wz-v-line' + (isDone ? ' done' : '') + '"></div>';
      stepsHtml += '</div>';
      stepsHtml += '<div class="wz-v-label' + (isActive ? ' active' : isDone ? ' done' : '') + '">' + s.label + '</div>';
      stepsHtml += '</div>';
    });
    stepsHtml += '</div>'; // wz-v-section-body
    stepsHtml += '</div>'; // wz-v-section
  });
  if (workPhaseOpened) stepsHtml += '</div>'; // wz-phase-group
  stepsHtml += '</div>';

  var bodyHtml = we ? wizardStepBody(we, step, wizardStep) : '<div class="wz-step-desc">Add a work element to get started.</div>';
  // Milestone/summary screens ("X Complete!") aren't term-heavy — no help box there:
  // pp_done (Pre-Project Done), pc_channel_done (Channel Complete), done (Design Complete).
  var wzNoHelpSteps = {pp_done:1, pc_channel_done:1, done:1};
  if (!wzNoHelpSteps[step.id]) bodyHtml = wzInsertHelpBox(bodyHtml, step.label);
  var footerHtml = wizardStepFooter(we, step, wizardStep);

  // Left column: header + vertical stepper only
  // WE header hidden for now — per request, kept commented out for easy restore.
  // var weHeaderHtml =
  //   '<div class="wz-v-header">' +
  //     '<div class="wz-v-mode-label">Work Element</div>' +
  //     '<div class="wz-v-current-step">' + (we ? we.name : '—') + '</div>' +
  //   '</div>';
  var weHeaderHtml = '';
  panel.innerHTML = weHeaderHtml + stepsHtml;

  // Sidebar area: step body + footer (covers the expert panel)
  var bodyPanel = document.getElementById('wizard-body-panel');
  if (bodyPanel) {
    // Re-rendering the same step (after a dropdown change, a draw, etc.) keeps the
    // panel where it was scrolled; a new step or another reach starts at the top.
    var prevBody = bodyPanel.querySelector('.wz-body');
    var viewKey = step.id + '|' + (step.perReach && we ? we.activePCId : '');
    var keepScroll = (prevBody && bodyPanel._wzViewKey === viewKey) ? prevBody.scrollTop : 0;
    bodyPanel._wzViewKey = viewKey;
    bodyPanel.innerHTML = '<div class="wz-body">' + bodyHtml + '</div><div class="wz-footer">' + footerHtml + '</div>';
    if (keepScroll) {
      var newBody = bodyPanel.querySelector('.wz-body');
      newBody.scrollTop = keepScroll;
      // esa-* controls finish rendering a frame later and can change the height; restore again then.
      requestAnimationFrame(function(){ newBody.scrollTop = keepScroll; });
    }
    // esa-select instances above are inserted with no options/value (Lit properties,
    // not attributes) — wire them up now that they're in the DOM.
    if (step.perReach && we) wireReachPicker(we);
    if (we) applyMissingHighlights(we, step, bodyPanel.querySelector('.wz-body'));
    if ((step.id === 'pp_done' || step.id === 'perimeter' || step.id === 'reach') && we) fillFishPresence(we);
    if (step.id === 'substrate' && we) {
      var subSel = bodyPanel.querySelector('esa-select.wz-substrate-sel');
      if (subSel) {
        // "Select" is the placeholder, not an option: a "— Select —" option wrapped
        // onto three lines in esa-select's list (as wide as its button) and made
        // the first row much taller than the rest. See .wz-substrate-sel in map-sow.css.
        subSel.placeholder = 'Select';
        subSel.options = ['Silt', 'Sand', 'Gravel', 'Cobble', 'Boulders', 'Bedrock']
          .map(function(o){ return {label: o, value: o}; });
        var subD = we.ppData['substrate'];
        subSel.value = (subD && subD.value) || '';
      }
    } else if ((step.id === 'structures' || step.id === 'fp_structures') && we) {
      var pcForSel = getActivePC(we);
      var structsForSel = (pcForSel && pcForSel.structs) || [];
      bodyPanel.querySelectorAll('esa-select.wz-struct-type-sel').forEach(function(sel){
        var s = structsForSel.filter(function(x){ return x.id === sel.dataset.structId; })[0];
        sel.options = STRUCT_TYPE_OPTIONS;
        sel.value = (s && s.structType) || 'cms';
      });
      wireStructSelects(we, bodyPanel);
    } else if (step.id === 'reaches' && we) {
      var reachById = function(id){ return (we.primaryChannels || []).filter(function(x){ return x.id === id; })[0]; };
      bodyPanel.querySelectorAll('esa-select.wz-reach-kind-sel').forEach(function(sel){
        var r = reachById(sel.dataset.pcId);
        sel.options = [{label:'Primary', value:'primary'}, {label:'Secondary', value:'secondary'}];
        sel.value = channelKind(r);
      });
      bodyPanel.querySelectorAll('esa-select.wz-reach-sub-sel').forEach(function(sel){
        var r = reachById(sel.dataset.pcId);
        sel.placeholder = 'Select'; // placeholder, not a "— Select —" option (see substrate above)
        sel.options = SUBSTRATE_OPTIONS.map(function(o){ return {label: o, value: o}; });
        sel.value = (r && r.substrate) || '';
      });
      bodyPanel.querySelectorAll('esa-select.wz-sc-flow-sel').forEach(function(sel){
        var r = reachById(sel.dataset.pcId);
        sel.placeholder = 'Select'; // placeholder, not a "— Select —" option (see substrate above)
        sel.options = [{label:'Perennial', value:'Perennial'}, {label:'Seasonal', value:'Seasonal'}];
        sel.value = (r && r.flowType) || '';
      });
    }
    // Draw elevation chart canvas if reach step is showing it
    if (step.id === 'reach' && we) {
      var _sd = we.ppData['avg_slope'] || {};
      if (_sd._elevProfile) {
        setTimeout(function(){ drawElevChart('elev-chart-' + we.id, _sd._elevProfile); }, 0);
      }
    }
    // Draw the active reach's elevation chart on the Draw reaches step
    if (step.id === 'reaches' && we && getActivePC(we)) {
      var _sowSd = getActivePC(we).sowElev || {};
      if (_sowSd._profile) {
        setTimeout(function(){ drawElevChart('sow-elev-chart-wz-' + we.id, _sowSd._profile); }, 0);
      }
    }
  }
  // Step panels re-render shapes they own (pools, structures, buffers...), which
  // can put back a kind the user hid — re-apply their legend choices.
  applyShapeVisibility();
}

function wizardStepBody(we, step, idx) {
  var h = '<div class="wz-step-num">Step '+(idx+1)+' of '+getVisibleSteps().length+'</div>';
  h += '<div class="wz-step-title">'+step.title+'</div>';
  if (step.perReach) h += wzReachPickerHtml(we, step);

  switch(step.id) {
    case 'setup':
      if (!we) {
        h += '<div class="wz-step-desc">Start by giving this work element a name and selecting the type of habitat work you\'ll be doing.</div>';
        h += '<button class="wz-action-btn" onclick="openWEModal(null)">&#43; Create work element</button>';
        h += '<div class="wz-tip">A work element represents one restoration project or site. You can add more later.</div>';
      } else {
        h += '<div class="wz-status done">&#10003; Work element "<b>'+we.name+'</b>" created.</div>';
        h += '<button class="wz-action-btn secondary" onclick="openWEModal(\''+we.id+'\')">&#9881; Edit name / type</button>';
      }
      break;

    case 'perimeter':
      h += '<div class="wz-step-desc">Draw the outer boundary of your project area. This helps auto-clip the stream reach and other features to your site.</div>';
      var perimDone = we && we.ppData['perimeter'] && we.ppData['perimeter'].layer;
      if (perimDone) {
        var perimAc = ((we.ppData['perimeter'].valueM||0)*0.000247105).toFixed(2);
        h += '<div class="wz-status done">&#10003; Project boundary drawn — <b>'+perimAc+' ac</b></div>';
        h += '<button class="wz-action-btn secondary" onclick="wizardRedraw(\'perimeter\')">&#8635; Redraw boundary</button>';
        h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('perimeter'):'');
      } else {
        h += '<div class="wz-status pending">&#9654; Click the button below, then click on the map to place polygon vertices. Double-click to finish.</div>';
        h += '<button class="wz-action-btn" onclick="wizardDraw(\'perimeter\')">&#9632; Draw project boundary</button>';
        h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('perimeter'):'');
      }
      break;

    case 'reach':
      h += '<div class="wz-step-desc">Identify the stream centerline within your project area. You can auto-detect it from the NHD stream network or draw it manually.</div>';
      var reachD = we && we.ppData['reach_len'];
      var reachDone = reachD && reachD.layer;
      var reachPreTrim = reachD && reachD._preTrim && !reachDone;
      var reachDetecting = reachD && reachD._autoDetecting;
      if (reachDone) {
        var reachFt = Math.round((reachD.valueM||0) * 3.28084).toLocaleString();
        var valleyFt = ppCalcFt(we, 'valley_len');
        var sinuosity = ppCalc(we, 'sinuosity');
        h += '<div class="wz-status done">&#10003; Reach length: <b>'+reachFt+' ft</b></div>';
        // Calculated metrics
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Valley length</span><span class="wz-metric-val '+(valleyFt?'':'missing')+'">'+(valleyFt?Math.round(valleyFt).toLocaleString()+' ft':'calculating…')+'</span></div>';
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Sinuosity</span><span class="wz-metric-val '+(sinuosity?'':'missing')+'">'+(sinuosity||'calculating…')+'</span></div>';
        // Elevation profile
        h += buildElevChartHTML(we.id);
        h += '<button class="wz-action-btn secondary" style="margin-top:12px" onclick="startReachAutoDetect();renderWizardStep()">&#127760; Re-detect from map</button>';
        h += '<button class="wz-action-btn secondary" onclick="wizardRedraw(\'reach_len\')">&#128207; Redraw manually</button>';
        h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('reach_len'):'');
        h += '<button class="wz-action-btn secondary" onclick="startLineEdit(\'pp\',\'reach_len\');renderWizardStep()">&#9998; Edit vertices</button>';
        h += '<button class="wz-action-btn secondary" onclick="flipReachDirection();renderWizardStep()">&#8646; Flip flow direction</button>';
        h += '<div class="wz-tip">Flow direction is normally set from elevation data — flip it manually if that\'s unavailable or looks wrong.</div>';
      } else if (reachPreTrim) {
        var ext = reachD._preTrimExtending;
        h += '<div class="wz-status pending">&#10003; Stream selected — extend if needed, then pick your endpoints.</div>';
        h += '<button class="wz-action-btn'+(ext?' done':'')+'" onclick="'+(ext?'cancelPreTrimExtend()':'startPreTrimExtend()')+';renderWizardStep()">&#8633; '+(ext?'Cancel extend':'Add more stream')+'</button>';
        h += '<button class="wz-action-btn" onclick="proceedToTrim()">&#9135; Pick endpoints</button>';
        h += '<button class="wz-action-btn secondary" onclick="redetectReach();renderWizardStep()">&#127760; Try different stream</button>';
        h += '<button class="wz-action-btn secondary" onclick="cancelPreTrimStep()">&#10005; Cancel</button>';
      } else if (reachDetecting) {
        h += '<div class="wz-status pending">&#9679; Click on the stream on the map to detect it…</div>';
        h += '<button class="wz-action-btn secondary" onclick="cancelPreTrimStep();renderWizardStep()">&#10005; Cancel</button>';
      } else {
        h += '<button class="wz-action-btn" onclick="startReachAutoDetect();renderWizardStep()">&#127760; Auto-detect from map</button>';
        h += '<button class="wz-action-btn secondary" onclick="wizardDraw(\'reach_len\')">&#128207; Draw manually</button>';
        h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('reach_len'):'');
        h += '<div class="wz-tip">Auto-detect queries the NHD stream network — click on the stream to detect it.</div>';
      }
      break;

    case 'ch_width':
      h += '<div class="wz-step-desc">Draw 3 channel width cross-sections along the reach: one in the middle of the top (upstream) third, one in the middle of the middle third, and one in the middle of the bottom (downstream) third. These are used to calculate the average channel width.</div>';
      var chLines = we && we.ppData['ch_width'] && we.ppData['ch_width'].lines ? we.ppData['ch_width'].lines.filter(function(l){return l&&l.lengthM;}) : [];
      h += '<div class="wz-status '+(chLines.length>=3?'done':chLines.length>0?'warning':'pending')+'">';
      h += chLines.length >= 3 ? '&#10003; 3 measurements recorded.' : '&#9654; '+chLines.length+' of 3 measurements drawn.';
      h += '</div>';
      for (var i = 0; i < 3; i++) {
        var ln = chLines[i];
        h += '<div class="wz-metric-row">';
        h += '<span class="wz-metric-label">Measurement '+(i+1)+'</span>';
        h += '<span class="wz-metric-val '+(ln?'':'missing')+'">'+(ln ? Math.round(ln.lengthM*3.28084)+' ft' : 'not drawn')+'</span>';
        h += '<button style="background:'+(ln?'#f3f7fc':'#1e5386')+';color:'+(ln?'#3d3d3d':'#fff')+';border:1px solid '+(ln?'#dcdcdc':'transparent')+';padding:3px 8px;border-radius:3px;font-size:10px;cursor:pointer;margin-left:8px" onclick="wizardDrawLine(\'ch_width\','+i+')">'+(ln?'redo':'draw')+'</button>';
        h += '</div>';
        if (ln) {
          h += '<div style="display:flex;align-items:center;gap:6px;padding:2px 0 4px 0">';
          h += '<span style="font-size:11px;color:var(--color-text-muted);white-space:nowrap">Bank height (ft):</span>';
          h += '<input type="number" min="0" step="0.1" value="'+(ln.bankHt||'')+'" placeholder="0.0" ';
          h += 'style="width:80px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:3px 6px;border-radius:3px;font-size:11px;font-family:var(--font-sans)" ';
          h += 'onchange="ppSetBankHt('+i+',this.value)">';
          h += '</div>';
        }
      }
      if (chLines.length > 0) {
        var avgFt = Math.round(chLines.reduce(function(a,l){return a+l.lengthM;},0)/chLines.length*3.28084);
        h += '<div class="wz-tip">Average channel width: <b>'+avgFt+' ft</b></div>';
      }
      break;

    case 'bank_ht': {
      var bhD = we && we.ppData['bank_ht'];
      var bhVal = bhD && bhD.value;
      h += '<div class="wz-step-desc">Enter the average bank height measured from the water surface at a representative riffle to the top of the bank.</div>';
      h += '<div class="wz-metric-row"><span class="wz-metric-label">Bank height (ft)</span>';
      h += '<input type="number" min="0" step="0.1" placeholder="e.g. 3.5" value="'+(bhVal||'')+'" ';
      h += 'style="width:90px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:4px 8px;border-radius:3px;font-size:12px;font-family:inherit" ';
      h += 'oninput="ppSetVal(\'bank_ht\',this.value);renderWizardStep()">';
      h += '</div>';
      if (bhVal) {
        h += '<div class="wz-status done">&#10003; Bank height recorded: <b>'+bhVal+' ft</b></div>';
      } else {
        
      }
      break;
    }

    case 'substrate': {
      var subD = we && we.ppData['substrate'];
      var subVal = subD && subD.value;
      var subOpts = ['', 'Silt', 'Sand', 'Gravel', 'Cobble', 'Boulders', 'Bedrock'];
      h += '<div class="wz-step-desc">Select the dominant substrate material for this reach based on the prioritization data layer or field observation.</div>';
      h += '<div class="wz-metric-row"><span class="wz-metric-label">Dominant substrate</span>';
      h += '<esa-select class="wz-substrate-sel" size="sm" onchange="ppSetVal(\'substrate\',this.value);renderWizardStep()"></esa-select></div>';
      if (subVal) {
        h += '<div class="wz-status done">&#10003; Substrate recorded: <b>'+subVal+'</b></div>';
      } else {
        
      }
      break;
    }

    case 'fp_left': {
      var dFpL = we && we.ppData['fp_left'];
      var fpLDone = dFpL && dFpL.layer;
      h += '<div class="wz-step-desc">Draw the outer edge of the left floodplain (left bank looking downstream). The inner edge auto-completes along the channel buffer.</div>';
      if (fpLDone) {
        h += '<div class="wz-status done">&#10003; Left floodplain: <b>'+((dFpL.valueM||0)*0.000247105).toFixed(2)+' ac</b></div>';
        h += '<button class="wz-action-btn secondary" onclick="startPPDraw(\'fp_left\',0);renderWizardStep()">&#128207; Redraw</button>';
        h += '<button class="wz-action-btn secondary" onclick="startLineEdit(\'pp\',\'fp_left\');renderWizardStep()">&#9998; Edit vertices</button>';
      } else {
        h += '<button class="wz-action-btn" onclick="startPPDraw(\'fp_left\',0);renderWizardStep()">&#128207; Draw left floodplain edge</button>';
        h += '<div class="wz-tip">Draw along the outer edge of the left bank — the tool will close the polygon against the channel edge.</div>';
      }
      break;
    }

    case 'fp_right': {
      var dFpR = we && we.ppData['fp_right'];
      var fpRDone = dFpR && dFpR.layer;
      h += '<div class="wz-step-desc">Draw the outer edge of the right floodplain (right bank looking downstream). The inner edge auto-completes along the channel buffer.</div>';
      if (fpRDone) {
        h += '<div class="wz-status done">&#10003; Right floodplain: <b>'+((dFpR.valueM||0)*0.000247105).toFixed(2)+' ac</b></div>';
        h += '<button class="wz-action-btn secondary" onclick="startPPDraw(\'fp_right\',0);renderWizardStep()">&#128207; Redraw</button>';
        h += '<button class="wz-action-btn secondary" onclick="startLineEdit(\'pp\',\'fp_right\');renderWizardStep()">&#9998; Edit vertices</button>';
      } else {
        h += '<button class="wz-action-btn" onclick="startPPDraw(\'fp_right\',0);renderWizardStep()">&#128207; Draw right floodplain edge</button>';
        h += '<div class="wz-tip">Draw along the outer edge of the right bank — the tool will close the polygon against the channel edge.</div>';
      }
      break;
    }

    case 'fp_poly': {
      var dFp = we && we.ppData['fp_poly'];
      var fpPolyDone = dFp && dFp.layer;
      h += '<div class="wz-step-desc">Draw a polygon covering the active floodplain. It can be on one or both sides of the channel; any channel area inside it is subtracted automatically to give the net floodplain area.</div>';
      var isEditingFpPoly = lineEditing && lineEditing.type==='pp-poly' && lineEditing.id==='fp_poly';
      if (fpPolyDone) {
        h += '<div class="wz-status done">&#10003; Existing floodplain: <b>'+((dFp.valueM||0)*0.000247105).toFixed(2)+' ac (net)</b></div>';
        if (dFp._outsidePerim) {
          h += '<div class="wz-status warning">&#9888; Some vertices are outside the project boundary — edit or redraw to correct.</div>';
        }
        // Cross-sectional widths at start, middle, end of reach
        var fpWS = calcFpCrossWidthFt(we, 0.05);
        var fpWM = calcFpCrossWidthFt(we, 0.5);
        var fpWE = calcFpCrossWidthFt(we, 0.95);
        if (fpWS !== null || fpWM !== null || fpWE !== null) {
          h += '<div style="margin:8px 0 4px;font-size:11px;font-weight:600;color:var(--color-text-secondary)">Cross-sectional widths</div>';
          var fpReachL = we.ppData['reach_len'] && we.ppData['reach_len'].layer;
          h += fpWidthRowHtml('At reach start', fpWS, fpReachL, dFp, 0.05);
          h += fpWidthRowHtml('At mid-reach', fpWM, fpReachL, dFp, 0.5);
          h += fpWidthRowHtml('At reach end', fpWE, fpReachL, dFp, 0.95);
        }
        h += '<button class="wz-action-btn secondary" onclick="startPolyEdit(\'fp_poly\');renderWizardStep()">'+(isEditingFpPoly?'&#9998; Editing…':'&#9998; Edit vertices')+'</button>';
        h += '<button class="wz-action-btn secondary" onclick="clearPPGeom(\'fp_poly\');startPPDraw(\'fp_poly\',0);renderWizardStep()">&#128207; Redraw</button>';
        h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('fp_poly'):'');
      } else {
        h += '<button class="wz-action-btn" onclick="startPPDraw(\'fp_poly\',0);renderWizardStep()">&#128207; Draw existing floodplain boundary</button>';
        h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('fp_poly'):'');
        h += '<div class="wz-tip">Draw the outer boundary of the active floodplain. Clicks outside the project boundary snap to the nearest boundary point.</div>';
      }
      break;
    }

    case 'pp_wetland': {
      var ppWetItems = (we.fpMulti && we.fpMulti['pp_wetland']) || [];
      h += '<div class="wz-step-desc">Identify any wetland areas already present on the site, before project work begins. Check the National Wetlands Inventory for candidates, or draw manually. Add as many as needed — or skip if none are present.</div>';
      if (wetlandAutoDetecting) {
        h += '<div class="wz-status pending">&#9654; Click a highlighted wetland on the map to add it — click <span style="text-decoration:underline;cursor:pointer" onclick="cancelWetlandAutoDetect()">done</span> when finished.</div>';
        // No candidates currently shown means the last query failed or came back empty —
        // offer a one-click retry instead of making the user cancel and re-click Auto-Detect.
        if (!wetlandAutoLayers.length) {
          h += '<button class="wz-action-btn secondary" onclick="loadWetlandPreview();renderWizardStep()">&#8635; Retry NWI query</button>';
        }
      } else {
        h += '<button class="wz-action-btn secondary" onclick="startWetlandAutoDetect()">&#127760; Auto-detect from map (NWI)</button>';
      }
      h += wzFPMultiSection(we, 'pp_wetland', 'polygon', 'Wetland area', false);
      if (ppWetItems.length) {
        var ppWetSum = fpMultiSum(we, 'pp_wetland');
        h += '<div class="wz-status done" style="margin-top:6px">&#10003; '+ppWetItems.length+' wetland area'+(ppWetItems.length>1?'s':'')+' &middot; '+ppWetSum.acres.toFixed(2)+' ac total</div>';
      }
      break;
    }

    case 'pp_pools': {
      h += '<div class="wz-step-desc">Draw two boundaries for each existing pool — in either order, wherever the pool starts and ends. Everything outside a pool boundary is treated as riffle.</div>';
      var ppPoolsReady = we && getPPChannelPts(we);
      if (!ppPoolsReady) {
        h += '<div class="wz-status warning">&#9888; Draw the stream reach and enter channel width first to generate the channel area.</div>';
      } else {
        var ppUnits = we.ppChuUnits || [];
        var ppPools = ppUnits.filter(function(u){return u.type==='pool';});
        var ppInPoolDraw = ppChuPoolMode;
        if (ppInPoolDraw && ppChuPoolPhase === 1) {
          h += '<div class="wz-status pending">&#9654; Draw the <b>first boundary</b> of the pool on the map…</div>';
        } else if (ppInPoolDraw && ppChuPoolPhase === 2) {
          h += '<div class="wz-status pending">&#9654; Draw the <b>second boundary</b> of the pool on the map…</div>';
        } else {
          h += '<button class="wz-action-btn" onclick="startPPChuPoolDraw()">&#43; Add pool</button>';
        }
        if (ppPools.length > 0) {
          h += '<div style="margin-top:10px">';
          var ppPIdx = 0;
          ppUnits.forEach(function(u) {
            if (u.type !== 'pool') return;
            ppPIdx++;
            var ac = u.areaM2 ? (u.areaM2*0.000247105).toFixed(3)+' ac' : '—';
            h += '<div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;margin-bottom:4px;';
            h += 'background:#1a7abf18;border:2px solid #1a7abf55;border-radius:5px">';
            h += '<span style="font-size:12px;font-weight:600;color:#1a7abf">Pool '+ppPIdx+'</span>';
            h += '<span style="font-size:11px;color:#555">'+ac+'</span>';
            h += '<button onclick="removePPChuPool(\''+u.id+'\');renderWizardStep()" title="Remove pool" ';
            h += 'style="background:transparent;border:none;color:#c44a4a;font-size:14px;cursor:pointer;padding:0 4px;line-height:1">&#10005;</button>';
            h += '</div>';
          });
          h += '</div>';
          h += '<div class="wz-status done" style="margin-top:6px">&#10003; '+ppPools.length+' pool'+(ppPools.length>1?'s':'')+' identified.</div>';
        } else if (!ppInPoolDraw && ppUnits.length >= 1) {
          h += '<div class="wz-tip" style="margin-top:8px">No pools yet — click <b>Add pool</b> and draw two boundary lines to mark a pool. Leave blank for all-riffle.</div>';
        }
      }
      break;
    }

    case 'pp_pool_details': {
      h += '<div class="wz-step-desc">Enter measurements for each pre-project channel unit.</div>';
      var ppDetUnits = (we && we.ppChuUnits) ? we.ppChuUnits : [];
      if (ppDetUnits.length < 1) {
        h += '<div class="wz-status warning">&#9888; Go back and identify pool locations first.</div>';
      } else {
        ppDetUnits.forEach(function(u) {
          var isPool = u.type === 'pool';
          var col = CHU_COLOR[u.type || 'unassigned'];
          var typeLabel = u._displayLabel || (isPool ? 'Pool' : 'Riffle');
          var ac = u.areaM2 ? (u.areaM2*0.000247105).toFixed(3)+' ac' : '—';
          var ft = u.lengthM ? Math.round(u.lengthM*3.28084)+' ft' : '—';
          h += '<div style="background:#fff;border:2px solid '+col+'33;border-radius:6px;padding:10px;margin-bottom:8px">';
          h += '<div style="display:flex;align-items:center;margin-bottom:8px">';
          h += '<span style="font-size:12px;font-weight:700;color:'+col+'">'+typeLabel+'</span>';
          h += '</div>';
          if (isPool) {
            h += '<div style="display:flex;align-items:center;gap:8px;font-size:11px;color:#525252">';
            h += '<label style="flex:1">Avg depth at low flow (ft)</label>';
            h += '<input type="number" min="0" step="0.1" style="width:70px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:3px 6px;border-radius:3px;font-size:11px" ';
            h += 'value="'+(u.avgDepth||'')+'" placeholder="0.0" onchange="wizardSetPPChuDepth(&apos;'+u.id+'&apos;,this.value)">';
            h += '</div>';
          } else {
            h += '<div style="display:flex;align-items:center;gap:8px;font-size:11px;color:#525252">';
            h += '<label style="flex:1">Boulder count</label>';
            h += '<input type="number" min="0" style="width:70px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:3px 6px;border-radius:3px;font-size:11px" ';
            h += 'value="'+(u.boulderCount!==undefined&&u.boulderCount!==null?u.boulderCount:'')+'" placeholder="0" onchange="wizardSetPPChuBoulders(&apos;'+u.id+'&apos;,this.value)">';
            h += '</div>';
          }
          h += '<div style="display:flex;gap:8px;margin-top:6px;font-size:10px;color:#7c7c7c">';
          h += '<span>'+ac+'</span><span>'+ft+'</span>';
          h += '</div></div>';
        });
      }
      break;
    }

    case 'buffers': {
      h += '<div class="wz-step-desc">Review the auto-calculated areas on the map. Edit vertices if the shaded polygons don\'t match the real boundaries.</div>';
      var achB = we && we.ppData['area_ch'];
      var fpPolyB = we && we.ppData['fp_poly'];
      var fpLB = we && we.ppData['fp_left'];
      var fpRB = we && we.ppData['fp_right'];
      var achDoneB = achB && (achB.layer || achB.bufferLayer);
      var fpPolyDoneB = fpPolyB && fpPolyB.layer;
      var fpLDoneB = fpLB && fpLB.layer;
      var fpRDoneB = fpRB && fpRB.layer;
      h += '<div class="wz-metric-row"><span class="wz-metric-label">Area of channel</span>';
      h += achDoneB ? '<span class="wz-metric-val">'+((achB.valueM||0)*0.000247105).toFixed(2)+' ac</span>' : '<span class="wz-metric-val missing">pending channel widths</span>';
      h += achDoneB ? '<button style="background:#f3f7fc;color:#3d3d3d;border:1px solid #dcdcdc;padding:3px 8px;border-radius:3px;font-size:10px;cursor:pointer;margin-left:8px" onclick="startPolyEdit(\'area_ch\')">edit</button>' : '';
      h += '</div>';
      if (fpPolyDoneB) {
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Existing floodplain (net)</span>';
        h += '<span class="wz-metric-val">'+((fpPolyB.valueM||0)*0.000247105).toFixed(2)+' ac</span>';
        h += '<button style="background:#f3f7fc;color:#3d3d3d;border:1px solid #dcdcdc;padding:3px 8px;border-radius:3px;font-size:10px;cursor:pointer;margin-left:8px" onclick="clearPPGeom(\'fp_poly\');startPPDraw(\'fp_poly\',0)">redraw</button>';
        h += '</div>';
      } else if (fpLDoneB || fpRDoneB) {
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Left floodplain</span>';
        h += fpLDoneB ? '<span class="wz-metric-val">'+((fpLB.valueM||0)*0.000247105).toFixed(2)+' ac</span>' : '<span class="wz-metric-val missing">not drawn</span>';
        h += '</div>';
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Right floodplain</span>';
        h += fpRDoneB ? '<span class="wz-metric-val">'+((fpRB.valueM||0)*0.000247105).toFixed(2)+' ac</span>' : '<span class="wz-metric-val missing">not drawn</span>';
        h += '</div>';
      } else {
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Existing floodplain</span><span class="wz-metric-val missing">not drawn</span></div>';
      }
      if (!achDoneB) {
        h += '<div class="wz-status warning">&#9888; Go back and draw channel width measurements to auto-generate the channel area.</div>';
      } else if (!fpPolyDoneB && !fpLDoneB && !fpRDoneB) {
        h += '<div class="wz-status warning">&#9888; Go back and draw the floodplain boundary.</div>';
      } else {
        // Named colors here ("blue"/"green") would drift the moment someone repicks
        // a role in the map color editor — read the live swatches instead, same as
        // the legend does, so this always matches whatever's actually on the map.
        var swatch = 'display:inline-block;width:10px;height:10px;border-radius:2px;vertical-align:-1px;margin:0 2px';
        h += '<div class="wz-tip">The shaded areas show the channel <span style="'+swatch+';background:'+mapColor('channel')+'"></span> and floodplain <span style="'+swatch+';background:'+mapColor('floodplain')+'"></span>. Edit if they don\'t match the real boundaries.</div>';
      }
      break;
    }

    case 'fp_split':
      h += '<div class="wz-step-desc">The floodplain has been automatically split into left and right banks. If the sides are swapped, use Flip left / right.</div>';
      var fpSplit = we && we.ppData['area_fp'] && we.ppData['area_fp'].fpSplit;
      var fpReady = we && we.ppData['area_fp'] && (we.ppData['area_fp'].layer || we.ppData['area_fp'].bufferLayer);
      if (fpSplit) {
        var fpL = we.ppData['fp_left'], fpR = we.ppData['fp_right'];
        h += '<div class="wz-status done">&#10003; Floodplain split complete.</div>';
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Left floodplain</span><span class="wz-metric-val">'+((fpL&&fpL.valueM||0)*0.000247105).toFixed(2)+' ac</span></div>';
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Right floodplain</span><span class="wz-metric-val">'+((fpR&&fpR.valueM||0)*0.000247105).toFixed(2)+' ac</span></div>';
        h += '<button class="wz-action-btn secondary" onclick="doFpFlip(\''+we.id+'\');renderWizardStep()">&#8646; Flip left / right</button>';
        h += '<button class="wz-action-btn secondary" onclick="doFpSplit(\''+we.id+'\');renderWizardStep()">&#8635; Re-split</button>';
      } else if (fpReady) {
        h += '<div class="wz-status pending">&#9654; Calculating split…</div>';
      } else {
        h += '<div class="wz-status warning">&#9888; Complete earlier steps to generate the floodplain area first.</div>';
      }
      break;

    case 'pp_done':
      h += '<div class="wz-step-desc">Pre-project conditions are complete. Now move on to entering your habitat work details.</div>';
      h += '<div class="wz-status done" style="font-size:13px;padding:14px">&#10003; <b>Pre-project entry complete!</b></div>';
      if (we) {
        var bhVal = (function(){ var bh=ppCalc(we,'bank_ht'); return bh!==null?bh.toFixed(1)+' ft':null; })();
        var fpPolyAc = (we.ppData['fp_poly'] && we.ppData['fp_poly'].valueM) ? (we.ppData['fp_poly'].valueM*0.000247105).toFixed(2)+' ac (net)' : null;
        var fpLAc   = ppAcres(we,'fp_left')  ? ppAcres(we,'fp_left').toFixed(2)+' ac'  : null;
        var fpRAc   = ppAcres(we,'fp_right') ? ppAcres(we,'fp_right').toFixed(2)+' ac' : null;
        var ppMetrics = [
          ['Reach length',       ppLenFt(we,'reach_len') ? Math.round(ppLenFt(we,'reach_len')).toLocaleString()+' ft' : null],
          ['Channel width (avg)',ppMultiAvgFt(we,'ch_width') ? Math.round(ppMultiAvgFt(we,'ch_width'))+' ft' : null],
          ['Substrate',          we.ppData['substrate'] && we.ppData['substrate'].value ? we.ppData['substrate'].value : null],
          ['Area of channel',    ppAcres(we,'area_ch') ? ppAcres(we,'area_ch').toFixed(2)+' ac' : null],
          ['Existing floodplain area', fpPolyAc || (fpLAc||fpRAc ? (fpLAc||'—')+' L / '+(fpRAc||'—')+' R' : null)],
          ['Existing floodplain width — reach start',  (function(){ var v=calcFpCrossWidthFt(we,0.05); return v?v.toLocaleString()+' ft':null; })()],
          ['Existing floodplain width — mid-reach', (function(){ var v=calcFpCrossWidthFt(we,0.5);  return v?v.toLocaleString()+' ft':null; })()],
          ['Existing floodplain width — reach end',    (function(){ var v=calcFpCrossWidthFt(we,0.95); return v?v.toLocaleString()+' ft':null; })()]
        ];
        // Only include bank height row if a value has been entered
        if (bhVal) ppMetrics.splice(2, 0, ['Bank height (avg)', bhVal]);
        ppMetrics.forEach(function(m) {
          h += '<div class="wz-metric-row"><span class="wz-metric-label">'+m[0]+'</span>';
          h += '<span class="wz-metric-val '+(m[1]?'':'missing')+'">'+( m[1] || 'not entered')+'</span></div>';
        });
        h += '<div class="wz-group-head divided">Fish species present (StreamNet)</div>';
        h += fishPresencePlaceholder(we, 'rows');
      }
      h += '<div class="wz-tip">Click Next to begin entering habitat work details.</div>';
      break;

    case 'pc_metrics': {
      var pcmEV = pcExcavationCY(we); // client-entered value — see setPCExcavationVol()
      h += '<div class="wz-step-desc">Additional complexity metrics for this reach.</div>';
      var pcmReachSL = getActivePC(we).sowLayers['pc-reach'];
      var pcmStreamMi = pcmReachSL && pcmReachSL.valueM ? (pcmReachSL.valueM * 0.000621371).toFixed(3)+' mi' : null;
      h += '<div class="wz-metric-row"><span class="wz-metric-label">Stream miles with improved floodplain connectivity</span><span class="wz-metric-val '+(pcmStreamMi?'':'missing')+'">'+(pcmStreamMi||'draw this reach to calculate')+'</span></div>';
      h += '<div style="display:flex;align-items:center;gap:8px;margin:8px 0">';
      h += '<label style="font-size:12px;color:var(--color-text-secondary);white-space:nowrap">Excavation volume (CY):</label>';
      h += '<input id="wz-pc-excav-input" type="number" min="0" step="1" placeholder="e.g. 500" value="'+(pcmEV||'')+'"';
      h += ' style="width:100px;border:1px solid var(--color-border);border-radius:4px;padding:4px 8px;font-size:13px;font-family:var(--font-sans)"';
      h += ' onchange="setPCExcavationVol(this.value)">';
      h += '<span style="font-size:12px;color:var(--color-text-muted)">CY</span>';
      h += '</div>';
      if (pcmEV > 0) {
        h += '<div class="wz-status done" style="margin-top:4px">&#10003; Excavation volume: <b>'+pcmEV.toLocaleString()+' CY</b></div>';
      }
      break;
    }

    case 'pc_gravel': {
      h += '<div class="wz-step-desc">Drop a pin for each gravel placement, then enter its length and depth.</div>';
      var gPlacements = getActivePC(we).gravelPlacements || [];
      h += '<div class="wz-struct-actions"><button class="pm-draw-btn" onclick="wizardAddGravelPlacement()">&#43; Add gravel placement</button>' + (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('gravel','add'):'') + '</div>';
      if (!gPlacements.length) {
        h += '<div class="wz-status pending">&#9654; No placements yet.</div>';
      }
      var pcWidthFt = pcChannelWidthFt(we);
      var gravelTotalCY = 0, gravelAny = false, gravelTotalLenFt = 0;
      var gravelDepths = gPlacements.filter(function(p){return p.depth;}).map(function(p){return parseFloat(p.depth);});
      gPlacements.forEach(function(p){ if (p.length) gravelTotalLenFt += parseFloat(p.length); });
      gPlacements.forEach(function(p, pi) {
        var isWaiting = pendingGravelPoint && pendingGravelPoint.placementId === p.id;
        var vol = (pcWidthFt && p.length && p.depth) ? (parseFloat(p.length) * parseFloat(p.depth) * pcWidthFt / 27) : null;
        if (vol !== null) { gravelTotalCY += vol; gravelAny = true; }
        h += '<div style="background:#fff;border:1px solid #dcdcdc;border-radius:5px;padding:8px;margin-bottom:6px">';
        h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">';
        h += '<span style="font-size:11px;font-weight:600;color:#c07820">Placement '+(pi+1)+'</span>';
        h += '<span style="cursor:pointer;color:#ef4444;font-size:12px" onclick="wizardDelGravelPlacement(\''+p.id+'\')">&#10005;</span>';
        h += '</div>';
        if (p.latlng) {
          h += '<div style="font-size:11px;color:#0f6849;margin-bottom:6px">&#10003; Placed on map</div>';
        } else {
          h += '<button class="pm-draw-btn'+(isWaiting?' active':'')+'" style="width:100%;height:auto;padding:5px;margin-bottom:6px" onclick="startGravelPoint(\''+p.id+'\')">&#9679; '+(isWaiting?'Click map to place…':'Place on map')+'</button>';
        }
        h += '<div style="display:flex;gap:8px">';
        h += '<div style="flex:1"><div style="font-size:10px;color:#7c7c7c;margin-bottom:2px">Length (ft)</div><input type="number" min="0" step="1" value="'+(p.length||'')+'" placeholder="0" style="width:100%;box-sizing:border-box;border:1px solid #dcdcdc;border-radius:3px;padding:3px 6px;font-size:11px;font-family:var(--font-sans)" onchange="wizardSetGravelField(\''+p.id+'\',\'length\',this.value)"></div>';
        h += '<div style="flex:1"><div style="font-size:10px;color:#7c7c7c;margin-bottom:2px">Depth (ft)</div><input type="number" min="0" step="0.1" value="'+(p.depth||'')+'" placeholder="0" style="width:100%;box-sizing:border-box;border:1px solid #dcdcdc;border-radius:3px;padding:3px 6px;font-size:11px;font-family:var(--font-sans)" onchange="wizardSetGravelField(\''+p.id+'\',\'depth\',this.value)"></div>';
        h += '</div>';
        if (vol !== null) {
          h += '<div style="font-size:10px;color:#7c7c7c;margin-top:4px">~ '+vol.toFixed(1)+' CY</div>';
        } else if (!pcWidthFt) {
          h += '<div style="font-size:10px;color:#7c7c7c;margin-top:4px;font-style:italic">Enter the channel width to estimate volume</div>';
        }
        h += '</div>';
      });
      if (gPlacements.length) {
        var gravelAvgDepth = gravelDepths.length ? (gravelDepths.reduce(function(a,v){return a+v;},0)/gravelDepths.length) : null;
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Total gravel placement length</span><span class="wz-metric-val'+(gravelTotalLenFt?'':' missing')+'">'+(gravelTotalLenFt?Math.round(gravelTotalLenFt)+' ft':'not entered')+'</span></div>';
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Average gravel placement depth</span><span class="wz-metric-val'+(gravelAvgDepth!==null?'':' missing')+'">'+(gravelAvgDepth!==null?gravelAvgDepth.toFixed(1)+' ft':'not entered')+'</span></div>';
      }
      if (gravelAny) {
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Total gravel volume</span><span class="wz-metric-val"><b>'+gravelTotalCY.toFixed(1)+' CY</b></span></div>';
      }
      break;
    }

    case 'pc_fp': {
      var dPCFP = we && getActivePC(we).ppData['pc_fp'];
      var pcFPDone = dPCFP && dPCFP.layer;
      var isEditingPCFP = lineEditing && lineEditing.type==='pp-poly' && lineEditing.id==='pc_fp';
      h += '<div class="wz-step-desc">Draw a polygon covering the designed floodplain for this reach. It can be on one or both sides of the reach; any channel area inside it is subtracted automatically to give the net designed floodplain area.' + (drawnReaches(we).length > 1 ? ' Where it overlaps another reach\'s designed floodplain, the overlap counts only for the one drawn first.' : '') + ' Your pre-project floodplain is the dashed green outline on the map.</div>';
      if (pcFPDone) {
        h += '<div class="wz-status done">&#10003; Designed floodplain: <b>'+((dPCFP.valueM||0)*0.000247105).toFixed(2)+' ac (net)</b></div>';
        var fpAc = function(m2){ return (m2 * 0.000247105).toFixed(2) + ' ac'; };
        (dPCFP._lost || []).forEach(function(o){ h += '<div class="wz-tip">' + fpAc(o.m2) + ' of what you drew is already counted in the floodplain for ' + gisEscSafe(o.name) + ', so it\'s left out here.</div>'; });
        (dPCFP._kept || []).forEach(function(o){ h += '<div class="wz-tip">' + fpAc(o.m2) + ' overlaps the floodplain drawn for ' + gisEscSafe(o.name) + '. It\'s counted here, not there.</div>'; });
        if (!dPCFP.valueM) h += '<div class="wz-status warning">&#9888; Nothing is left after the overlap and channel area are taken out. Edit or redraw it.</div>';
        if (dPCFP._outsidePerim) {
          h += '<div class="wz-status warning">&#9888; Some vertices are outside the project boundary — edit or redraw to correct.</div>';
        }
        var pcfpWS = calcPCFPCrossWidthFt(we, 0.05);
        var pcfpWM = calcPCFPCrossWidthFt(we, 0.5);
        var pcfpWE = calcPCFPCrossWidthFt(we, 0.95);
        if (pcfpWS !== null || pcfpWM !== null || pcfpWE !== null) {
          h += '<div style="margin:8px 0 4px;font-size:11px;font-weight:600;color:var(--color-text-secondary)">Cross-sectional widths</div>';
          var pcReachL = getActivePC(we).sowLayers['pc-reach'] && getActivePC(we).sowLayers['pc-reach'].layer;
          h += fpWidthRowHtml('At channel start', pcfpWS, pcReachL, dPCFP, 0.05);
          h += fpWidthRowHtml('At mid-channel', pcfpWM, pcReachL, dPCFP, 0.5);
          h += fpWidthRowHtml('At channel end', pcfpWE, pcReachL, dPCFP, 0.95);
        }
        h += '<button class="wz-action-btn secondary" onclick="startPolyEdit(\'pc_fp\');renderWizardStep()">'+(isEditingPCFP?'&#9998; Editing…':'&#9998; Edit vertices')+'</button>';
        h += '<button class="wz-action-btn secondary" onclick="clearPPGeom(\'pc_fp\');startPPDraw(\'pc_fp\',0);renderWizardStep()">&#128207; Redraw</button>';
        h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('pc_fp'):'');
      } else {
        h += '<button class="wz-action-btn" onclick="startPPDraw(\'pc_fp\',0);renderWizardStep()">&#128207; Draw designed floodplain</button>';
        h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('pc_fp'):'');
        var ppFpForCopy = we && we.ppData['fp_poly'];
        if (ppFpForCopy && ppFpForCopy._pts && ppFpForCopy._pts.length >= 3) {
          h += '<button class="wz-action-btn secondary" onclick="copyPPFloodplainToDesign()">&#8942; Copy pre-project floodplain</button>';
        }
        h += '<div class="wz-tip">Draw the outer boundary of the designed floodplain. Clicks outside the project boundary snap to the nearest boundary point. If the design keeps the existing floodplain, copy it as a starting point instead.</div>';
      }
      break;
    }

    case 'reaches': {
      var rList = we.primaryChannels || [];
      var rActive = getActivePC(we);
      var rHasPP = !!(we.ppData['reach_len'] && we.ppData['reach_len'].layer);
      var rBtn = 'style="margin:0"';
      h += '<div class="wz-step-desc">Draw every reach in the design and mark each one as primary or secondary. You can add as many of each as you need. Next, you\'ll measure the width of each reach and identify its pools. Your pre-project reach is shown on the map for reference.</div>';
      rList.forEach(function(pc) {
        var isAct = rActive && pc.id === rActive.id;
        var drawn = channelDrawn(pc);
        var sec = channelKind(pc) === 'secondary';
        var col = pcChannelColor(we, pc.id);
        var drawingThis = isAct && sowDrawing && sowDrawing.id === 'pc-reach';
        var editingThis = isAct && lineEditing && lineEditing.type === 'sow' && lineEditing.id === 'pc-reach';
        var lenTxt = drawn ? Math.round(pc.sowLayers['pc-reach'].valueM * 3.28084).toLocaleString() + ' ft' : 'Not drawn';
        h += '<div style="background:#fff;border:' + (isAct ? '2px solid ' + col : '1px solid #dcdcdc') + ';border-radius:6px;padding:8px 10px;margin-bottom:8px">';
        h += '<div style="display:flex;align-items:center;gap:8px;cursor:pointer" onclick="selectReach(\'' + pc.id + '\')" title="Select ' + pc.name + '">';
        h += '<span aria-hidden="true" style="width:16px;height:4px;border-radius:2px;background:' + col + ';flex-shrink:0"></span>';
        h += '<span style="flex:1;min-width:0"><span style="display:block;font-size:13px;font-weight:600">' + pc.name + '</span>';
        h += '<span style="display:block;font-size:12px;color:var(--color-text-muted)">' + lenTxt + '</span></span>';
        h += '<button onclick="event.stopPropagation();removeReach(\'' + pc.id + '\')" title="Remove ' + pc.name + '" aria-label="Remove ' + pc.name + '" style="background:transparent;border:none;color:#c44a4a;font-size:14px;cursor:pointer;padding:0 4px;line-height:1">&#10005;</button>';
        h += '</div>';
        h += '<div style="display:flex;align-items:center;gap:8px;margin-top:8px">';
        h += '<label style="font-size:12px;color:var(--color-text-secondary);min-width:72px">Reach type</label>';
        h += '<esa-select class="wz-reach-kind-sel" size="sm" data-pc-id="' + pc.id + '" onchange="setReachKind(\'' + pc.id + '\',this.value)"></esa-select>';
        h += '</div>';
        if (sec) {
          h += '<div style="display:flex;align-items:center;gap:8px;margin-top:6px">';
          h += '<label style="font-size:12px;color:var(--color-text-secondary);min-width:72px">Flow type</label>';
          h += '<esa-select class="wz-sc-flow-sel" size="sm" data-pc-id="' + pc.id + '" onchange="setReachFlowType(\'' + pc.id + '\',this.value)"></esa-select>';
          h += '</div>';
        }
        h += '<div style="display:flex;align-items:center;gap:8px;margin-top:6px">';
        h += '<label style="font-size:12px;color:var(--color-text-secondary);min-width:72px">Substrate</label>';
        h += '<esa-select class="wz-substrate-sel wz-reach-sub-sel" size="sm" data-pc-id="' + pc.id + '" onchange="setReachSubstrate(\'' + pc.id + '\',this.value)"></esa-select>';
        h += '</div>';
        h += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">';
        if (drawingThis) {
          h += '<div class="wz-status pending" style="margin:0;width:100%">&#9654; Click along the reach on the map. Double-click to finish.</div>';
        } else if (drawn) {
          h += '<button class="pm-draw-btn secondary" ' + rBtn + ' onclick="startReachDraw(\'' + pc.id + '\')">&#128207; Redraw</button>';
          h += '<button class="pm-draw-btn secondary" ' + rBtn + ' onclick="selectReach(\'' + pc.id + '\',true);startLineEdit(\'sow\',\'pc-reach\');renderWizardStep()">&#9998; ' + (editingThis ? 'Editing…' : 'Edit vertices') + '</button>';
          h += '<button class="pm-draw-btn secondary" ' + rBtn + ' onclick="selectReach(\'' + pc.id + '\',true);flipPCReachDirection()">&#8646; Flip flow direction</button>';
          h += (typeof gisReachImportHtml === 'function' ? gisReachImportHtml(pc, rBtn) : '');
        } else {
          h += '<button class="pm-draw-btn" ' + rBtn + ' onclick="startReachDraw(\'' + pc.id + '\')">&#128207; Draw ' + pc.name.charAt(0).toLowerCase() + pc.name.slice(1) + '</button>';
          if (rHasPP && !sec) h += '<button class="pm-draw-btn secondary" ' + rBtn + ' onclick="selectReach(\'' + pc.id + '\',true);copyPPReachToPrimaryChannel()">&#8942; Copy pre-project reach</button>';
          h += (typeof gisReachImportHtml === 'function' ? gisReachImportHtml(pc, rBtn) : '');
        }
        h += '</div>';
        if (drawn && isAct) {
          var rVm = reachValleyM(pc), rLm = pc.sowLayers['pc-reach'].valueM;
          h += '<div style="margin-top:8px">';
          h += '<div class="wz-metric-row"><span class="wz-metric-label">Valley length</span><span class="wz-metric-val">' + (rVm ? Math.round(rVm * 3.28084).toLocaleString() + ' ft' : '—') + '</span></div>';
          h += '<div class="wz-metric-row"><span class="wz-metric-label">Sinuosity</span><span class="wz-metric-val">' + (rVm && rLm ? (rLm / rVm).toFixed(2) : '—') + '</span></div>';
          if (pc.sowLayers['pc-reach']._copiedFromPP && pc._copiedFromPP && pc._copiedFromPP.widthLines) {
            h += '<div class="wz-tip">Copied the pre-project width measurements too. You can redo them in this reach\'s Channel width step.</div>';
          }
          if (pc.sowLayers['pc-reach']._copiedFromPP && pc._copiedFromPP && pc._copiedFromPP.substrate && pc.substrate) {
            h += '<div class="wz-tip">Substrate filled in from pre-project. Change it if the design differs.</div>';
          }
          h += buildSOWElevChartHTML(we);
          h += '</div>';
        }
        h += '</div>';
      });
      // Draw one of either kind, or import any number of both from one GIS file
      // (each feature fills an empty reach of its kind first, then adds new ones).
      h += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px">';
      h += '<button class="pm-draw-btn" ' + rBtn + ' onclick="addReach(\'primary\')">&#43; Add primary channel</button>';
      h += '<button class="pm-draw-btn" ' + rBtn + ' onclick="addReach(\'secondary\')">&#43; Add secondary channel</button>';
      if (typeof gisImportButtonHtml === 'function') h += gisImportButtonHtml('reaches', 'add').replace('class="pm-draw-btn secondary"', 'class="pm-draw-btn secondary" ' + rBtn).replace('Import from file', 'Import reaches from file');
      h += '</div>';
      var rDrawn = rList.filter(channelDrawn);
      var rMissingFlow = rList.filter(function(pc){ return channelKind(pc) === 'secondary' && channelDrawn(pc) && !pc.flowType; });
      if (rDrawn.length && wizardStepStatus(we, 'reaches') === 'done') {
        h += '<div class="wz-status done">&#10003; ' + (rDrawn.length === 1 ? '1 reach' : 'All ' + rDrawn.length + ' reaches') + ' drawn.</div>';
      } else if (rMissingFlow.length) {
        h += '<div class="wz-tip">Choose a flow type for each secondary channel.</div>';
      } else if (rDrawn.length) {
        h += '<div class="wz-tip">Draw or remove the reaches marked "Not drawn" to continue.</div>';
      }
      h += '<div class="wz-tip">Flow direction is normally set from elevation data. Flip it if that\'s unavailable or looks wrong.</div>';
      break;
    }

    case 'pc_width': {
      var wPc = getActivePC(we);
      var wDrawn = channelDrawn(wPc);
      var wLinesAll = (wPc.ppData['pc_ch_width'] && wPc.ppData['pc_ch_width'].lines) || [];
      var wLines = pcWidthLines(wPc);
      h += '<div class="wz-step-desc">Draw 3 width cross-sections along this reach: one in the middle of the top (upstream) third, one in the middle of the middle third, and one in the middle of the bottom (downstream) third. Each line stays perpendicular to the reach: click one bank, then the other. The average width sets the channel area used for pools and gravel volume.' + (drawnReaches(we).length > 1 ? ' The reach you\'re measuring is the bold one on the map.' : '') + '</div>';
      if (!wDrawn) {
        h += '<div class="wz-status warning">&#9888; Draw this reach first, in the Draw reaches step.</div>';
        break;
      }
      h += '<div class="wz-struct-reach-head"><span class="wz-struct-reach-swatch" style="background:' + pcChannelColor(we, wPc.id) + '"></span><span class="wz-struct-reach-name">' + gisEscSafe(wPc.name) + '</span></div>';
      h += '<div class="wz-status ' + (wLines.length >= 3 ? 'done' : wLines.length > 0 ? 'warning' : 'pending') + '">';
      h += wLines.length >= 3 ? '&#10003; 3 measurements recorded.' : '&#9654; ' + wLines.length + ' of 3 measurements drawn.';
      h += '</div>';
      var wStray = pcStrayWidthLines(wPc);
      if (wStray.length) {
        h += '<div class="wz-status warning">&#9888; This reach doesn\'t cross measurement' + (wStray.length > 1 ? 's ' : ' ') + wStray.join(' and ').replace(/ and (?=.* and )/g, ', ') + '. Redo ' + (wStray.length > 1 ? 'them' : 'it') + ' where the reach is now. Until then the recorded width' + (wStray.length > 1 ? 's are' : ' is') + ' still used in the average.</div>';
      }
      var wDrawingIdx = (ppDrawing && ppDrawing.metricId === 'pc_ch_width') ? ppDrawing.idx : -1;
      for (var wi = 0; wi < 3; wi++) {
        var wl = wLinesAll[wi] && wLinesAll[wi].lengthM ? wLinesAll[wi] : null;
        h += '<div class="wz-metric-row">';
        h += '<span class="wz-metric-label">Measurement ' + (wi + 1) + '</span>';
        h += '<span class="wz-metric-val ' + (wl ? '' : 'missing') + '">' + (wDrawingIdx === wi ? 'drawing…' : wl ? Math.round(wl.lengthM * 3.28084) + ' ft' : 'not drawn') + '</span>';
        h += '<button class="pm-draw-btn' + (wl ? ' secondary' : '') + (wDrawingIdx === wi ? ' active' : '') + '" style="margin-left:8px" onclick="wizardDrawLine(\'pc_ch_width\',' + wi + ');renderWizardStep()">' + (wl ? 'Redo' : 'Draw') + '</button>';
        h += '</div>';
        if (wl) {
          h += '<div style="display:flex;align-items:center;gap:6px;padding:2px 0 4px 0">';
          h += '<span style="font-size:11px;color:var(--color-text-muted);white-space:nowrap">Bank height (ft):</span>';
          h += '<input type="number" min="0" step="0.1" value="' + (wl.bankHt || '') + '" placeholder="0.0" ';
          h += 'style="width:80px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:3px 6px;border-radius:3px;font-size:11px;font-family:var(--font-sans)" ';
          h += 'onchange="pcSetBankHt(' + wi + ',this.value)">';
          h += '</div>';
        }
      }
      if (wLines.length) {
        var wAvg = wPc.inputVals['pc-width'], wBh = pcAvgBankHt(wPc);
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Average channel width</span><span class="wz-metric-val">' + Math.round(wAvg) + ' ft</span></div>';
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Average bank height</span><span id="wz-pc-avg-bh" class="wz-metric-val' + (wBh ? '' : ' missing') + '">' + (wBh ? wBh + ' ft' : 'not entered') + '</span></div>';
      }
      if (wPc._copiedFromPP && wPc._copiedFromPP.widthLines && wLines.length) {
        h += '<div class="wz-tip">These started as the pre-project measurements. Redo any that differ in the design.</div>';
      }
      break;
    }

    case 'chu_split': {
      h += '<div class="wz-step-desc">Draw two boundaries for each pool — in either order, wherever the pool starts and ends. Everything outside a pool boundary is treated as riffle.</div>';
      var chuSplitReady = we && getCHUChannelPts(we);
      if (!chuSplitReady) {
        h += '<div class="wz-status warning">&#9888; Measure this reach\'s width first (Channel width step) to generate the channel area.</div>';
      } else {
        var units = getActivePC(we).chuUnits || [];
        var pools = units.filter(function(u){return u.type==='pool';});
        var inPoolDraw = chuPoolMode;
        if (inPoolDraw && chuPoolPhase === 1) {
          h += '<div class="wz-status pending">&#9654; Draw the <b>first boundary</b> of the pool on the map…</div>';
        } else if (inPoolDraw && chuPoolPhase === 2) {
          h += '<div class="wz-status pending">&#9654; Draw the <b>second boundary</b> of the pool on the map…</div>';
        } else {
          h += '<button class="wz-action-btn" onclick="showInnerTab(\'work\');startCHUPoolDraw()">&#43; Add pool</button>';
        }
        if (pools.length > 0) {
          h += '<div style="margin-top:10px">';
          var pIdx = 0;
          units.forEach(function(u) {
            if (u.type !== 'pool') return;
            pIdx++;
            var ac = u.areaM2 ? (u.areaM2*0.000247105).toFixed(3)+' ac' : '—';
            h += '<div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;margin-bottom:4px;';
            h += 'background:#1a7abf18;border:2px solid #1a7abf55;border-radius:5px">';
            h += '<span style="font-size:12px;font-weight:600;color:#1a7abf">Pool '+pIdx+'</span>';
            h += '<span style="font-size:11px;color:#555">'+ac+'</span>';
            h += '<button onclick="removeCHUPool(\''+u.id+'\');renderWizardStep()" title="Remove pool" ';
            h += 'style="background:transparent;border:none;color:#c44a4a;font-size:14px;cursor:pointer;padding:0 4px;line-height:1">&#10005;</button>';
            h += '</div>';
          });
          h += '</div>';
          h += '<div class="wz-status done" style="margin-top:6px">&#10003; '+pools.length+' pool'+(pools.length>1?'s':'')+' identified.</div>';
        } else if (!inPoolDraw && units.length >= 1) {
          h += '<div class="wz-tip" style="margin-top:8px">No pools yet — click <b>Add pool</b> and draw two boundary lines to mark a pool. Leave blank for all-riffle.</div>';
        }
      }
      break;
    }

    case 'chu_details': {
      h += '<div class="wz-step-desc">Enter measurements for each channel unit.</div>';
      var detUnits = (we && getActivePC(we).chuUnits) ? getActivePC(we).chuUnits : [];
      if (detUnits.length < 1) {
        h += '<div class="wz-status warning">&#9888; Go back and identify pool locations first.</div>';
      } else {
        detUnits.forEach(function(u, i) {
          var isPool = u.type === 'pool';
          var col = CHU_COLOR[u.type || 'unassigned'];
          var typeLabel = u._displayLabel || (isPool ? 'Pool' : 'Riffle');
          var ac = u.areaM2 ? (u.areaM2*0.000247105).toFixed(3)+' ac' : '—';
          var ft = u.lengthM ? Math.round(u.lengthM*3.28084)+' ft' : '—';
          h += '<div style="background:#fff;border:2px solid '+col+'33;border-radius:6px;padding:10px;margin-bottom:8px">';
          h += '<div style="display:flex;align-items:center;margin-bottom:8px">';
          h += '<span style="font-size:12px;font-weight:700;color:'+col+'">'+typeLabel+'</span>';
          h += '</div>';
          if (isPool) {
            h += '<div style="display:flex;align-items:center;gap:8px;font-size:11px;color:#525252">';
            h += '<label style="flex:1">Avg depth at low flow (ft)</label>';
            h += '<input type="number" min="0" step="0.1" style="width:70px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:3px 6px;border-radius:3px;font-size:11px" ';
            h += 'value="'+(u.avgDepth||'')+'" placeholder="0.0" onchange="wizardSetCHUDepth(&apos;'+u.id+'&apos;,this.value)">';
            h += '</div>';
          } else {
            h += '<div style="display:flex;align-items:center;gap:8px;font-size:11px;color:#525252">';
            h += '<label style="flex:1">Boulder count</label>';
            h += '<input type="number" min="0" style="width:70px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:3px 6px;border-radius:3px;font-size:11px" ';
            h += 'value="'+(u.boulderCount!==undefined&&u.boulderCount!==null?u.boulderCount:'')+'" placeholder="0" onchange="wizardSetCHUBoulders(&apos;'+u.id+'&apos;,this.value)">';
            h += '</div>';
          }
          h += '<div style="display:flex;gap:8px;margin-top:6px;font-size:10px;color:#7c7c7c">';
          h += '<span>'+ac+'</span><span>'+ft+'</span>';
          h += '</div></div>';
        });
      }
      break;
    }

    case 'structures': {
      h += '<div class="wz-step-desc">Set up each wood structure design in your plan, then place it on the map wherever it goes, on any reach. Each structure goes on the reach nearest where you click. Changing a design updates every structure placed from it.</div>';
      h += wzStructDesignsHtml(we, 'channel', null);

      var reachList = drawnReaches(we), allStructs = [];
      h += '<div class="wz-struct-section">';
      h += '<div class="wz-struct-section-title">Placed structures</div>';
      h += '<div class="wz-struct-actions">';
      h += '<button class="pm-draw-btn secondary' + (structStamp && !structStamp.designId ? ' active' : '') + '" onclick="startStructStamp(null)">&#43; One-off structure</button>';
      h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('structures','add'):'');
      h += '</div>';
      reachList.forEach(function(pcS){
        var list = pcS.structs || [];
        allStructs = allStructs.concat(list);
        var tl = 0, ts = 0; list.forEach(function(x){ tl += (+x.large || 0); ts += (+x.small || 0); });
        h += '<div class="wz-struct-reach-head"><span class="wz-struct-reach-swatch" style="background:' + pcChannelColor(we, pcS.id) + '"></span>'
           + '<span class="wz-struct-reach-name">' + gisEscSafe(pcS.name) + '</span>'
           + '<span class="wz-struct-count">' + (list.length ? list.length + (list.length === 1 ? ' structure' : ' structures') + ' · ' + tl + ' large, ' + ts + ' small' : 'None yet') + '</span></div>';
        list.forEach(function(st){ h += wzPlacedStructHtml(we, 'channel', st, channelStructList(we).indexOf(st) + 1); });
      });
      if (allStructs.length) {
        h += '<div class="wz-struct-section-title">Project totals</div>';
        h += wzStructTotalsHtml(we, allStructs);
      }
      h += '</div>';
      break;
    }

    case 'pc_channel_done': {
      var doneList = drawnReaches(we);
      h += '<div class="wz-step-desc">That\'s everything for the reaches. Here\'s a summary of each one.</div>';
      if (wizardStepStatus(we, 'pc_channel_done') === 'done') {
        h += '<div class="wz-status done" style="font-size:13px;padding:14px">&#10003; <b>All ' + (doneList.length === 1 ? 'reach' : doneList.length + ' reaches') + ' complete!</b></div>';
      } else {
        h += '<div class="wz-status warning" style="font-size:13px;padding:14px">&#9888; Some reaches are missing a width, metrics or a designed floodplain. They\'re marked "not entered" below.</div>';
      }
      doneList.forEach(function(pcDone) {
        h += '<div class="wz-group-head divided" style="display:flex;align-items:center;gap:8px"><span style="width:14px;height:3px;border-radius:2px;background:' + pcChannelColor(we, pcDone.id) + '"></span>' + pcDone.name + '</div>';
        var savedDone = we.activePCId; we.activePCId = pcDone.id;
        var fpDone = wizardStepStatus(we, 'pc_fp', true) === 'done';
        we.activePCId = savedDone;
        var pcDoneMetrics = [
          ['Flow type', channelKind(pcDone) === 'secondary' ? (pcDone.flowType || null) : 'n/a'],
          ['Substrate', pcDone.substrate || null],
          ['Reach length', (pcDone.sowLayers['pc-reach']&&pcDone.sowLayers['pc-reach'].valueM) ? Math.round(pcDone.sowLayers['pc-reach'].valueM*3.28084).toLocaleString()+' ft' : null],
          ['Channel width', pcDone.inputVals['pc-width'] ? Math.round(pcDone.inputVals['pc-width'])+' ft' : null],
          ['Habitat units', pcDone.chuUnits && pcDone.chuUnits.length > 0 ? pcDone.chuUnits.length+' units' : null],
          ['Designed floodplain', fpDone ? 'Drawn' : null],
          ['Gravel placements', pcDone.gravelPlacements && pcDone.gravelPlacements.length > 0 ? pcDone.gravelPlacements.length : null]
        ];
        pcDoneMetrics.forEach(function(m) {
          h += '<div class="wz-metric-row"><span class="wz-metric-label">'+m[0]+'</span>';
          h += '<span class="wz-metric-val '+(m[1]?'':'missing')+'">'+( m[1] || 'not entered')+'</span></div>';
        });
      });
      break;
    }

    case 'fp_structures': {
      h += '<div class="wz-step-desc">Record floodplain wood in two ways: areas where loose wood is spread, and engineered structures at a point. Use either or both, and count each piece in only one. Wood in secondary channels is counted in the wood structures step.</div>';
      h += '<div class="wz-struct-section">';
      h += '<div class="wz-struct-section-title">Floodplain wood placement areas</div>';
      h += '<div class="wz-struct-hint">Draw a polygon around each area where wood is spread, then enter its large and small pieces. Add as many areas as you need.</div>';
      h += wzFPMultiSection(we, 'wood', 'polygon', 'Wood placement area', false);
      var woodT = woodAreaTotals(we);
      if (woodT.count) {
        h += '<div class="wz-struct-totals">';
        [['Total area', woodT.acres.toFixed(2) + ' ac'], ['Total large pieces (&gt;12&quot;)', woodT.large], ['Total small pieces (&lt;12&quot;)', woodT.small],
         ['Wood pieces per acre', woodPerAcre(woodT.large + woodT.small, woodT.acres)]].forEach(function(r){
          h += '<div class="wz-metric-row"><span class="wz-metric-label">' + r[0] + '</span><span class="wz-metric-val">' + r[1] + '</span></div>';
        });
        h += '</div>';
      }
      h += '</div>';

      h += '<div class="wz-struct-section">';
      h += '<div class="wz-struct-section-title">Floodplain wood structure placement</div>';
      h += '<div class="wz-struct-hint">For built structures such as log jams. Each one is a point on the map with its own piece counts.</div>';
      h += '</div>';
      h += wzStructDesignsHtml(we, 'fp', null);
      var fpStructs = (we && we.fpStructs) || [];
      h += '<div class="wz-struct-section">';
      h += '<div class="wz-struct-section-title">Placed floodplain structures</div>';
      h += '<div class="wz-struct-actions">';
      h += '<button class="pm-draw-btn secondary" onclick="wizardAddFPStructure()">&#43; One-off structure</button>';
      h += (typeof gisImportButtonHtml==='function'?gisImportButtonHtml('fp_structs','add'):'');
      h += '</div>';
      if (!fpStructs.length) h += '<div class="wz-status pending">&#9654; No floodplain structures placed yet.</div>';
      fpStructs.forEach(function(st, i){ h += wzPlacedStructHtml(we, 'fp', st, i + 1); });
      h += wzStructTotalsHtml(we, fpStructs);
      h += '</div>';
      break;
    }

    case 'fp_reach_width': {
      var scAvgW = scAvgWidthFt(we);
      h += '<div class="wz-step-desc">Floodplain width is measured across the pre-project floodplain boundary at each secondary channel — no separate drawing needed here.</div>';
      if (scAvgW === null) {
        // Name what's actually missing rather than listing every possible reason.
        var scFp = we && we.ppData['fp_poly'], scNeeds = [];
        if (!scFp || !scFp.layer) scNeeds.push('Draw the existing floodplain in the pre-project Existing floodplain step.');
        if (!drawnSecondaries(we).length) scNeeds.push('Draw at least one secondary channel in the Draw reaches step.');
        if (!scNeeds.length) scNeeds.push('Width is measured at each secondary channel\'s midpoint, and none of those midpoints are inside the existing floodplain. Check both on the map.');
        h += '<div class="wz-status warning">&#9888; Floodplain width can\'t be calculated yet. ' + scNeeds.join(' ') + '</div>';
      } else {
        h += '<div class="wz-metric-row"><span class="wz-metric-label">Floodplain width at secondary channels (avg)</span><span class="wz-metric-val">'+Math.round(scAvgW)+' ft</span></div>';
        h += '<div class="wz-status done">&#10003; Calculated from secondary channel data.</div>';
      }
      break;
    }

    case 'fp_grading':
      h += '<div class="wz-step-desc">Draw each area of floodplain grading (cut). Add as many as needed.</div>';
      h += wzFPMultiSection(we, 'grade', 'polygon', 'Grading area', false);
      break;

    case 'fp_road':
      h += '<div class="wz-step-desc">Draw each road segment removed or set back within the floodplain. Add as many as needed.</div>';
      h += wzFPMultiSection(we, 'road', 'line', 'Road removal', true);
      break;

    case 'fp_berm':
      h += '<div class="wz-step-desc">Draw each berm or levee segment removed. Add as many as needed.</div>';
      h += wzFPMultiSection(we, 'berm', 'line', 'Berm/levee removal', true);
      break;

    case 'fp_revetment':
      h += '<div class="wz-step-desc">Draw each revetment segment removed. Add as many as needed.</div>';
      h += wzFPMultiSection(we, 'revet', 'line', 'Revetment removal', true);
      break;

    case 'fp_tailings':
      h += '<div class="wz-step-desc">Draw each area of mine tailings removed. Add as many as needed.</div>';
      h += wzFPMultiSection(we, 'tailings', 'polygon', 'Tailings removal area', true);
      break;

    case 'fp_wetland_enhance': {
      h += '<div class="wz-step-desc">Draw the full extent of each area of wetland habitat constructed, restored, or enhanced. The part inside your existing wetlands counts as enhancement, and the rest counts as addition.</div>';
      if (!existingWetlandShapes(we).some(function(s){ return s.length; })) {
        h += '<div class="wz-status warning">&#9888; No existing wetlands are recorded, so everything drawn here counts as addition. If there are some, add them in the pre-project wetlands step.</div>';
      }
      h += wzFPMultiSection(we, 'fp_wetland_enhance', 'polygon', 'Wetland area', false);
      var wetT = wetlandWorkTotals(we);
      if (wetT) {
        h += '<div class="wz-struct-totals">';
        [['Total enhancement', wetT.enhance], ['Total addition', wetT.add], ['Total wetland area', wetT.enhance + wetT.add]].forEach(function(r){
          h += '<div class="wz-metric-row"><span class="wz-metric-label">' + r[0] + '</span><span class="wz-metric-val">' + r[1].toFixed(2) + ' ac</span></div>';
        });
        h += '</div>';
      }
      break;
    }

    case 'rr_fencing':
      h += '<div class="wz-step-desc">Draw fencing installed for riparian protection and the floodplain area it protects.</div>';
      h += wzFPDrawRow(we, 'rr-fence', 'line', 'Miles of fence installed');
      h += wzFPDrawRow(we, 'rr-fence-area', 'polygon', 'Floodplain area protected by fence');
      break;

    case 'rr_planting':
      h += '<div class="wz-step-desc">Enter plants installed and draw planting and invasive-species-removal areas.</div>';
      h += wzFPInputRow(we, 'rr-plants', '# Plants installed');
      h += wzFPDrawRow(we, 'rr-plant-bf', 'polygon', 'Floodplain area planted below bankfull');
      h += wzFPDrawRow(we, 'rr-plant-abf', 'polygon', 'Floodplain area planted above bankfull');
      h += wzFPDrawRow(we, 'rr-invasive', 'polygon', 'Area invasive species removed/treated');
      break;

    case 'rr_totals':
      h += '<div class="wz-step-desc">Draw the total bank length and area of riparian improvement for this work element.</div>';
      h += wzFPDrawRow(we, 'rr-bank', 'line', 'Bank length with riparian improvement');
      h += wzFPDrawRow(we, 'rr-total', 'polygon', 'Total area of riparian improvement');
      break;

    case 'done':
      h += '<div class="wz-step-desc">Your design is complete. Export your metrics, then return to the work element to continue tracking it through milestones and metrics.</div>';
      h += '<div class="wz-status done" style="font-size:13px;padding:14px">&#10003; <b>Design complete!</b></div>';
      h += '<button class="wz-action-btn" style="margin-top:16px" onclick="openSOW()">&#128196; Export metrics</button>';
      h += '<a class="wz-action-btn secondary" style="text-decoration:none" href="'+(window.MSOW_WORK_ELEMENTS_HREF||'/legacy/we')+'">&larr; Back to work element</a>';
      // "Add Another Work Element" hidden for now — kept for easy restore.
      // h += '<button class="wz-action-btn secondary" onclick="openWEModal(null)">&#43; Add Another Work Element</button>';
      break;
  }
  // Early no-fish warning once the boundary or reach is drawn, so it shows before the
  // rest of pre-project is entered (pp_done and the export show the full species list).
  if ((step.id === 'perimeter' || step.id === 'reach') && wizardStepStatus(we, step.id) === 'done') h += fishPresencePlaceholder(we, 'warn');
  return h;
}

// Steps that must be completed before advancing.
var WZ_REQUIRED_STEPS = ['perimeter', 'reach', 'ch_width', 'fp_left', 'fp_right', 'reaches', 'pc_width'];

// What a required step still needs, as [{sel, message}]: sel finds the field or
// button in the rendered step body. For a step that covers every reach, only the
// reach being shown (Next then walks to any other incomplete reach).
function wizardMissingItems(we, step) {
  if (!we || !step) return [];
  var out = [];
  function drawBtn(onclick, msg) { out.push({sel: 'button[onclick^="' + onclick + '"]', message: msg}); }
  switch (step.id) {
    case 'perimeter':
      if (wizardStepStatus(we, 'perimeter') !== 'done') drawBtn("wizardDraw('perimeter')", 'Draw the project boundary');
      break;
    case 'reach':
      if (wizardStepStatus(we, 'reach') !== 'done') drawBtn('startReachAutoDetect()', 'Draw or auto-detect the stream reach');
      break;
    case 'ch_width': {
      var lines = (we.ppData['ch_width'] && we.ppData['ch_width'].lines) || [];
      for (var i = 0; i < 3; i++) if (!(lines[i] && lines[i].lengthM)) drawBtn("wizardDrawLine('ch_width'," + i + ")", 'Draw width measurement ' + (i + 1));
      break;
    }
    case 'fp_left': case 'fp_right':
      if (wizardStepStatus(we, step.id) !== 'done') drawBtn("startPPDraw('" + step.id + "'", 'Draw the ' + (step.id === 'fp_left' ? 'left' : 'right') + ' floodplain edge');
      break;
    case 'reaches':
      (we.primaryChannels || []).forEach(function(pc){
        if (!channelDrawn(pc)) drawBtn("startReachDraw('" + pc.id + "')", 'Draw ' + gisLcFirstSafe(pc.name) + ', or remove it');
        else if (channelKind(pc) === 'secondary' && !pc.flowType) out.push({sel: 'esa-select.wz-sc-flow-sel[data-pc-id="' + pc.id + '"]', message: 'Choose a flow type for ' + gisLcFirstSafe(pc.name), select: true});
      });
      break;
    case 'pc_width': {
      var pc = getActivePC(we); if (!pc) break;
      var wl = ((pc.ppData['pc_ch_width'] && pc.ppData['pc_ch_width'].lines) || []);
      for (var j = 0; j < 3; j++) if (!(wl[j] && wl[j].lengthM)) drawBtn("wizardDrawLine('pc_ch_width'," + j + ")", 'Draw width measurement ' + (j + 1) + ' for ' + gisLcFirstSafe(pc.name));
      break;
    }
  }
  return out;
}
function gisLcFirstSafe(s) { return /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }

// Set by a Next click that a missing field blocked: the step (and reach) whose
// missing fields are shown, until you move to another step or reach.
var wzMissingFor = null;
function wizardShowMissing() {
  var we = getActiveWE(), step = currentWizardStep(); if (!we || !step) return;
  wzMissingFor = step.id + '|' + (step.perReach ? we.activePCId : '');
  renderWizardStep();
  var sum = document.getElementById('wz-error-summary');
  if (sum) { sum.scrollIntoView({block: 'start'}); sum.focus(); }
}
// After the step body renders: the summary at the top, and each missing field
// marked (select error state; draw buttons outlined), with an id for its link.
function applyMissingHighlights(we, step, bodyEl) {
  var key = step.id + '|' + (step.perReach && we ? we.activePCId : '');
  if (wzMissingFor !== key) return;
  var items = wizardMissingItems(we, step);
  if (!items.length) { wzMissingFor = null; return; }
  var errors = [];
  items.forEach(function(it, n){
    var el = bodyEl.querySelector(it.sel);
    if (!el) { errors.push({message: it.message}); return; }
    if (!el.id) el.id = 'wz-missing-' + n;
    if (it.select) el.errorText = 'Required'; else el.classList.add('wz-missing');
    errors.push({field: el.id, message: it.message});
  });
  var sum = document.createElement('esa-error-summary');
  sum.id = 'wz-error-summary';
  sum.setAttribute('heading', 'Before you continue');
  sum.style.display = 'block';
  sum.style.marginBottom = '12px';
  sum.errors = errors;
  var title = bodyEl.querySelector('.wz-step-title');
  var anchor = bodyEl.querySelector('.wz-reach-progress') || title;
  if (anchor && anchor.nextSibling) anchor.parentNode.insertBefore(sum, anchor.nextSibling); else bodyEl.prepend(sum);
}

// After an edit that doesn't re-render the step (a dropdown change keeps focus
// and scroll), drop the marks and summary entries for what's now filled in.
function refreshMissingInPlace() {
  if (!wzMissingFor) return;
  var we = getActiveWE(), step = currentWizardStep();
  var body = document.querySelector('#wizard-body-panel .wz-body');
  var sum = document.getElementById('wz-error-summary');
  if (!we || !step || !body || !sum) return;
  var still = wizardMissingItems(we, step).map(function(it){ return it.message; });
  sum.errors = (sum.errors || []).filter(function(e){
    if (still.indexOf(e.message) >= 0) return true;
    var el = e.field && document.getElementById(e.field);
    if (el) { el.classList.remove('wz-missing'); if ('errorText' in el) el.errorText = ''; }
    return false;
  });
  if (!sum.errors.length) { sum.remove(); wzMissingFor = null; }
}

function wizardStepFooter(we, step, idx) {
  var vis = getVisibleSteps();
  var backDisabled = idx === 0 ? 'disabled' : '';
  // On a step that covers every reach, Next first walks through the reaches, so
  // the button reflects the reach you're on until the last one.
  var nextReach = step.perReach ? reachAfter(we, 1) : null;
  var status = wizardStepStatus(we, step.id, !!nextReach);
  var isLast = idx === vis.length - 1;
  var required  = WZ_REQUIRED_STEPS;
  // Steps where "Skip ›" shows when empty, "Next ›" when something is entered
  var skippable = ['bank_ht', 'substrate', 'pp_wetland', 'pp_pools', 'chu_split', 'structures', 'pc_gravel',
    'fp_structures', 'fp_reach_width', 'fp_grading', 'fp_road', 'fp_berm', 'fp_revetment', 'fp_tailings', 'fp_wetland_enhance',
    'rr_fencing', 'rr_planting', 'rr_totals'];

  var nextLabel, nextCls, nextDisabled;
  if (isLast) {
    nextLabel = '&#10003; Finish'; nextCls = 'success'; nextDisabled = '';
  } else if (required.indexOf(step.id) >= 0) {
    // Never disabled: on a step with something missing, Next lists and highlights
    // it instead (wizardShowMissing) — a dead button gave no clue what was needed.
    nextLabel = 'Next ›';
    nextCls = status === 'done' ? 'success' : '';
    nextDisabled = '';
  } else if (skippable.indexOf(step.id) >= 0 && status !== 'done') {
    // Nothing entered yet — show Skip in the same position
    nextLabel = 'Skip ›'; nextCls = 'skip'; nextDisabled = '';
  } else {
    nextLabel = 'Next ›';
    nextCls = status === 'done' ? 'success' : '';
    nextDisabled = '';
  }
  if (nextReach && !nextDisabled) nextLabel = (nextLabel.indexOf('Skip') === 0 ? 'Skip' : 'Next') + ' reach ›';
  if (step.perReach && !nextReach && required.indexOf(step.id) >= 0 && status !== 'done' && firstIncompleteReach(we, step.id)) {
    // Last reach is done but an earlier one isn't: Next takes you back to it.
    if (wizardStepStatus(we, step.id, true) === 'done') { nextLabel = 'Next reach ›'; nextDisabled = ''; nextCls = ''; }
  }
  return '<button class="wz-btn-back" '+backDisabled+' onclick="wizardBack()">‹ Back</button>' +
         '<button class="wz-btn-next '+nextCls+'" '+nextDisabled+' onclick="wizardNext()">'+nextLabel+'</button>';
}

// ── Reach picker for steps that cover every reach ──
// The reach before (dir -1) or after (dir 1) the active one, among drawn reaches.
function reachAfter(we, dir) {
  var rs = drawnReaches(we); if (!rs.length) return null;
  var at = rs.map(function(c){ return c.id; }).indexOf(we.activePCId);
  if (at < 0) return null;
  return rs[at + dir] || null;
}
function firstIncompleteReach(we, stepId) {
  var saved = we.activePCId, found = null;
  drawnReaches(we).some(function(pc){ we.activePCId = pc.id; if (wizardStepStatus(we, stepId, true) !== 'done') { found = pc; return true; } return false; });
  we.activePCId = saved;
  return found;
}
function wzReachPickerHtml(we, step) {
  var rs = drawnReaches(we);
  if (!rs.length) return '<div class="wz-status warning">&#9888; No reaches drawn yet. Go back to Draw reaches first.</div>';
  var saved = we.activePCId, nDone = 0;
  rs.forEach(function(pc){ we.activePCId = pc.id; if (wizardStepStatus(we, step.id, true) === 'done') nDone++; });
  we.activePCId = saved;
  var cur = getActivePC(we);
  var h = '<div class="wz-reach-picker">';
  h += '<esa-select class="wz-reach-pick-sel" size="sm" label="Reach" data-step-id="' + step.id + '" onchange="wizardSwitchReach(this.value)"></esa-select>';
  h += '</div>';
  h += '<div class="wz-reach-progress"><span class="wz-reach-swatch" style="background:' + pcChannelColor(we, cur.id) + '" title="Map color of ' + cur.name + '"></span>';
  h += nDone + ' of ' + rs.length + ' reach' + (rs.length === 1 ? '' : 'es') + ' done</div>';
  return h;
}
function wireReachPicker(we) {
  var sel = document.querySelector('esa-select.wz-reach-pick-sel'); if (!sel) return;
  var stepId = sel.dataset.stepId, saved = we.activePCId;
  sel.options = drawnReaches(we).map(function(pc){
    we.activePCId = pc.id;
    var ok = wizardStepStatus(we, stepId, true) === 'done';
    return { label: pc.name + (ok ? ' \u2713' : ''), value: pc.id };
  });
  we.activePCId = saved;
  sel.value = saved;
}
// Show another reach on the current step (re-runs the step's map setup, e.g. zoom).
function wizardSwitchReach(pcId) {
  var we = getActiveWE(); if (!we || !pcId || we.activePCId === pcId) return;
  if (!confirmLeaveDrawInProgress()) { renderWizardStep(); return; }
  we.activePCId = pcId;
  renderWizardStep();
  wizardAutoActivate();
}

// Steps repeated per primary channel carry a pcId — landing on one makes that
// channel the active one so status/body/draw functions resolve it via getActivePC().
function syncActivePCForStep(idx, dir) {
  var we = getActiveWE(); if (!we) return;
  var step = getVisibleSteps()[idx];
  if (!step || !step.perReach) return;
  var rs = drawnReaches(we); if (!rs.length) return;
  // Moving forward starts at the first reach, back lands on the last; a jump from
  // the stepper keeps the reach you were on.
  if (dir === 1) we.activePCId = rs[0].id;
  else if (dir === -1) we.activePCId = rs[rs.length - 1].id;
  else if (!rs.some(function(c){ return c.id === we.activePCId; })) we.activePCId = rs[0].id;
}

// Any real navigation snaps the stepper accordion back to auto-following wherever
// the wizard actually is now, discarding any section the user had manually peeked at.
function toggleWzSection(key) {
  wzOpenSection = (wzLastEffectiveSection === key) ? '__none__' : key;
  renderWizardStep();
}

// Whether the user has a drawing/edit in progress that wizardAutoActivate()'s
// cancelAllDrawModes() would silently throw away on a step change: an active
// manual polygon/line/cross-section/CHU-split draw mode, a CHU pool-split
// flow, vertex-editing on an existing shape, an in-flight reach auto-detect/
// extend/trim/pre-trim-extend, or actively repositioning the reference image.
//
// This checks the mode flags directly (ppDrawing/sowDrawing/crDrawing/
// chuDrawing) rather than "has a vertex actually been placed yet"
// (drawPts.length > 0) — the same moment these flags go true is the moment
// #mapwrap gets .drawing and the screen dims, so the guard needs to cover
// that instant too, not just once a click has landed on the map. This also
// matters because wizardRedraw() calls clearPPGeom() — which deletes the
// existing shape immediately — before arming a fresh draw with zero points
// placed; leaving in that exact window used to lose the old shape with no
// warning at all, dimmed screen notwithstanding.
function hasInProgressDraw() {
  return !!ppDrawing || !!sowDrawing || !!crDrawing ||
         !!chuDrawing || !!chuPoolMode ||
         !!lineEditing ||
         !!reachAutoDetecting || !!reachExtending || !!reachTrimming || !!preReachExtend ||
         !!refImagePositioning;
}

// Users reported getting "stuck" while drawing — root cause traced to leaving
// a step mid-draw (clicking Back/Next/a stepper item) with no warning that the
// in-progress shape was about to vanish (cancelAllDrawModes() discards it
// silently). Gate the four navigation entry points so leaving with real
// progress on the map — including an in-progress reference-image reposition —
// requires confirming instead of losing work by surprise.
//
// lineEditing and refImagePositioning are a different case from the rest: both
// live-mutate the actual geometry/bounds as you drag, so there's nothing left
// for leaving to "discard" — it just locks in whatever is currently shown
// (cancelLineEdit() / finishRefImagePositioning() above). Every other state
// here (a fresh manual draw, an unconfirmed auto-detect/extend/trim step, a
// staged-but-unconfirmed reach append) really does lose real work on leaving,
// since cancelAllDrawModes() removes the preview/candidate rather than saving
// it. Word the prompt to match which one is actually true.
function confirmLeaveDrawInProgress() {
  if (!hasInProgressDraw()) return true;
  if (lineEditing || refImagePositioning) {
    return confirm('Your edit on this step is still in progress. Leaving now will save it as currently shown — continue?');
  }
  return confirm('You have an unfinished drawing on this step. Leaving now will discard it — continue?');
}

// On a step that covers every reach, move to the next/previous reach if there is one.
// Returns true when it did (so the caller stays on this step).
function wizardStepReach(dir) {
  var we = getActiveWE(), step = getVisibleSteps()[wizardStep];
  if (!we || !step || !step.perReach) return false;
  var r = reachAfter(we, dir);
  if (!r && dir === 1) {
    // Last reach: if a required step is still incomplete on an earlier reach, go there.
    var REQ = {pc_width:1};
    if (REQ[step.id] && wizardStepStatus(we, step.id, true) === 'done') r = firstIncompleteReach(we, step.id);
  }
  if (!r) return false;
  we.activePCId = r.id;
  renderWizardStep();
  wizardAutoActivate();
  return true;
}

function wizardNext() {
  if (!confirmLeaveDrawInProgress()) return;
  wzOpenSection = null;
  var curStep = currentWizardStep(), curWE = getActiveWE();
  if (curStep && curWE && WZ_REQUIRED_STEPS.indexOf(curStep.id) >= 0 &&
      wizardStepStatus(curWE, curStep.id, !!curStep.perReach) !== 'done') { wizardShowMissing(); return; }
  if (wizardStepReach(1)) return;
  var vis = getVisibleSteps();
  if (wizardStep < vis.length - 1) {
    wizardStep++;
    syncActivePCForStep(wizardStep, 1);
    renderWizardStep();
    wizardAutoActivate();
  }
}

function wizardBack() {
  if (!confirmLeaveDrawInProgress()) return;
  wzOpenSection = null;
  if (wizardStepReach(-1)) return;
  if (wizardStep > 0) { wizardStep--; syncActivePCForStep(wizardStep, -1); renderWizardStep(); wizardAutoActivate(); }
}

function wizardGoToStep(idx) {
  if (!confirmLeaveDrawInProgress()) return;
  wzOpenSection = null;
  var vis = getVisibleSteps();
  if (idx < 0 || idx >= vis.length) return;
  // Between two reach steps, keep the reach you're on; arriving from elsewhere, start at the first.
  var fromReachStep = !!(vis[wizardStep] && vis[wizardStep].perReach);
  wizardStep = idx;
  syncActivePCForStep(wizardStep, fromReachStep ? 0 : 1);
  renderWizardStep();
  wizardAutoActivate();
}

function wizardSkip() {
  if (!confirmLeaveDrawInProgress()) return;
  wzOpenSection = null;
  var vis = getVisibleSteps();
  if (wizardStepReach(1)) return;
  if (wizardStep < vis.length - 1) { wizardStep++; syncActivePCForStep(wizardStep, 1); renderWizardStep(); wizardAutoActivate(); }
}

// Cancels every interactive map mode (manual draws, auto-detects, vertex editing) at
// once. Called whenever the wizard switches steps — previously only ppDrawing and
// wetlandAutoDetecting were reset here, so a draw/detect left in progress on the old
// step (e.g. mid manual-line-draw, mid CHU pool split, mid reach auto-detect) survived
// the step change and silently fed the next map click into the wrong handler.
// exceptStepId lets a mode survive if the wizard is (re-)landing on the very step that
// mode belongs to, matching the wetland behavior this replaces.
function cancelAllDrawModes(exceptStepId) {
  if (ppDrawing) { ppDrawing = null; drawPts = []; clearPreview(); }
  if (sowDrawing) cancelSOWDraw(); // restores the shape a Redraw took off the map
  if (crDrawing) { crDrawing = null; drawPts = []; clearPreview(); }
  pendingStructPoint = null;
  pendingGravelPoint = null;
  if (structStamp) { structStamp = null; document.getElementById('mapwrap').classList.remove('drawing'); setMapHint(''); }
  if (chuDrawing) cancelCHUSplit();
  if (chuPoolMode) { chuPoolMode = false; chuPoolPhase = 0; chuPendingPoolUpId = null; chuPendingPoolDownId = null; }
  // cancelLineEdit() now delegates to commitLineEdit(true) itself, so this keeps the
  // displayed/exported value in sync with the shape's actual dragged geometry (see
  // commit 8e7e49f) without the risk of a second confirm-and-possibly-reenter-edit-mode
  // detour for reach_len — this is a step change the user already agreed to leave.
  if (lineEditing) cancelLineEdit();
  if (refImagePositioning) finishRefImagePositioning();
  if (exceptStepId !== 'reach') {
    if (reachAutoDetecting) cancelReachAutoDetect();
    if (reachExtending) cancelReachExtend();
    if (reachTrimming) cancelReachTrimMode();
    var we = getActiveWE();
    if (we && we.ppData['reach_len'] && we.ppData['reach_len']._preTrim) cancelPreTrimStep();
  }
  if (exceptStepId !== 'pp_wetland' && wetlandAutoDetecting) cancelWetlandAutoDetect();
  document.getElementById('mapwrap').classList.remove('drawing');
  document.querySelectorAll('.draw-btn').forEach(function(b){ b.classList.remove('active'); });
}

function wizardAutoActivate() {
  var vis = getVisibleSteps();
  var step = vis[wizardStep];
  if (!step) return;
  var we = getActiveWE();
  cancelAllDrawModes(step.id);
  // Clear any hint left over from whichever step we were just on — only a couple of
  // step cases below set their own hint, so without this it stays stuck on screen
  // (e.g. leaving Stream Reach for another step used to leave its hint banner up).
  setMapHint('');
  // Auto-manage pre-project layer visibility based on phase
  applyStepDefaultVisibility(we, step);
  wizardAutoActivateStep(step, we);
  applyShapeVisibility(); // the user's legend choices win over the step's guesses
}

// Fit the map to the active reach: its channel area when it has one (so the
// pools/riffles drawn on it are framed), else the reach line itself.
function fitAllReaches(we, pad) {
  var b = null;
  drawnReaches(we).forEach(function(pc){
    var l = (pc.sowLayers['pc-area'] && pc.sowLayers['pc-area'].layer) || (pc.sowLayers['pc-reach'] && pc.sowLayers['pc-reach'].layer);
    if (l) { b = b ? b.extend(l.getBounds()) : L.latLngBounds(l.getBounds().getSouthWest(), l.getBounds().getNorthEast()); }
  });
  if (!b) return false;
  try { map.fitBounds(b, {padding:[pad || 40, pad || 40]}); return true; } catch (e) { return false; }
}
function fitActiveReach(we, pad) {
  var pc = we && getActivePC(we); if (!pc) return false;
  var l = (pc.sowLayers['pc-area'] && pc.sowLayers['pc-area'].layer) || (pc.sowLayers['pc-reach'] && pc.sowLayers['pc-reach'].layer);
  if (!l) return false;
  try { map.fitBounds(l.getBounds(), {padding:[pad || 40, pad || 40]}); return true; } catch (e) { return false; }
}

// Same for the pre-project reach: its channel area, else the reach line.
function fitPPReach(we, pad) {
  if (!we) return false;
  var chPts = getPPChannelPts(we), reachL = we.ppData['reach_len'] && we.ppData['reach_len'].layer;
  var b = chPts && chPts.length ? L.latLngBounds(chPts) : (reachL ? reachL.getBounds() : null);
  if (!b || !b.isValid()) return false;
  map.fitBounds(b, {padding:[pad || 40, pad || 40]});
  return true;
}

function wizardAutoActivateStep(step, we) {
  switch(step.id) {
    case 'perimeter':
      setMapHint('Draw your project boundary polygon on the map');
      break;
    case 'reach':
      setMapHint('Click Auto-detect or Draw manually to add your reach line');
      break;
    case 'ch_width':
      fitPPReach(we, 20);
      break;
    case 'fp_left': case 'fp_right': case 'fp_poly':
      if (we && we.ppData['reach_len'] && we.ppData['reach_len'].layer) map.fitBounds(we.ppData['reach_len'].layer.getBounds(), {padding:[60,60]});
      break;
    case 'chu_details':
      // Re-render units so riffle labels appear (they're suppressed in chu_split step)
      if (we && getActivePC(we).chuUnits) { setLabelsVisible(true); renderCHUUnits(we); }
      fitActiveReach(we, 40);
      break;
    case 'chu_split':
      if (we) { initCHUUnits(we); }
      { var chuPerim = we && we.ppData['perimeter'] && we.ppData['perimeter'].layer;
        if (chuPerim) {
          // Perimeter must always be visible in this step regardless of toggle state
          if (!map.hasLayer(chuPerim)) map.addLayer(chuPerim);
          chuPerim.setStyle({opacity:1, weight:2, dashArray:'8 5', fillOpacity:0});
        }
        // Frame the reach whose pools are being identified, not the whole project —
        // with several reaches, the boundary view makes each one too small to click.
        if (!fitActiveReach(we, 40) && chuPerim) map.fitBounds(chuPerim.getBounds(), {padding:[30,30]});
      }
      break;
    case 'pc_metrics':
      if (we && getActivePC(we).sowLayers['pc-reach'] && getActivePC(we).sowLayers['pc-reach'].layer) map.fitBounds(getActivePC(we).sowLayers['pc-reach'].layer.getBounds(), {padding:[40,40]});
      break;
    case 'pc_gravel':
      if (we && getActivePC(we).sowLayers['pc-reach'] && getActivePC(we).sowLayers['pc-reach'].layer) map.fitBounds(getActivePC(we).sowLayers['pc-reach'].layer.getBounds(), {padding:[40,40]});
      break;
    case 'pc_fp':
      // Show the pre-project floodplain as a reference while drawing the new one —
      // setPPLayersVisible(false) above already hid it; re-add with its normal style,
      // same as the Draw reaches step re-adding the pre-project reach line.
      if (we && we.ppData['fp_poly'] && we.ppData['fp_poly'].layer) {
        var ppFpL = we.ppData['fp_poly'].layer;
        if (!map.hasLayer(ppFpL)) map.addLayer(ppFpL);
      }
      if (we && getActivePC(we).sowLayers['pc-reach'] && getActivePC(we).sowLayers['pc-reach'].layer) map.fitBounds(getActivePC(we).sowLayers['pc-reach'].layer.getBounds(), {padding:[40,40]});
      break;
    case 'pc_width': {
      showInnerTab('work');
      fitActiveReach(we, 20);
      break;
    }
    case 'reaches':
      // Show the pre-project reach as a reference while drawing the designed reaches —
      // setPPLayersVisible(false) above already hid it (not in ALWAYS_VISIBLE_PP), so
      // re-add it here. Fit to the whole project boundary when there is one, since
      // secondary channels can sit well off the pre-project reach.
      { var rPerim = we && we.ppData['perimeter'] && we.ppData['perimeter'].layer;
        if (rPerim) map.fitBounds(rPerim.getBounds(), {padding:[30,30]}); }
      if (we && we.ppData['reach_len'] && we.ppData['reach_len'].layer) {
        var ppReachL = we.ppData['reach_len'].layer;
        // fitBounds FIRST: confirmed via stack trace that it can trigger Leaflet's
        // moveend -> refreshAllFlowArrows(), which rebuilds this reach's arrows and
        // (ppLayersVisible is still false here) immediately hides the rebuilt ones —
        // silently undoing a re-add done before fitBounds. Doing the re-adds after
        // fitBounds instead means they're the last word regardless of whether that
        // side effect fires (only reproduced going straight to this step, e.g. via
        // the sidebar's step-jump — stepping through via Next never triggered it,
        // since fitBounds was usually already a no-op by then).
        if (!(we.ppData['perimeter'] && we.ppData['perimeter'].layer)) map.fitBounds(ppReachL.getBounds(), {padding:[40,40]});
        if (!map.hasLayer(ppReachL)) map.addLayer(ppReachL);
        // setPPLayersVisible(false) also hard-removed the reach's flow-direction arrow
        // markers (its d._arrowMarkers), same as the line — re-add those too, or the
        // reference reach shows with no direction indicator even though the markers
        // already exist, just not on the map.
        var ppReachArrows = we.ppData['reach_len']._arrowMarkers;
        if (ppReachArrows) ppReachArrows.forEach(function(mk){ if (mk && !map.hasLayer(mk)) map.addLayer(mk); });
      }
      break;
    case 'buffers':
      if (we) { updateAreaChBuffer(we); updateAreaFpBuffer(we); setTimeout(function(){ renderWizardStep(); }, 150); }
      break;
    case 'fp_split':
      if (we) {
        // Ensure buffers are fresh then auto-split
        updateAreaChBuffer(we);
        updateAreaFpBuffer(we);
        setTimeout(function() {
          var fpD = we.ppData['area_fp'];
          if (fpD && (fpD.layer || fpD.bufferLayer) && fpD.outerLeft && fpD.outerLeft.length) {
            splitFpByReach(we, fpD.fpFlipped || false);
          }
          renderWizardStep();
        }, 200);
      }
      break;
    case 'pp_pools':
      if (we) { initPPChuUnits(we); }
      { var ppChuPerim = we && we.ppData['perimeter'] && we.ppData['perimeter'].layer;
        if (ppChuPerim) {
          // Perimeter must always be visible in this step regardless of toggle state
          if (!map.hasLayer(ppChuPerim)) map.addLayer(ppChuPerim);
          ppChuPerim.setStyle({opacity:1, weight:2, dashArray:'8 5', fillOpacity:0});
        }
        // Frame the reach whose pools are being identified, not the whole project.
        if (!fitPPReach(we, 40) && ppChuPerim) map.fitBounds(ppChuPerim.getBounds(), {padding:[30,30]});
      }
      break;
    case 'pp_pool_details':
      // Re-render units so riffle labels appear (they're suppressed in pp_pools step)
      if (we && we.ppChuUnits) { setLabelsVisible(true); renderPPChuUnits(we); }
      { var ppChuPerim2 = we && we.ppData['perimeter'] && we.ppData['perimeter'].layer;
        if (!fitPPReach(we, 40) && ppChuPerim2) map.fitBounds(ppChuPerim2.getBounds(), {padding:[30,30]});
      }
      break;
    case 'pp_done':
      showInnerTab('pp');
      break;
    case 'structures':
      // The step covers every reach: frame them all.
      showInnerTab('work');
      fitAllReaches(we, 40);
      break;
    case 'chu_split':
    case 'chu_details':
    case 'pc_channel_done':
    case 'fp_structures':
    case 'fp_reach_width':
    case 'fp_grading':
    case 'fp_road':
    case 'fp_berm':
    case 'fp_revetment':
    case 'fp_tailings':
    case 'fp_wetland_enhance':
    case 'rr_fencing':
    case 'rr_planting':
    case 'rr_totals':
      showInnerTab('work');
      break;
  }
}

function wizardDraw(metricId) {
  startPPDraw(metricId, 0);
  // After draw completes, renderWizardStep is called via updatePPProgress
}

function wizardDrawLine(metricId, idx) {
  startPPDraw(metricId, idx);
}

function wizardRedraw(metricId) {
  clearPPGeom(metricId);
  startPPDraw(metricId, 0);
}

// Wizard refresh hook — called at end of updatePPProgress
function wizardSetCHUType(unitId, type) {
  var we = getActiveWE(); if (!we) return;
  var units = getActivePC(we).chuUnits;
  var idx = -1;
  units.forEach(function(u, i){ if (u.id === unitId) idx = i; });
  if (idx < 0) return;
  var cycleIdx = CHU_CYCLE.indexOf(type);
  units.forEach(function(u, i) {
    var offset = ((i - idx) % CHU_CYCLE.length + CHU_CYCLE.length) % CHU_CYCLE.length;
    u.type = CHU_CYCLE[(cycleIdx + offset) % CHU_CYCLE.length];
  });
  units.forEach(function(u) {
    if (u.layer) u.layer.setStyle({color: CHU_COLOR[u.type||'unassigned'], fillColor: CHU_COLOR[u.type||'unassigned']});
  });
  renderCHUUnits(we);
  renderWizardStep();
}

function wizardSetCHUBoulders(unitId, val) {
  var we = getActiveWE(); if (!we) return;
  var u = getActivePC(we).chuUnits && getActivePC(we).chuUnits.filter(function(u){ return u.id===unitId; })[0];
  if (u) { u.boulderCount = parseInt(val)||0; }
}

function wizardSetCHUDepth(unitId, val) {
  var we = getActiveWE(); if (!we) return;
  var u = getActivePC(we).chuUnits && getActivePC(we).chuUnits.filter(function(u){ return u.id===unitId; })[0];
  if (u) { u.avgDepth = parseFloat(val)||0; }
}

// "No pools in this reach": on to the next reach, or past the pool steps after the last.
function wizardSkipCHU() {
  wzOpenSection = null;
  if (wizardStepReach(1)) return;
  var vis = getVisibleSteps(), we = getActiveWE();
  // Every reach skipped its pools: Pool & riffle details has nothing to fill in.
  var anyPools = drawnReaches(we).some(function(pc){ return pc.chuUnits && pc.chuUnits.some(function(u){ return u.type === 'pool'; }); });
  var detailsIdx = vis.map(function(s){ return s.id; }).indexOf('chu_details');
  wizardStep = (!anyPools && detailsIdx >= 0) ? Math.min(detailsIdx + 1, vis.length - 1) : Math.min(wizardStep + 1, vis.length - 1);
  syncActivePCForStep(wizardStep, 1);
  renderWizardStep();
  wizardAutoActivate();
}

function wizardAddStructure(type, label) {
  var we = getActiveWE(); if (!we) return;
  var pc = getActivePC(we);
  var s = {id:type+'-'+Date.now(), structType:type, label:label, desc:structDefaultDesc(we, type), large:0, small:0, latlng:null, marker:null};
  // Write to both arrays so the expert panel's renderAllStructures() picks it up
  if (!pc.structs) pc.structs = [];
  pc.structs.push(s);
  pc.structures[type].push(s);
  renderWizardStep();
  startStructPoint(type, s.id);
}

function wizardDelStructure(type, id) {
  delStructure(type, id);
  renumberChannelStructs(getActiveWE());
  renderWizardStep();
}

function wizardAddFPStructure() {
  var we = getActiveWE(); if (!we) return;
  addFPStructure();
  renderWizardStep();
  var s = we.fpStructs[we.fpStructs.length - 1];
  if (s) startStructPoint(s.structType, s.id);
}

function wizardDelFPStructure(id) {
  delFPStructure(id);
  renderWizardStep();
}

// Wizard-styled draw row for a SOW metric — reads we.sowLayers[id] directly so
// status stays correct across the full-body re-renders renderWizardStep() does.
function wzFPDrawRow(we, id, geo, label) {
  var d = we && we.sowLayers[id];
  var hasVal = d && (geo === 'polygon' ? d.acres : d.valueM);
  var displayVal = null;
  if (hasVal) {
    if (geo === 'polygon') displayVal = d.acres.toFixed(2) + ' ac';
    else if (geo === 'segment') displayVal = Math.round(d.valueM * 3.28084) + ' ft';
    else displayVal = (d.valueM * 0.000621371).toFixed(3) + ' mi';
  }
  // Label and value on top; Draw/Redraw and Import from file below them, the same
  // small buttons as the reach cards and lists.
  var h = '<div class="wz-metric-row wz-draw-row">';
  h += '<span class="wz-metric-label">' + label + '</span>';
  h += '<span class="wz-metric-val' + (displayVal ? '' : ' missing') + '">' + (displayVal || 'not drawn') + '</span>';
  h += '<div class="wz-draw-row-actions">';
  h += '<button class="pm-draw-btn' + (displayVal ? ' secondary' : '') + '" ';
  h += 'onclick="startSOWDraw(&apos;' + id + '&apos;,&apos;' + geo + '&apos;,&apos;' + label + '&apos;)">&#128207; ' + (displayVal ? 'Redraw' : 'Draw') + '</button>';
  if (typeof gisRowImportHtml === 'function') h += gisRowImportHtml(id, geo, label);
  h += '</div></div>';
  return h;
}

// Wizard-styled numeric input tied to we.sowLayers[id].value (same storage onFInputChange uses).
function wzFPInputRow(we, id, label) {
  var val = (we && we.sowLayers[id] && we.sowLayers[id].value !== undefined) ? we.sowLayers[id].value : '';
  var h = '<div style="display:flex;align-items:center;gap:8px;padding:4px 0 10px 0">';
  h += '<label style="flex:1;font-size:11px;color:var(--color-text-muted)">' + label + '</label>';
  h += '<input type="number" min="0" step="1" value="' + val + '" placeholder="0" ';
  h += 'style="width:80px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:3px 6px;border-radius:3px;font-size:11px;font-family:var(--font-sans)" ';
  h += 'onchange="onFInputChange(&apos;' + id + '&apos;,this.value);if(wizardMode)wizardRefreshIfActive();">';
  h += '</div>';
  return h;
}

function wizardAddFPMultiItem(key, geo, label) {
  var we = getActiveWE(); if (!we) return;
  if (!we.fpMulti) we.fpMulti = {grade:[], road:[], berm:[], revet:[], tailings:[], wood:[], pp_wetland:[], fp_wetland_enhance:[]};
  if (!we.fpMulti[key]) we.fpMulti[key] = [];
  var n = we.fpMulti[key].length + 1;
  var id = 'fp-' + key + '-' + Date.now();
  we.fpMulti[key].push({id: id, vol: ''});
  renderWizardStep();
  startSOWDraw(id, geo, label + ' ' + n);
}

function wizardDelFPMultiItem(key, id) {
  var we = getActiveWE(); if (!we) return;
  if (!we.fpMulti || !we.fpMulti[key]) return;
  var sl = we.sowLayers[id];
  if (sl && sl.layer) map.removeLayer(sl.layer);
  if (sl && sl._labelMarker) map.removeLayer(sl._labelMarker);
  delete we.sowLayers[id];
  we.fpMulti[key] = we.fpMulti[key].filter(function(x){ return x.id !== id; });
  renumberFPMultiLabels(we, key);
  if (key === 'pp_wetland') refreshWetlandWork(we);
  renderWizardStep();
}

function wizardSetFPMultiVol(key, id, val) {
  var we = getActiveWE(); if (!we) return;
  var item = we.fpMulti && we.fpMulti[key] && we.fpMulti[key].filter(function(x){ return x.id===id; })[0];
  if (item) item.vol = val;
}

// Wizard-styled multi-entry section — draw N instances of a metric, each its own
// we.sowLayers entry keyed by a generated id and tracked in we.fpMulti[key].
function wzFPMultiSection(we, key, geo, label, hasVolume) {
  var items = (we && we.fpMulti && we.fpMulti[key]) || [];
  var h = '<div class="wz-struct-actions">';
  h += '<button class="pm-draw-btn" onclick="wizardAddFPMultiItem(\'' + key + '\',\'' + geo + '\',\'' + label + '\')">&#43; Add ' + gisLcFirst(label) + '</button>';
  if (typeof gisMultiImportHtml === 'function') h += gisMultiImportHtml(key, geo, label);
  h += '</div>';
  if (!items.length) {
    h += '<div class="wz-status pending">&#9654; None added yet.</div>';
  }
  items.forEach(function(item, i) {
    var d = we.sowLayers[item.id];
    var hasVal = d && (geo === 'polygon' ? d.acres : d.valueM);
    var displayVal = null;
    if (hasVal) {
      displayVal = geo === 'polygon' ? d.acres.toFixed(2) + ' ac' : (d.valueM * 0.000621371).toFixed(3) + ' mi';
    }
    var itemLabel = label + ' ' + (i + 1);
    var hoverAttrs = displayVal
      ? ' onmouseenter="highlightSOW(&apos;' + item.id + '&apos;)" onmouseleave="unhighlightSOW()" style="cursor:pointer"'
      : '';
    h += '<div class="wz-metric-row"' + hoverAttrs + '>';
    h += '<span class="wz-metric-label">' + itemLabel + '</span>';
    h += '<span class="wz-metric-val' + (displayVal ? '' : ' missing') + '">' + (displayVal || 'not drawn') + '</span>';
    h += '<button style="background:' + (displayVal ? '#f3f7fc' : '#1e5386') + ';color:' + (displayVal ? '#3d3d3d' : '#fff') + ';border:1px solid ' + (displayVal ? '#dcdcdc' : 'transparent') + ';padding:3px 8px;border-radius:3px;font-size:10px;cursor:pointer;margin-left:8px" ';
    h += 'onclick="event.stopPropagation();startSOWDraw(&apos;' + item.id + '&apos;,&apos;' + geo + '&apos;,&apos;' + itemLabel + '&apos;)">' + (displayVal ? 'redo' : 'draw') + '</button>';
    if (displayVal && geo === 'polygon') {
      h += '<span style="cursor:pointer;color:#1e5386;font-size:11px;margin-left:6px;text-decoration:underline" onclick="event.stopPropagation();startFPMultiPolyEdit(&apos;' + key + '&apos;,&apos;' + item.id + '&apos;)" title="Edit this shape\'s vertices">edit</span>';
    }
    if (displayVal) {
      h += '<span style="cursor:pointer;color:#1e5386;font-size:11px;margin-left:6px;text-decoration:underline" onclick="event.stopPropagation();zoomToSOW(&apos;' + item.id + '&apos;)" title="Zoom to this feature">&#128269;</span>';
    }
    h += '<span style="cursor:pointer;color:#ef4444;font-size:12px;margin-left:6px" onclick="event.stopPropagation();wizardDelFPMultiItem(\'' + key + '\',\'' + item.id + '\')">&#10005;</span>';
    h += '</div>';
    if (key === 'fp_wetland_enhance' && displayVal) {
      h += '<div class="wz-struct-hint">' + (d.enhM2 * 0.000247105).toFixed(2) + ' ac enhancement, ' + (d.addM2 * 0.000247105).toFixed(2) + ' ac addition</div>';
    }
    if (key === 'wood' && displayVal) {
      var pieces = (+item.large || 0) + (+item.small || 0);
      h += '<div class="wz-struct-nums">';
      h += wzNumField('Large pieces (&gt;12&quot;)', item.large, 'setWoodCount(\'' + item.id + '\',\'large\',this.value)');
      h += wzNumField('Small pieces (&lt;12&quot;)', item.small, 'setWoodCount(\'' + item.id + '\',\'small\',this.value)');
      h += '</div><div class="wz-struct-hint">' + (pieces ? woodPerAcre(pieces, d.acres) + ' pieces per acre' : 'Enter the pieces to get wood per acre.') + '</div>';
    }
    if (hasVolume) {
      h += '<div style="display:flex;align-items:center;gap:8px;padding:2px 0 10px 0">';
      h += '<label style="flex:1;font-size:11px;color:var(--color-text-muted)">Volume removed (CY)</label>';
      h += '<input type="number" min="0" step="1" value="' + (item.vol || '') + '" placeholder="0" ';
      h += 'style="width:80px;background:#fff;border:1px solid #dcdcdc;color:#3d3d3d;padding:3px 6px;border-radius:3px;font-size:11px;font-family:var(--font-sans)" ';
      h += 'oninput="wizardSetFPMultiVol(\'' + key + '\',\'' + item.id + '\',this.value)">';
      h += '</div>';
    }
  });
  return h;
}

var _wizardRefreshTimer = null;
function wizardRefreshIfActive() {
  if (!wizardMode) return;
  refreshMissingInPlace();
  clearTimeout(_wizardRefreshTimer);
  _wizardRefreshTimer = setTimeout(function() {
    // Skip re-render if user is actively focused on an input inside the wizard body
    var active = document.activeElement;
    var bp = document.getElementById('wizard-body-panel');
    // document.activeElement retargets to the host when focus is inside an open shadow
    // root, so a focused esa-select's internal input reports as ESA-SELECT here.
    if (active && bp && bp.contains(active) &&
        (active.tagName==='INPUT'||active.tagName==='TEXTAREA'||active.tagName==='SELECT'||active.tagName==='ESA-SELECT')) return;
    // esa-text-field reports a change on every keystroke, and a re-render would replace
    // the field mid-number. Update the figures around it; the full render waits for blur.
    if (active && bp && bp.contains(active) && active.tagName==='ESA-TEXT-FIELD') { refreshWizardFigures(bp); return; }
    renderWizardStep();
  }, 80);
}
// Calculated text in the step panel, updated without touching its fields.
function refreshWizardFigures(bp) {
  var we = getActiveWE(), step = currentWizardStep(); if (!we || !step) return;
  var sel = '.wz-metric-val, .wz-struct-hint, .wz-status', tpl = document.createElement('template');
  tpl.innerHTML = wizardStepBody(we, step, wizardStep);
  var now = bp.querySelectorAll(sel), next = tpl.content.querySelectorAll(sel);
  if (now.length !== next.length) return; // the panel's layout changed: leave it for the full render
  next.forEach(function(n, i){
    if (now[i].innerHTML !== n.innerHTML) now[i].innerHTML = n.innerHTML;
    if (now[i].className !== n.className) now[i].className = n.className;
  });
}
document.addEventListener('focusout', function(e){
  if (e.target.tagName === 'ESA-TEXT-FIELD' && e.target.closest('#wizard-body-panel')) wizardRefreshIfActive();
});

// "Clear all" = start over, as if the page had just loaded: every drawn shape off
// the map, then a fresh work element at step 1.
//
// This used to be the retired Expert mode's version, which deleted every work
// element and showed the "Add a work element" empty state. In the guided wizard
// (the only mode now) there's no way to add one, so the tool was stranded. It also
// missed layers allWELayers() doesn't list: the pre-project reach's flow arrows
// (rebuilt on every zoom from workElements, so once that list was empty nothing
// would ever remove them) and the pre-project pool/riffle units. Those are removed
// here, not added to allWELayers(), because showActiveWELayers() restyles every
// layer in that list.
//
// Kept on purpose: map view, basemap, overlays, labels and reference images. They
// aren't drawn features, and resetting them would just make the user redo them.
function clearAll() {
  if(!confirm('Clear all drawn features and start over at step 1?'))return;
  shapeVisOverride = {};
  reachHidden = {};
  // Leave any draw/edit/auto-detect mode first, while the work element it acts on
  // still exists (several of these read getActiveWE()).
  cancelAllDrawModes();
  clearEditHandles();
  clearReachAutoLayers();
  clearWetlandAutoLayers();
  function rm(l){ if(l && map.hasLayer(l)) map.removeLayer(l); }
  workElements.forEach(function(we){
    rm(we._labelMarker);
    allWELayers(we).forEach(rm);
    PP_DEFS.forEach(function(m){ clearFlowArrows(ppOwner(we,m.id).ppData[m.id]); });
    (we.primaryChannels||[]).forEach(function(pc){
      Object.keys(pc.sowLayers).forEach(function(k){ clearFlowArrows(pc.sowLayers[k]); });
    });
    (we.ppChuUnits||[]).forEach(function(u){ rm(u.layer); rm(u.labelMarker); });
  });
  // Backstop: remove anything drawn that's still on the map. The lists above only
  // reach layers a work element still references, and a shape that lost its
  // reference somewhere along the way (a redraw or rebuild that didn't remove
  // the old one) survived Clear all in testing: a reach line, its channel buffer
  // and arrows, belonging to no work element. Everything the tool keeps on the
  // map is a tile layer (basemaps, Layers-panel overlays) or a reference image,
  // so any other layer is a drawn feature.
  var keep = refImages.map(function(ri){ return ri.overlay; });
  var stray = [];
  map.eachLayer(function(l){
    if (l instanceof L.TileLayer || l instanceof L.Renderer || keep.indexOf(l) >= 0) return;
    stray.push(l);
  });
  stray.forEach(rm);
  workElements=[];activeWEId=null;drawPts=[];clearPreview();setMapHint('');
  wizardStep=0;wzOpenSection=null;
  createDefaultWE();      // renders the WE list and sets it active, as on page load
  renderWizardStep();
  wizardAutoActivate();   // step 1's map state: pre-project layers shown, hint set
  renderLegend();
}

// ── SOW export ────────────────────────────────────────────────────────────
function fmtFt(we,id){var l=we.sowLayers[id];return l?Math.round(l.valueM*3.28084).toLocaleString()+' ft':'—';}
function fmtMi(we,id){var l=we.sowLayers[id];return l?(l.valueM*0.000621371).toFixed(3)+' mi':'—';}
function fmtAc(we,id){var l=we.sowLayers[id];return l?l.acres.toFixed(2)+' acres':'—';}
function fmtIn(id){var el=document.getElementById('f-'+id);return(el&&el.value)?el.value:'—';}
function fmtCalc(id){var el=document.getElementById('calc-'+id);return el?el.textContent:'—';}

function drawCHUPie(canvasId, data, fmtFn) {
  var canvas = document.getElementById(canvasId);
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var w = canvas.width, h = canvas.height;
  var cx = w/2, cy = h/2, r = Math.min(w,h)/2 - 10;
  var total = data.reduce(function(a,d){return a+d.val;},0);
  if (!total) return;
  ctx.clearRect(0,0,w,h);
  var angle = -Math.PI/2;
  data.forEach(function(d) {
    var slice = (d.val/total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,angle,angle+slice);
    ctx.closePath();
    ctx.fillStyle = d.color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Label inside slice if big enough
    if (slice > 0.3) {
      var midA = angle + slice/2;
      var lx = cx + Math.cos(midA)*r*0.62, ly = cy + Math.sin(midA)*r*0.62;
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(Math.round(d.val/total*100)+'%', lx, ly);
    }
    angle += slice;
  });
  // Legend
  var legEl = document.getElementById(canvasId+'-leg');
  if (legEl) {
    legEl.innerHTML = data.map(function(d){
      return '<div style="display:flex;align-items:center;gap:5px;margin-bottom:3px">'
        +'<div style="width:10px;height:10px;border-radius:2px;background:'+d.color+';flex-shrink:0"></div>'
        +'<span style="color:#2c4a6a">'+d.label+': <b>'+fmtFn(d.val)+'</b></span></div>';
    }).join('');
  }
}

// ── Before/After export preview maps ────────────────────────────────────────
// Two small read-only Leaflet maps embedded in the export report, at the same
// extent/zoom so they read as a true before/after comparison. Scope is the core
// channel + floodplain silhouette (plus secondary channels in the after view) —
// wood structures/gravel/riparian detail stays in the metrics tables below,
// where it's already covered; duplicating every marker type onto a 220px
// thumbnail would add clutter, not clarity.
var sowMiniMaps = [];
function clearSOWMiniMaps() {
  sowMiniMaps.forEach(function(m) { m.remove(); });
  sowMiniMaps = [];
}

function buildSOWMiniMap(containerId, we, mode) {
  var el = document.getElementById(containerId);
  if (!el) return;
  var mm = L.map(containerId, {
    zoomControl: false, attributionControl: false, dragging: false,
    scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false
  });
  sowMiniMaps.push(mm);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19}).addTo(mm);

  var bounds = null;
  function extend(latlngs) {
    if (!latlngs || !latlngs.length) return;
    bounds = bounds ? bounds.extend(L.latLngBounds(latlngs)) : L.latLngBounds(latlngs);
  }
  function flat(ll) { return (ll && ll.length && Array.isArray(ll[0])) ? ll[0] : ll; }

  var perimD = we.ppData['perimeter'];
  if (perimD && perimD.layer) {
    var perimPts = flat(perimD.layer.getLatLngs());
    L.polygon(perimPts, {color: '#5a6b7a', weight: 1.5, dashArray: '6 4', fillOpacity: 0, interactive: false}).addTo(mm);
    extend(perimPts);
  }

  if (mode === 'before') {
    var reachD = we.ppData['reach_len'];
    if (reachD && reachD.layer) {
      var reachPts = flat(reachD.layer.getLatLngs());
      L.polyline(reachPts, {color: '#3a6ea5', weight: 2.5, interactive: false}).addTo(mm);
      extend(reachPts);
    }
    var fpD = we.ppData['fp_poly'];
    if (fpD && fpD.layer) {
      var fpPts = flat(fpD.layer.getLatLngs());
      L.polygon(fpPts, {color: '#2a7a5c', fillColor: '#2a7a5c', fillOpacity: 0.18, weight: 1.5, interactive: false}).addTo(mm);
      extend(fpPts);
    }
  } else {
    (we.primaryChannels || []).forEach(function(pc) {
      var pcFpD = pc.ppData['pc_fp'];
      if (pcFpD && pcFpD.layer) {
        var fpRole = mapColor('floodplainDesigned');
        L.polygon(pcFpD.layer.getLatLngs(), {color: fpRole, fillColor: fpRole, fillOpacity: 0.18, weight: 1.5, interactive: false}).addTo(mm);
        extend(pcFpD._pts);
      }
    });
    (we.primaryChannels || []).forEach(function(pc) {
      var pcReachD = pc.sowLayers['pc-reach'];
      if (pcReachD && pcReachD.layer) {
        var pcReachPts = flat(pcReachD.layer.getLatLngs());
        L.polyline(pcReachPts, {color: pcChannelColor(we, pc.id), weight: channelKind(pc) === 'secondary' ? 2 : 2.5, interactive: false}).addTo(mm);
        extend(pcReachPts);
      }
    });
  }

  if (bounds && bounds.isValid()) mm.fitBounds(bounds, {padding: [14, 14]});
  else mm.setView([45.5, -119.5], 6); // no geometry drawn yet — arbitrary Columbia Basin fallback view

  // The modal's show/layout transition can leave the container briefly unmeasured;
  // re-measure and re-fit once it has settled (same defensive pattern the map-sow
  // page itself doesn't need, but a freshly-shown dialog does).
  setTimeout(function() {
    mm.invalidateSize();
    if (bounds && bounds.isValid()) mm.fitBounds(bounds, {padding: [14, 14]});
  }, 50);
  mm._sowBounds = bounds; // printSOW() re-fits after moving the map to the print page
}

function refitSOWMiniMaps() {
  sowMiniMaps.forEach(function(mm) {
    mm.invalidateSize();
    if (mm._sowBounds && mm._sowBounds.isValid()) mm.fitBounds(mm._sowBounds, {padding: [14, 14]});
  });
}

function openSOW() {
  if(!workElements.length){alert('No work elements to export.');return;}
  clearSOWMiniMaps(); // destroy any preview maps from a previous export before their containers are overwritten below
  var sowMapTargets = [];
  var today=new Date().toLocaleDateString();
  var h='<h3>Contract information</h3><dl class="smeta"><dt>Contract #</dt><dd>84051 REL 50</dd><dt>COR</dt><dd>Virginia Preiss</dd><dt>FY</dt><dd>2026</dd><dt>Date</dt><dd>'+today+'</dd></dl>';

  workElements.forEach(function(we,idx) {
    // WE header/work-types line hidden for now — kept for easy restore.
    // h+='<h2>WE '+(idx+1)+': '+we.name+'</h2>';
    // h+='<div style="font-size:11px;color:#5ddba5;margin-bottom:8px">Work types: '+we.types.map(function(t){return TYPE_LABELS[t];}).join(', ')+'</div>';

    // Before/After map preview — built after this HTML lands in the DOM (see the
    // setTimeout at the end of openSOW()); container ids are just placeholders here.
    var beforeMapId = 'sow-map-before-' + we.id, afterMapId = 'sow-map-after-' + we.id;
    h += '<div class="sow-before-after-row">';
    h += '<div class="sow-mini-map-col"><div class="sow-mini-map-label">Pre-project</div><div class="sow-mini-map" id="' + beforeMapId + '"></div></div>';
    h += '<div class="sow-mini-map-col"><div class="sow-mini-map-label">Project design</div><div class="sow-mini-map" id="' + afterMapId + '"></div></div>';
    h += '</div>';
    sowMapTargets.push({we: we, beforeMapId: beforeMapId, afterMapId: afterMapId});

    // Pre-project
    h+='<h3>Pre-project conditions</h3><table><thead><tr><th>Metric</th><th>Method</th><th>Value</th></tr></thead><tbody>';
    PP_DEFS.forEach(function(m){
      // fp_left/fp_right: superseded by the calc'd Average Width/Total Active Floodplain Area rows.
      // pc_fp ("New Floodplain") is per-primary-channel data — it's reported in each channel's
      // Complexity Metrics table below, not here.
      if (m.id==='fp_left' || m.id==='fp_right' || m.id==='pc_fp' || m.id==='area_fp') return;
      var d=we.ppData[m.id]||{},val='—';
      if(m.method==='entered'&&d.value)val=d.value;
      else if(m.method==='measured'&&!m.multi&&d.valueM)val=m.geo==='line'?Math.round(d.valueM*3.28084).toLocaleString()+' ft':(d.valueM*0.000247105).toFixed(2)+' acres';
      else if(m.method==='measured'&&m.multi){var avg=ppMultiAvgFt(we,m.id);if(avg!==null)val=Math.round(avg).toLocaleString()+' ft (avg)';}
      else if(m.method==='calc'){
        var c=ppCalc(we,m.id);
        if(c!==null){
          if(m.id==='sinuosity') val=c; // already a unitless ratio, formatted to 2 decimals
          else if(m.id==='avg_slope'){var sd=we.ppData['avg_slope']||{};val=c.toFixed(2)+'°'+(sd._slopePct!==undefined?' / '+sd._slopePct.toFixed(2)+'%':'');}
          else if(m.id==='bank_ht') val=c.toFixed(1)+' ft';
          else if(m.id==='valley_len'||m.id==='fp_width') val=Math.round(c*3.28084).toLocaleString()+' ft';
          else if(m.id==='area_fp') val=(c*0.000247105).toFixed(2)+' acres';
          else val=c;
        }
      }
      h+='<tr><td>'+m.label+'</td><td>'+m.method+'</td><td>'+val+'</td></tr>';
    });
    // pp_wetland is a multi-entry list (we.fpMulti/we.sowLayers-backed), not a plain
    // PP_DEFS field — sum it separately rather than through the loop above.
    var ppWetSumExp = fpMultiSum(we, 'pp_wetland');
    h+='<tr><td>Existing wetland areas</td><td>measured</td><td>'+(ppWetSumExp.count>0?ppWetSumExp.acres.toFixed(2)+' acres ('+ppWetSumExp.count+')':'—')+'</td></tr>';
    h+='</tbody></table>';
    h+='<h3>Fish distribution (StreamNet)</h3>' + fishPresencePlaceholder(we, 'table');

    // ── Pre-Project Habitat Units — same shape as a primary channel's "— Habitat
    // Units" section below, but reach-level (once per work element, from
    // we.ppChuUnits, not per primary channel) ──
    var ppChuR = we.ppChuUnits ? we.ppChuUnits.filter(function(u){return u.type==='riffle';}) : [];
    var ppChuP = we.ppChuUnits ? we.ppChuUnits.filter(function(u){return u.type==='pool';}) : [];
    if (ppChuR.length || ppChuP.length) {
      var ppChuRArea=(ppChuR.reduce(function(a,u){return a+u.areaM2;},0)*0.000247105);
      var ppChuPArea=(ppChuP.reduce(function(a,u){return a+u.areaM2;},0)*0.000247105);
      var ppChuRLen=ppChuR.reduce(function(a,u){return a+u.lengthM;},0)*3.28084;
      var ppChuPLen=ppChuP.reduce(function(a,u){return a+u.lengthM;},0)*3.28084;
      var ppChuTotalBoulders = ppChuR.reduce(function(a,u){return a+(u.boulderCount||0);},0);
      var ppChuPDepths = ppChuP.filter(function(u){return u.avgDepth;}).map(function(u){return u.avgDepth;});
      var ppChuAvgDepth = ppChuPDepths.length?(ppChuPDepths.reduce(function(a,v){return a+v;},0)/ppChuPDepths.length).toFixed(1)+' ft':null;
      var ppChTotalAreaSL = we.ppData['area_ch'];
      var ppChTotalAreaAc = ppChTotalAreaSL && ppChTotalAreaSL.valueM ? ppChTotalAreaSL.valueM*0.000247105 : null;
      var ppChuRPct = (ppChTotalAreaAc && ppChuR.length) ? (ppChuRArea/ppChTotalAreaAc*100) : null;
      var ppChuPPct = (ppChTotalAreaAc && ppChuP.length) ? (ppChuPArea/ppChTotalAreaAc*100) : null;
      h+='<h3 class="sow-section-title">Pre-project habitat units</h3>';
      h+='<table class="sow-table"><thead><tr><th>Metric</th><th>Method</th><th>Value</th></tr></thead><tbody>';
      h+='<tr><td># Riffles</td><td>measured</td><td>'+(ppChuR.length||'—')+'</td></tr>';
      h+='<tr><td>Total boulders</td><td>entered</td><td>'+(ppChuR.length?(ppChuTotalBoulders||'0'):'—')+'</td></tr>';
      h+='<tr><td>Riffle area</td><td>calc</td><td>'+(ppChuR.length?ppChuRArea.toFixed(3)+' acres':'—')+'</td></tr>';
      h+='<tr><td>Riffle length (approx)</td><td>calc</td><td>'+(ppChuR.length?'~'+Math.round(ppChuRLen).toLocaleString()+' ft':'—')+'</td></tr>';
      h+='<tr><td># Pools</td><td>measured</td><td>'+(ppChuP.length||'—')+'</td></tr>';
      h+='<tr><td>Pool area</td><td>calc</td><td>'+(ppChuP.length?ppChuPArea.toFixed(3)+' acres':'—')+'</td></tr>';
      h+='<tr><td>Pool length (approx)</td><td>calc</td><td>'+(ppChuP.length?'~'+Math.round(ppChuPLen).toLocaleString()+' ft':'—')+'</td></tr>';
      h+='<tr><td>Avg pool depth at low flow</td><td>entered</td><td>'+(ppChuAvgDepth||'—')+'</td></tr>';
      h+='<tr><td>Total area of riffles in reach</td><td>calc</td><td>'+(ppChuRPct!==null?ppChuRPct.toFixed(1)+'%':'—')+'</td></tr>';
      h+='<tr><td>Total area of pools in reach</td><td>calc</td><td>'+(ppChuPPct!==null?ppChuPPct.toFixed(1)+'%':'—')+'</td></tr>';
      h+='</tbody></table>';
      var ppChartId1 = 'ppchu-pie-ac-'+we.id, ppChartId2 = 'ppchu-pie-ft-'+we.id;
      h += '<div style="display:flex;gap:24px;margin:16px 0;flex-wrap:wrap">';
      h += '<div style="flex:1;min-width:200px;text-align:center"><div style="font-size:11px;font-weight:700;color:#2c4a6a;margin-bottom:6px;text-transform:uppercase;letter-spacing:.04em">By area (acres)</div><canvas id="'+ppChartId1+'" width="180" height="180"></canvas><div id="'+ppChartId1+'-leg" style="margin-top:8px;font-size:10px;text-align:left;display:inline-block"></div></div>';
      h += '<div style="flex:1;min-width:200px;text-align:center"><div style="font-size:11px;font-weight:700;color:#2c4a6a;margin-bottom:6px;text-transform:uppercase;letter-spacing:.04em">By length (ft)</div><canvas id="'+ppChartId2+'" width="180" height="180"></canvas><div id="'+ppChartId2+'-leg" style="margin-top:8px;font-size:10px;text-align:left;display:inline-block"></div></div>';
      h += '</div>';
      (function(ppChartId1, ppChartId2, ppChuRArea, ppChuPArea, ppChuRLen, ppChuPLen) {
        setTimeout(function() {
          var acData  = [{label:'Riffle',val:ppChuRArea,color:'#c07820'},{label:'Pool',val:ppChuPArea,color:'#1a7abf'}].filter(function(d){return d.val>0;});
          var ftData  = [{label:'Riffle',val:ppChuRLen,color:'#c07820'},{label:'Pool',val:ppChuPLen,color:'#1a7abf'}].filter(function(d){return d.val>0;});
          drawCHUPie(ppChartId1, acData, function(v){return v.toFixed(2)+' ac'});
          drawCHUPie(ppChartId2, ftData, function(v){return Math.round(v).toLocaleString()+' ft'});
        }, 100);
      })(ppChartId1, ppChartId2, ppChuRArea, ppChuPArea, ppChuRLen, ppChuPLen);
    }

    // Only include sections for selected types — set this WE as active for fmtIn/fmtCalc to work
    // (Note: fmtIn reads from DOM, which reflects the currently rendered WE)
    // We'll use we.sowLayers directly for layer values

    if(we.types.indexOf('pc')>=0) {
      var savedActivePCIdForExport = we.activePCId;
      we.primaryChannels.forEach(function(pc, pcIdx) {
        if (!channelDrawn(pc)) return; // an empty reach slot has nothing to report
        we.activePCId = pc.id; // so pcChannelWidthFt()/avgWidths() resolve this channel
        var pcLabel = pc.name;
        h+='<h3>'+pcLabel+' — Wood structures</h3>'+'<table><thead><tr><th>Type</th><th>Design</th><th>Description</th><th># large</th><th># small</th></tr></thead><tbody>';
        var anyS=false, pcTotalLarge=0, pcTotalSmall=0;
        ['cms','mcs','css'].forEach(function(t){pc.structures[t].forEach(function(s){anyS=true;pcTotalLarge+=+s.large||0;pcTotalSmall+=+s.small||0;h+='<tr><td>'+STRUCT_LABEL[t]+'</td><td>'+structDesignCell(we,s)+'</td><td>'+(s.designId?'':gisEscSafe(s.desc))+'</td><td>'+(s.large||0)+'</td><td>'+(s.small||0)+'</td></tr>';});});
        if(!anyS)h+='<tr><td colspan="5" style="color:#aab8c8;font-style:italic">None entered</td></tr>';
        else h+='<tr style="font-weight:700"><td colspan="3">Total individual large/small logs</td><td>'+pcTotalLarge+'</td><td>'+pcTotalSmall+'</td></tr>';
        h+='</tbody></table>';
        // ── Channel Habitat Units ──────────────────────────────────────────────
        var chuR=pc.chuUnits?pc.chuUnits.filter(function(u){return u.type==='riffle';}):[];
        var chuP=pc.chuUnits?pc.chuUnits.filter(function(u){return u.type==='pool';}):[];
        var chuRArea=(chuR.reduce(function(a,u){return a+u.areaM2;},0)*0.000247105);
        var chuPArea=(chuP.reduce(function(a,u){return a+u.areaM2;},0)*0.000247105);
        var chuRLen=chuR.reduce(function(a,u){return a+u.lengthM;},0)*3.28084;
        var chuPLen=chuP.reduce(function(a,u){return a+u.lengthM;},0)*3.28084;
        var chuTotalBoulders = chuR.reduce(function(a,u){return a+(u.boulders||u.boulderCount||0);},0);
        var chuPDepths = chuP.filter(function(u){return u.poolDepth||u.avgDepth;}).map(function(u){return u.poolDepth||u.avgDepth;});
        var chuAvgDepth = chuPDepths.length?(chuPDepths.reduce(function(a,v){return a+v;},0)/chuPDepths.length).toFixed(1)+' ft':null;
        // % of reach — riffle/pool area relative to the total restored channel area
        var pcTotalAreaSL = pc.sowLayers['pc-area'];
        var pcTotalAreaAc = pcTotalAreaSL && pcTotalAreaSL.valueM ? pcTotalAreaSL.valueM*0.000247105 : null;
        var chuRPct = (pcTotalAreaAc && chuR.length) ? (chuRArea/pcTotalAreaAc*100) : null;
        var chuPPct = (pcTotalAreaAc && chuP.length) ? (chuPArea/pcTotalAreaAc*100) : null;
        if (chuR.length||chuP.length) {
          h+='<h3 class="sow-section-title">'+pcLabel+' — Habitat units</h3>';
          h+='<table class="sow-table"><thead><tr><th>Metric</th><th>Method</th><th>Value</th></tr></thead><tbody>';
          h+='<tr><td># Riffles</td><td>measured</td><td>'+(chuR.length||'—')+'</td></tr>';
          h+='<tr><td>Total boulders</td><td>entered</td><td>'+(chuR.length?(chuTotalBoulders||'0'):'—')+'</td></tr>';
          h+='<tr><td>Riffle area</td><td>calc</td><td>'+(chuR.length?chuRArea.toFixed(3)+' acres':'—')+'</td></tr>';
          h+='<tr><td>Riffle length (approx)</td><td>calc</td><td>'+(chuR.length?'~'+Math.round(chuRLen).toLocaleString()+' ft':'—')+'</td></tr>';
          h+='<tr><td># Pools</td><td>measured</td><td>'+(chuP.length||'—')+'</td></tr>';
          h+='<tr><td>Pool area</td><td>calc</td><td>'+(chuP.length?chuPArea.toFixed(3)+' acres':'—')+'</td></tr>';
          h+='<tr><td>Pool length (approx)</td><td>calc</td><td>'+(chuP.length?'~'+Math.round(chuPLen).toLocaleString()+' ft':'—')+'</td></tr>';
          h+='<tr><td>Avg pool depth at low flow</td><td>entered</td><td>'+(chuAvgDepth||'—')+'</td></tr>';
          h+='<tr><td>Total area of riffles in project reach</td><td>calc</td><td>'+(chuRPct!==null?chuRPct.toFixed(1)+'%':'—')+'</td></tr>';
          h+='<tr><td>Total area of pools in project reach</td><td>calc</td><td>'+(chuPPct!==null?chuPPct.toFixed(1)+'%':'—')+'</td></tr>';
          h+='</tbody></table>';
        }
        // Pie charts — only if we have typed units
        var hasTypes = chuR.length||chuP.length;
        if (hasTypes) {
          var chartId1 = 'chu-pie-ac-'+we.id+'-'+pcIdx, chartId2 = 'chu-pie-ft-'+we.id+'-'+pcIdx;
          h += '<div style="display:flex;gap:24px;margin:16px 0;flex-wrap:wrap">';
          h += '<div style="flex:1;min-width:200px;text-align:center"><div style="font-size:11px;font-weight:700;color:#2c4a6a;margin-bottom:6px;text-transform:uppercase;letter-spacing:.04em">By area (acres)</div><canvas id="'+chartId1+'" width="180" height="180"></canvas><div id="'+chartId1+'-leg" style="margin-top:8px;font-size:10px;text-align:left;display:inline-block"></div></div>';
          h += '<div style="flex:1;min-width:200px;text-align:center"><div style="font-size:11px;font-weight:700;color:#2c4a6a;margin-bottom:6px;text-transform:uppercase;letter-spacing:.04em">By length (ft)</div><canvas id="'+chartId2+'" width="180" height="180"></canvas><div id="'+chartId2+'-leg" style="margin-top:8px;font-size:10px;text-align:left;display:inline-block"></div></div>';
          h += '</div>';
          // Draw after DOM is ready — capture per-channel values via closure
          (function(chartId1, chartId2, chuRArea, chuPArea, chuRLen, chuPLen) {
            setTimeout(function() {
              var acData  = [{label:'Riffle',val:chuRArea,color:'#c07820'},{label:'Pool',val:chuPArea,color:'#1a7abf'}].filter(function(d){return d.val>0;});
              var ftData  = [{label:'Riffle',val:chuRLen,color:'#c07820'},{label:'Pool',val:chuPLen,color:'#1a7abf'}].filter(function(d){return d.val>0;});
              drawCHUPie(chartId1, acData, function(v){return v.toFixed(2)+' ac'});
              drawCHUPie(chartId2, ftData, function(v){return Math.round(v).toLocaleString()+' ft'});
            }, 100);
          })(chartId1, chartId2, chuRArea, chuPArea, chuRLen, chuPLen);
        }

        // ── Complexity Metrics ──
        h+='<h3>'+pcLabel+' — Complexity metrics</h3>'+'<table><thead><tr><th>Metric</th><th>Method</th><th>Value</th></tr></thead><tbody>';
        var pcRchSL = pc.sowLayers['pc-reach'];
        var pcRchFt2 = pcRchSL && pcRchSL.valueM ? Math.round(pcRchSL.valueM*3.28084).toLocaleString()+' ft' : '—';
        // Valley length from pc-reach endpoints
        var pcVlM2 = 0;
        if (pcRchSL && pcRchSL.layer) {
          var pcPts2 = pcRchSL.layer.getLatLngs();
          if (pcPts2.length && Array.isArray(pcPts2[0])) pcPts2 = pcPts2[0];
          if (pcPts2 && pcPts2.length >= 2) {
            var _R2=6378137,_tr2=function(d){return d*Math.PI/180;};
            var _p1=pcPts2[0],_p2=pcPts2[pcPts2.length-1];
            var _dl=_tr2(_p2.lat-_p1.lat),_dlg=_tr2(_p2.lng-_p1.lng);
            var _a=Math.sin(_dl/2)*Math.sin(_dl/2)+Math.cos(_tr2(_p1.lat))*Math.cos(_tr2(_p2.lat))*Math.sin(_dlg/2)*Math.sin(_dlg/2);
            pcVlM2=_R2*2*Math.atan2(Math.sqrt(_a),Math.sqrt(1-_a));
          }
        }
        var pcVlFt2 = pcVlM2 ? Math.round(pcVlM2*3.28084).toLocaleString()+' ft' : '—';
        var pcSin2  = (pcRchSL && pcRchSL.valueM && pcVlM2) ? (pcRchSL.valueM/pcVlM2).toFixed(2) : '—';
        var pcSd2   = pc.sowElev || {};
        var pcSlope2 = pcSd2._slopeDeg!==undefined ? pcSd2._slopeDeg.toFixed(2)+'° / '+pcSd2._slopePct.toFixed(2)+'%' : '—';
        var pcWidFt2  = pc.inputVals['pc-width'] ? Math.round(pc.inputVals['pc-width'])+' ft' : '—';
        var pcBHFt2   = pc.inputVals['pc-bank-height'] ? pc.inputVals['pc-bank-height']+' ft' : '—';
        var pcAreaSL2 = pc.sowLayers['pc-area'];
        var pcAreaAc2 = pcAreaSL2 && pcAreaSL2.valueM ? (pcAreaSL2.valueM*0.000247105).toFixed(3)+' acres' : '—';
        var pcExcav2  = pc.inputVals['pc-excavation-vol'] ? pc.inputVals['pc-excavation-vol'].toLocaleString()+' CY' : '—';
        var pcNewFpSL = pc.ppData['pc_fp'];
        var pcNewFpAc = pcNewFpSL && pcNewFpSL.valueM ? (pcNewFpSL.valueM*0.000247105).toFixed(2)+' acres' : '—';
        // Gravel placement — point placements, each with its own length/depth.
        var pcGravelWFt = pcChannelWidthFt(we);
        var pcGravelPlaced2 = (pc.gravelPlacements||[]).filter(function(p){return p.latlng;});
        var pcGravelTotalCY2 = 0, pcGravelTotalLenFt = 0;
        var pcGravelDepths = pcGravelPlaced2.filter(function(p){return p.depth;}).map(function(p){return parseFloat(p.depth);});
        pcGravelPlaced2.forEach(function(p){
          if (p.length) pcGravelTotalLenFt += parseFloat(p.length);
          if (pcGravelWFt && p.length && p.depth) pcGravelTotalCY2 += parseFloat(p.length)*parseFloat(p.depth)*pcGravelWFt/27;
        });
        var pcGravelAvgDepth = pcGravelDepths.length ? (pcGravelDepths.reduce(function(a,v){return a+v;},0)/pcGravelDepths.length) : null;
        if (channelKind(pc) === 'secondary') h += '<tr><td>Flow type</td><td>entered</td><td>'+(pc.flowType||'—')+'</td></tr>';
        h += '<tr><td>Reach length</td><td>measured</td><td>'+pcRchFt2+'</td></tr>';
        h += '<tr><td>Stream miles with improved floodplain connectivity</td><td>calc</td><td>'+(pcRchSL && pcRchSL.valueM ? (pcRchSL.valueM*0.000621371).toFixed(3)+' mi' : '—')+'</td></tr>';
        h += '<tr><td>Valley length</td><td>calc</td><td>'+pcVlFt2+'</td></tr>';
        h += '<tr><td>Sinuosity</td><td>calc</td><td>'+pcSin2+'</td></tr>';
        h += '<tr><td>Average reach slope</td><td>calc</td><td>'+pcSlope2+'</td></tr>';
        h += '<tr><td>Average channel width (at riffle)</td><td>measured</td><td>'+pcWidFt2+'</td></tr>';
        h += '<tr><td>Average bank height (at riffle)</td><td>entered</td><td>'+pcBHFt2+'</td></tr>';
        h += '<tr><td>Reach-averaged substrate</td><td>entered</td><td>'+(pc.substrate||'—')+'</td></tr>';
        h += '<tr><td>Area of restored channel</td><td>measured</td><td>'+pcAreaAc2+'</td></tr>';
        h += '<tr><td>Designed floodplain area</td><td>measured</td><td>'+pcNewFpAc+'</td></tr>';
        h += '<tr><td>Channel excavation volume</td><td>entered</td><td>'+pcExcav2+'</td></tr>';
        h += '<tr><td># Gravel placements</td><td>measured</td><td>'+(pcGravelPlaced2.length||'—')+'</td></tr>';
        h += '<tr><td>Length of gravel placement or channel fill</td><td>entered</td><td>'+(pcGravelTotalLenFt>0?Math.round(pcGravelTotalLenFt).toLocaleString()+' ft':'—')+'</td></tr>';
        h += '<tr><td>Average depth of gravel placement</td><td>entered</td><td>'+(pcGravelAvgDepth!==null?pcGravelAvgDepth.toFixed(1)+' ft':'—')+'</td></tr>';
        h += '<tr><td>Gravel placement volume</td><td>calc</td><td>'+(pcGravelTotalCY2>0?pcGravelTotalCY2.toFixed(1)+' CY':'—')+'</td></tr>';
        h+='</tbody></table>';
      });
      we.activePCId = savedActivePCIdForExport;
    }

    if(we.types.indexOf('fp')>=0) {
      var sl=we.sowLayers;
      function wFt2(id){var l=sl[id];return l?Math.round(l.valueM*3.28084).toLocaleString()+' ft':'—';}
      function wMi2(id){var l=sl[id];return l?(l.valueM*0.000621371).toFixed(3)+' mi':'—';}
      function wAc2(id){var l=sl[id];return l?l.acres.toFixed(2)+' acres':'—';}
      function wAvg2(ids){var v=ids.map(function(id){return sl[id]?sl[id].valueM*3.28084:null;}).filter(function(x){return x!==null;});return v.length?Math.round(v.reduce(function(a,b){return a+b;},0)/v.length)+' ft':'—';}
      function wVal2(id){var l=sl[id];return (l&&l.value!==undefined&&l.value!=='')?l.value:'—';}
      // Grading/road/berm/revetment/tailings/wetland support multiple drawn instances
      // via we.fpMulti[key]; fall back to the single legacy sowLayers id from expert mode.
      function fpMultiDisplay(key,geo,legacyId){var sum=fpMultiSum(we,key);if(sum.count>0)return geo==='polygon'?sum.acres.toFixed(2)+' acres':(sum.valueM*0.000621371).toFixed(3)+' mi';return geo==='polygon'?wAc2(legacyId):wMi2(legacyId);}
      function fpMultiVolDisplay(key,legacyVolId){var sum=fpMultiSum(we,key);if(sum.count>0)return sum.hasVol?sum.vol+' CY':'—';var v=wVal2(legacyVolId);return v!=='—'?v+' CY':'—';}
      // "New Floodplain" — this section is all post-project/design floodplain work
      // (log placement, grading, road/berm/revetment removal, connectivity, wetland
      // enhancement), the counterpart to the "Pre-Project Conditions" header above,
      // not a general/neutral "Floodplain" label.
      h+='<h3>New floodplain and secondary channels</h3>'+'<table><thead><tr><th>Metric</th><th>Method</th><th>Value</th></tr></thead><tbody>';
      var woodX = woodAreaTotals(we), woodN = function(v){ return woodX.count ? v : '—'; };
      h+='<tr><td># Floodplain wood placement areas</td><td>measured</td><td>'+(woodX.count||'—')+'</td></tr>';
      h+='<tr><td>Floodplain wood placement area</td><td>measured</td><td>'+woodN(woodX.acres.toFixed(2)+' acres')+'</td></tr>';
      h+='<tr><td># Large pieces placed (&gt;12&quot;)</td><td>entered</td><td>'+woodN(woodX.large)+'</td></tr>';
      h+='<tr><td># Small pieces placed (&lt;12&quot;)</td><td>entered</td><td>'+woodN(woodX.small)+'</td></tr>';
      h+='<tr><td>Wood pieces per acre</td><td>calc</td><td>'+woodN(woodPerAcre(woodX.large+woodX.small, woodX.acres))+'</td></tr>';
      var scWidthFt = scAvgWidthFt(we);
      h+='<tr><td>Floodplain width at secondary channels (avg)</td><td>calc</td><td>'+(scWidthFt!==null ? Math.round(scWidthFt)+' ft' : wAvg2(['fpw1','fpw2','fpw3']))+'</td></tr>';
      h+='<tr><td>Floodplain grading area</td><td>measured</td><td>'+fpMultiDisplay('grade','polygon','fp-grade')+'</td></tr>';
      h+='<tr><td>Road removed in floodplain</td><td>measured</td><td>'+fpMultiDisplay('road','line','fp-road')+'</td></tr>';
      h+='<tr><td>Road removal volume</td><td>entered</td><td>'+fpMultiVolDisplay('road','fp-road-vol')+'</td></tr>';
      h+='<tr><td>Berm/levee removed</td><td>measured</td><td>'+fpMultiDisplay('berm','line','fp-berm')+'</td></tr>';
      h+='<tr><td>Berm/levee removal volume</td><td>entered</td><td>'+fpMultiVolDisplay('berm','fp-berm-vol')+'</td></tr>';
      h+='<tr><td>Revetment removed</td><td>measured</td><td>'+fpMultiDisplay('revet','line','fp-revet')+'</td></tr>';
      h+='<tr><td>Revetment removal volume</td><td>entered</td><td>'+fpMultiVolDisplay('revet','fp-revet-vol')+'</td></tr>';
      h+='<tr><td>Mine tailings removed</td><td>measured</td><td>'+fpMultiDisplay('tailings','polygon','fp-tailings')+'</td></tr>';
      h+='<tr><td>Mine tailings removal volume</td><td>entered</td><td>'+fpMultiVolDisplay('tailings','fp-tailings-vol')+'</td></tr>';
      // Sum secondary reach lengths by flow type; fall back to SOW layers if none are drawn
      var scAll = drawnSecondaries(we);
      var scLenMi = function(list){ return (list.reduce(function(a,pc){return a+(pc.sowLayers['pc-reach'].valueM||0);},0)*0.000621371).toFixed(3)+' mi'; };
      var scP = scAll.filter(function(pc){return pc.flowType==='Perennial';});
      var scS = scAll.filter(function(pc){return pc.flowType==='Seasonal';});
      var scPMi = scP.length ? scLenMi(scP) : wMi2('fp-perensc');
      var scSMi = scS.length ? scLenMi(scS) : wMi2('fp-ephsc');
      h+='<tr><td>Perennial secondary channel</td><td>measured</td><td>'+scPMi+'</td></tr>';
      h+='<tr><td>Seasonal secondary channel</td><td>measured</td><td>'+scSMi+'</td></tr>';
      var wetX = wetlandWorkTotals(we), wetAc = function(v){ return wetX ? v(wetX).toFixed(2)+' acres' : '—'; };
      h+='<tr><td>Acres of existing wetland habitat constructed/restored/enhanced</td><td>calc</td><td>'+wetAc(function(t){ return t.enhance; })+'</td></tr>';
      h+='<tr><td>Acres of wetland habitat added outside existing wetlands</td><td>calc</td><td>'+wetAc(function(t){ return t.add; })+'</td></tr>';
      h+='<tr><td>Total wetland habitat added or enhanced</td><td>measured</td><td>'+wetAc(function(t){ return t.enhance + t.add; })+'</td></tr>';
      h+='</tbody></table>';

      // Wood detail: every placement area, then every structure.
      var woodRows = ((we.fpMulti && we.fpMulti['wood']) || []).filter(function(it){ return sl[it.id] && sl[it.id].valueM; });
      if (woodRows.length) {
        h+='<h3>Floodplain wood placement areas</h3><table><thead><tr><th>Area</th><th>Acres</th><th>Large pieces</th><th>Small pieces</th><th>Pieces per acre</th></tr></thead><tbody>';
        woodRows.forEach(function(it, i){
          var lg = +it.large || 0, sm = +it.small || 0, ac = sl[it.id].acres;
          h+='<tr><td>Wood placement area '+(i+1)+'</td><td>'+ac.toFixed(2)+'</td><td>'+lg+'</td><td>'+sm+'</td><td>'+woodPerAcre(lg+sm, ac)+'</td></tr>';
        });
        h+='</tbody></table>';
      }
      var fpStructRows = ['fps','scs'].reduce(function(a, t){ return a.concat(we.structures[t].map(function(s, i){ return {t:t, s:s, n:i+1}; })); }, []);
      if (fpStructRows.length) {
        var fpL = 0, fpS = 0;
        h+='<h3>Floodplain wood structures</h3><table><thead><tr><th>Structure</th><th>Design</th><th>Large pieces</th><th>Small pieces</th></tr></thead><tbody>';
        fpStructRows.forEach(function(r){
          fpL += +r.s.large || 0; fpS += +r.s.small || 0;
          h+='<tr><td>'+STRUCT_LABEL[r.t]+' '+r.n+'</td><td>'+(r.s.designId ? structDesignCell(we, r.s) : (gisEscSafe(r.s.desc) || '—'))+'</td><td>'+(r.s.large||0)+'</td><td>'+(r.s.small||0)+'</td></tr>';
        });
        h+='<tr style="font-weight:700"><td>Total ('+fpStructRows.length+')</td><td></td><td>'+fpL+'</td><td>'+fpS+'</td></tr></tbody></table>';
      }
      // Each secondary reach's own width, pools, wood and metrics are reported in
      // its section above, alongside the primary reaches.
    }

    if(we.types.indexOf('rr')>=0) {
      var sl=we.sowLayers;
      function wFt3(id){var l=sl[id];return l?Math.round(l.valueM*3.28084).toLocaleString()+' ft':'—';}
      function wMi3(id){var l=sl[id];return l?(l.valueM*0.000621371).toFixed(3)+' mi':'—';}
      function wAc3(id){var l=sl[id];return l?l.acres.toFixed(2)+' acres':'—';}
      function wVal3(id){var l=sl[id];return (l&&l.value!==undefined&&l.value!=='')?l.value:'—';}
      h+='<h3>Riparian restoration</h3>'+'<table><thead><tr><th>Metric</th><th>Method</th><th>Value</th></tr></thead><tbody>';
      h+='<tr><td>Miles fence installed</td><td>measured</td><td>'+wMi3('rr-fence')+'</td></tr>';
      h+='<tr><td>Floodplain protected by fence</td><td>measured</td><td>'+wAc3('rr-fence-area')+'</td></tr>';
      h+='<tr><td># Plants installed</td><td>entered</td><td>'+wVal3('rr-plants')+'</td></tr>';
      h+='<tr><td>Planted below bankfull</td><td>measured</td><td>'+wAc3('rr-plant-bf')+'</td></tr>';
      h+='<tr><td>Planted above bankfull</td><td>measured</td><td>'+wAc3('rr-plant-abf')+'</td></tr>';
      h+='<tr><td>Invasive species removed</td><td>measured</td><td>'+wAc3('rr-invasive')+'</td></tr>';
      h+='<tr><td>Bank length riparian improvement</td><td>measured</td><td>'+wMi3('rr-bank')+'</td></tr>';
      h+='<tr><td>Total riparian improvement area</td><td>measured</td><td>'+wAc3('rr-total')+'</td></tr>';
      h+='</tbody></table>';
    }
  });

  document.getElementById('sowbody').innerHTML=h;
  workElements.forEach(fillFishPresence);
  document.getElementById('sowmodal').show();
  // Build the preview maps after the modal's own dialog has shown and its containers
  // are laid out in the DOM — same deferred-after-injection pattern as drawCHUPie() above.
  setTimeout(function() {
    sowMapTargets.forEach(function(t) {
      buildSOWMiniMap(t.beforeMapId, t.we, 'before');
      buildSOWMiniMap(t.afterMapId, t.we, 'after');
    });
  }, 100);
}

function closeSOW(){document.getElementById('sowmodal').close();}

// Print / save PDF. window.print() on the page printed only the part of the
// report scrolled into view: it lives in a modal <dialog> (top layer, max 85vh,
// scrolling body). So for the print, the live #sowbody element moves out of the
// dialog into a page-width container that print CSS makes the only thing on the
// page (body.msow-printing, see map-sow.css), then moves back. Moving, not
// copying, keeps the canvases (elevation chart, pool/riffle pie) drawn and the
// mini maps alive; they're re-fitted to the print width and their tiles allowed
// to load before printing.
var sowPrinting = false;
function printSOW() {
  if (sowPrinting) return;
  var body = document.getElementById('sowbody'), dlg = document.getElementById('sowmodal');
  if (!body || !dlg) return;
  sowPrinting = true;
  var home = body.parentNode, next = body.nextSibling;
  var root = document.createElement('div');
  root.id = 'msow-print-root';
  root.innerHTML = '<h1 class="msow-print-title">' + (dlg.getAttribute('heading') || 'Statement of work') + '</h1>';
  root.appendChild(body);
  document.body.appendChild(root);
  document.body.classList.add('msow-printing');
  dlg.close(); // a modal dialog prints on top of everything, even when empty
  refitSOWMiniMaps();

  var restored = false;
  function restore() {
    if (restored) return; restored = true;
    window.removeEventListener('afterprint', restore);
    home.insertBefore(body, next && next.parentNode === home ? next : null);
    root.remove();
    document.body.classList.remove('msow-printing');
    dlg.show();
    setTimeout(refitSOWMiniMaps, 50);
    sowPrinting = false;
  }
  window.addEventListener('afterprint', restore);

  // Wait (up to 3 s) for the re-fitted mini maps' tiles, so the PDF has maps.
  var started = Date.now();
  (function waitForTiles() {
    var loading = sowMiniMaps.some(function(mm) {
      var busy = false;
      mm.eachLayer(function(l) { if (l instanceof L.TileLayer && l.isLoading()) busy = true; });
      return busy;
    });
    if (loading && Date.now() - started < 3000) { setTimeout(waitForTiles, 100); return; }
    // restore() runs on afterprint — not right after print(), which only
    // blocks in some browsers; elsewhere it would undo the layout mid-print.
    window.print();
  })();
}