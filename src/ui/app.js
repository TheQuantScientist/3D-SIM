// The demo shell: top bar, route strip, mode rail, contextual panel, simulation dock, 3D hotspots, captions and toasts.
// Everything shown reads the same journey state (sim/dynamics.js) and monitor (sim/monitor.js) that move the train.
import * as THREE from 'three';
import {ICON} from './icons.js';
import {TRAIN, SPECS, VEHICLES, TYPE_CODES, GEOM} from '../data/train.js';
import {SYSTEMS} from '../data/systems.js';
import {DEVICES, DEVICE_TYPES, CATEGORIES} from '../data/devices.js';
import {STATIONS} from '../data/stations.js';
import {SOURCES, CONFIDENCE} from '../data/sources.js';
import {statusOf, STOPS, LINE, P} from '../sim/dynamics.js';
import {FAULTS} from '../sim/monitor.js';
import {VIEWS, STRUCTURE_VIEW} from '../three/camera.js';
import {X_FRONT} from '../three/train.js';
import {createTour} from './tour.js';
import {routeMap} from './routemap.js';
import {createAudio} from './audio.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
const fmt = (n, d = 0) => Number(n).toLocaleString('en-GB', {minimumFractionDigits: d, maximumFractionDigits: d});
const cf = (conf, src) => `<span class="cf ${conf}" title="${esc(CONFIDENCE[conf]?.hint || '')}">${esc(CONFIDENCE[conf]?.label || conf)}</span>${src && src.length ? ` <span class="src" title="${esc(src.map((k) => SOURCES[k]?.title).join(' · '))}">${src.join(' ')}</span>` : ''}`;
const hms = (t) => {
  const s = Math.max(0, Math.floor(t));
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const vehicle = (id) => VEHICLES.find((v) => v.id === id);
const byCoach = (c) => VEHICLES.find((v) => v.coach === c);
const sysById = (id) => SYSTEMS.find((s) => s.id === id);
const devById = (id) => DEVICES.find((d) => d.id === id);
const shortType = (t) => ({switch: 'SW', doorCtrl: 'DC', hvacCtrl: 'HC', gangwayCtrl: 'GC', masterCtrl: 'MC', doorAccess: 'DA', doorEgress: 'DE', doorSensor: 'DS', extDisplay: 'PIS', hvacUnit: 'HV', tempSensor: 'TS', axleTemp: 'AT', vibration: 'VB', brakePress: 'BP', mainRes: 'MR', pantograph: 'PG', vcb: 'VCB', converter: 'CV', aps: 'APS', otmr: 'OTMR', energy: 'EM', gu: 'GU', gps: 'GPS', etcs: 'ATP', kitchen: 'CAT', paxCount: 'PC'})[t] || t.slice(0, 3).toUpperCase();
const where = (d) => {
  const p = d.pos;
  const parts = [`Coach ${d.coach}`];
  if (p.door !== undefined) parts.push(`door ${p.door + 1}${p.side}`);
  else if (p.bogie !== undefined) parts.push(`bogie ${p.bogie + 1}${p.axle !== undefined ? ` · axle ${p.axle + 1}` : ''}`);
  else parts.push(p.zone);
  return parts.join(' · ');
};
// devices worth a marker in monitoring mode
const MON_TYPES = ['hvacUnit', 'axleTemp', 'brakePress', 'switch', 'pantograph', 'converter', 'aps', 'gu', 'doorSensor', 'otmr'];

export function createUI(ctx) {
  const {app, canvas, stage, train, rig, S, mon, view} = ctx;
  const st = {mode: 'overview', car: '852005', system: null, device: null, devCar: '852005', devCat: 'all', station: null};
  const hist = {speed: [], axle: [], power: []};

  // ------------------------------------------------------------------ layout
  const root = document.createElement('div');
  root.className = 'ui';
  root.innerHTML = `
  <div class="hs"></div>
  <header class="top glass">
    <div class="brand"><div class="mark"><i></i><span class="word">LUMO</span></div>
      <div class="sub"><b>Class 801 · Interactive Product Demo</b><span>Hitachi AT300 for LNER · East Coast Main Line</span></div></div>
    <div class="spacer"></div>
    <div class="pill" data-tone="ok"><span class="dot"></span><span data-live="status">READY</span></div>
    <div class="clock"><b data-live="clock">00:00:00</b><span>journey time <span class="warp" data-live="warp" style="display:none"></span></span></div>
    <button class="tbtn" data-act="tour"><span class="rec"></span><span data-live="tourlbl">Presentation tour</span></button>
    <button class="tbtn" data-act="sound" title="Sound on/off (M)">${ICON.sound}</button>
    <button class="tbtn" data-act="full" title="Fullscreen (F)">${ICON.full}</button>
  </header>
  <div class="route glass"><div class="rl"></div></div>
  <nav class="rail glass">
    ${[['overview', 'Overview'], ['vehicles', 'Vehicles'], ['systems', 'Systems'], ['devices', 'Devices'], ['monitoring', 'Monitoring'], ['stations', 'Stations'], ['specs', 'Specs']]
      .map(([k, l], i) => `${i === 6 ? '<div class="sep"></div>' : ''}<button data-mode="${k}" title="${l}">${ICON[k]}<span>${l}</span>${k === 'monitoring' ? '<span class="badge"></span>' : ''}</button>`)
      .join('')}
  </nav>
  <aside class="panel glass"><div class="ph"></div><div class="pb"></div></aside>
  <div class="toasts"></div>
  <div class="caption glass"><div class="ey"></div><h4></h4><p></p><div class="prog"><i></i></div></div>
  <section class="dock glass">
    <div class="cell">
      <div class="lbl">Simulation</div>
      <div class="transport">
        <button class="tp primary" data-act="pause" title="Play / pause (Space)">${ICON.pause}</button>
        <button class="tp" data-act="hold" title="Stop at next opportunity / resume (S)">${ICON.stop}</button>
        <button class="tp danger" data-act="estop" title="Emergency brake (E)">${ICON.estop}</button>
        <button class="tp" data-act="skip" title="Skip to the next station approach (N)">${ICON.skip}</button>
      </div>
      <div class="tpl"><span data-live="pauselbl">Pause</span><span data-live="holdlbl">Stop</span><span data-live="estoplbl">E-brake</span><span>Next stn</span></div>
    </div>
    <div class="cell">
      <div class="speedo">
        <svg class="g" viewBox="0 0 120 120"></svg>
        <div><div><span class="big" data-live="kmh">0</span> <span class="unit">km/h</span></div>
          <div class="mph"><span data-live="mph">0</span> mph · <span data-live="acc">0.00</span> m/s²</div>
          <div class="mph" data-live="opmode">Auto · line speed 201 km/h</div>
          <div class="pos" data-live="pos">Mile 0</div></div>
      </div>
    </div>
    <div class="cell">
      <div class="lbl">Tractive effort &amp; braking</div>
      <div class="effort">
        <div class="track"><i class="rg"></i><i class="fr"></i><i class="tr"></i><i class="zero"></i></div>
        <div class="leg"><span><i style="background:#2bb3a3"></i>Regen</span><span><i style="background:var(--warn)"></i>EP friction</span><span><i style="background:var(--accent)"></i>Traction</span></div>
        <div class="nums"><div>Power (− regen)<b data-live="mw">0.00 MW</b></div><div>Energy in<b data-live="kwh">0 kWh</b></div><div>Regenerated<b data-live="regen">0 kWh</b></div></div>
      </div>
    </div>
    <div class="cell">
      <div class="lbl">Driving</div>
      <div class="ctl"><div class="seg txt" data-grp="drive"><button data-drive="auto" class="on">Auto</button><button data-drive="manual">Manual</button></div></div>
      <input class="notch" type="range" min="-100" max="100" value="0" step="1" data-act="notch" title="Master controller: brake (left) / power (right)" style="margin-top:.55rem">
      <div class="lbl" style="margin:.4rem 0 .35rem">Journey time-warp <span class="r" style="text-transform:none;letter-spacing:0;color:var(--faint)">cruise only</span></div>
      <div class="seg" data-grp="rate"><button data-rate="1">1×</button><button data-rate="10">10×</button><button data-rate="30" class="on">30×</button><button data-rate="60">60×</button></div>
    </div>
    <div class="cell" style="flex:1">
      <div class="lbl">Camera</div>
      <div class="views">${Object.entries(VIEWS).map(([k, v]) => `<button data-view="${k}" title="${v.label} (${v.key})">${v.label}</button>`).join('')}<button data-act="interior" title="Walk through the selected coach: drag to look, WASD to move">Interior</button><button data-act="xray" title="Cutaway: open the body to show the interior and devices (X)">Cutaway</button></div>
      <div class="hint">Drag to orbit · wheel to zoom · Interior: drag to look, WASD to walk</div>
    </div>
  </section>
  <div class="loader"><div class="lw"><div class="word">LUMO</div><span>Preparing the 3D scene…</span></div></div>`;
  app.appendChild(root);
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];
  const panelH = $('.panel .ph');
  const panelB = $('.panel .pb');
  const hsLayer = $('.hs');

  // ------------------------------------------------------------------ route strip
  const totalKm = STATIONS[STATIONS.length - 1].km;
  $('.route .rl').innerHTML =
    `<div class="bar"></div><div class="done"></div>` +
    STATIONS.map((s) => `<div class="st ${s.stop ? 'stop' : ''}" data-st="${s.id}" style="left:${(s.km / totalKm) * 100}%" title="${esc(s.name)}"></div>${s.stop ? `<div class="lab" data-lab="${s.id}" style="left:${(s.km / totalKm) * 100}%">${esc(s.short || s.name)}</div>` : ''}`).join('') +
    `<div class="train">${ICON.train}</div>`;
  const routeDone = $('.route .done');
  const routeTrain = $('.route .train');

  // ------------------------------------------------------------------ speed gauge
  const gauge = $('.speedo svg.g');
  {
    const cx = 60;
    const cy = 60;
    const R = 50;
    const a = (v) => ((150 + (240 * v) / 225) * Math.PI) / 180;
    const pt = (ang, r) => [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    const arc = (v0, v1, r) => {
      const [x0, y0] = pt(a(v0), r);
      const [x1, y1] = pt(a(v1), r);
      return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a(v1) - a(v0) > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
    };
    let ticks = '';
    for (let v = 0; v <= 225; v += 25) {
      const [x0, y0] = pt(a(v), R - 1);
      const [x1, y1] = pt(a(v), R - (v % 50 ? 5 : 8));
      ticks += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#6a7480" stroke-width="${v % 50 ? 1 : 1.6}"/>`;
      if (v % 50 === 0) {
        const [tx, ty] = pt(a(v), R - 16);
        ticks += `<text x="${tx}" y="${ty + 3}" text-anchor="middle" font-size="8" font-family="JetBrains Mono" fill="#6a7480">${v}</text>`;
      }
    }
    gauge.innerHTML = `<path d="${arc(0, 225, R)}" stroke="rgba(14,22,32,.1)" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="${arc(201, 225, R)}" stroke="#dc2626" stroke-width="6" fill="none" opacity=".55"/>
      <path class="gv" d="${arc(0, 0.01, R)}" stroke="#00a6d6" stroke-width="6" fill="none" stroke-linecap="round"/>${ticks}
      <line class="needle" x1="60" y1="60" x2="60" y2="18" stroke="#0e1620" stroke-width="2.2" stroke-linecap="round"/><circle cx="60" cy="60" r="4" fill="#0e1620"/>`;
    gauge.userData = {arc, a};
  }
  const gaugeArc = gauge.querySelector('.gv');
  const gaugeNeedle = gauge.querySelector('.needle');

  // ------------------------------------------------------------------ live bindings
  const live = {
    status: () => statusOf(S).code,
    clock: () => hms(S.t),
    warp: () => `×${S.eff.toFixed(S.eff < 9.5 ? 1 : 0)}`,
    kmh: () => fmt(S.v * 3.6),
    mph: () => fmt(S.v * 2.23694),
    acc: () => (S.a >= 0 ? '+' : '') + S.a.toFixed(2),
    mw: () => `${(S.powerW / 1e6).toFixed(2)} MW`,
    kwh: () => `${fmt(S.kwhIn)} kWh`,
    regen: () => `${fmt(S.kwhRegen)} kWh`,
    opmode: () => (S.auto ? 'Auto · driver advisory profile' : `Manual · ${S.notch > 0.02 ? `power ${Math.round(S.notch * 100)}%` : S.notch < -0.02 ? `brake ${Math.round(-S.notch * 100)}%` : 'coast'}`),
    pauselbl: () => (S.paused ? 'Play' : 'Pause'),
    holdlbl: () => (S.hold ? 'Resume' : 'Stop'),
    estoplbl: () => (S.estop ? 'Reset' : 'E-brake'),
    pos: () => {
      const miles = S.s / 1609.344;
      const q = Math.floor(miles * 4);
      const mp = `${Math.floor(q / 4)}${['', '¼', '½', '¾'][q % 4]}`;
      const to = S.mode === 'dwell' ? `at ${S.lastStop().short || S.lastStop().name}` : `${fmt(Math.max(0, S.distToStop()) / 1000, 1)} km to ${S.nextStop().short || S.nextStop().name}`;
      return `Milepost ${mp} · ${fmt(S.s / 1000, 1)} km from KGX · ${to}`;
    },
    tourlbl: () => (st.tour ? 'Tour running · click to stop' : 'Presentation tour'),
    next: () => S.nextStop().name,
    distnext: () => (S.mode === 'dwell' ? 'At platform' : `${fmt(Math.max(0, S.distToStop()) / 1000, 1)} km`),
    eta: () => {
      if (S.mode === 'dwell') return 'Departs soon';
      const d = Math.max(0, S.distToStop());
      const v = Math.max(S.v, 5);
      return `${Math.ceil((d / Math.max(v, LINE.vLine * 0.85) + v / 1.7) / 60)} min`;
    },
    last: () => S.lastStop().name,
    mass: () => `${fmt(S.mass / 1000)} t`,
    lineV: () => (mon.active.ohl === undefined ? '25.0 kV' : '0 kV'),
    tractKN: () => `${fmt(S.tractionF / 1000)} kN`,
    regenKN: () => `${fmt(S.regenF / 1000)} kN`,
    fricKN: () => `${fmt(S.frictionF / 1000)} kN`,
    supply: () => (mon.active.ohl === undefined ? 'Overhead 25 kV' : mon.gu.state === 'running' ? 'Generator unit (output not specified)' : 'No supply'),
  };
  const liveEls = () => $$('[data-live]');
  const updateLive = () => {
    for (const el of liveEls()) {
      const f = live[el.dataset.live];
      if (f) {
        const v = f();
        if (el.textContent !== v) el.textContent = v;
      }
    }
    const s = statusOf(S);
    $('.pill').dataset.tone = s.tone;
    const w = $('[data-live="warp"]');
    w.style.display = S.eff > 1.05 ? '' : 'none';
    $('[data-act="pause"]').innerHTML = S.paused ? ICON.play : ICON.pause;
    $('[data-act="hold"]').innerHTML = S.hold ? ICON.resume : ICON.stop;
    $('[data-act="hold"]').classList.toggle('on', S.hold);
    $('[data-act="estop"]').classList.toggle('on', S.estop);
    $('[data-act="tour"]').classList.toggle('on', st.tour);
    $$('[data-grp="rate"] button').forEach((b) => b.classList.toggle('on', Number(b.dataset.rate) === S.rate));
    $$('[data-grp="drive"] button').forEach((b) => b.classList.toggle('on', (b.dataset.drive === 'auto') === S.auto));
    $('[data-act="notch"]').disabled = S.auto;
    if (S.auto) $('[data-act="notch"]').value = String(Math.round(S.notch * 100));
    $('[data-act="xray"]').classList.toggle('on', view.xrayTarget > 0);
    $('[data-act="interior"]').classList.toggle('on', rig.interiorActive);
    $$('.views [data-view]').forEach((b) => b.classList.toggle('on', !rig.interiorActive && !rig.custom && rig.view === b.dataset.view));
    // speed gauge
    const kmh = S.v * 3.6;
    const {arc, a} = gauge.userData;
    gaugeArc.setAttribute('d', arc(0, Math.max(0.01, Math.min(225, kmh)), 50));
    const ang = a(Math.min(225, kmh));
    gaugeNeedle.setAttribute('x2', (60 + 40 * Math.cos(ang)).toFixed(2));
    gaugeNeedle.setAttribute('y2', (60 + 40 * Math.sin(ang)).toFixed(2));
    // effort bar (200 kN full scale per side)
    const sc = (f) => Math.min(50, (f / 200e3) * 50);
    $('.effort .tr').style.width = `${sc(S.tractionF)}%`;
    $('.effort .rg').style.width = `${sc(S.regenF)}%`;
    const fr = $('.effort .fr');
    fr.style.width = `${sc(S.frictionF)}%`;
    fr.style.right = `${50 + sc(S.regenF)}%`;
    // route strip
    const f = Math.max(0, Math.min(1, S.s / 1000 / totalKm));
    routeDone.style.width = `${f * 100}%`;
    routeTrain.style.left = `${f * 100}%`;
    $$('.route .st').forEach((el) => el.classList.toggle('past', LINE.stations.find((x) => x.id === el.dataset.st).pos <= S.s + 1));
    $$('.route .lab').forEach((el) => el.classList.toggle('next', el.dataset.lab === S.nextStop().id));
    // monitoring badge on the rail
    const badge = $('[data-mode="monitoring"] .badge');
    const nA = mon.alerts.filter((x) => x.kind === 'alert').length;
    const nW = mon.alerts.length;
    badge.style.display = nW ? 'block' : 'none';
    badge.textContent = String(nW);
    badge.classList.toggle('warn', !nA);
  };

  // ------------------------------------------------------------------ panels
  const formation = (sel) => `
    <div class="formation">${VEHICLES.map((v) => `
      <div class="car ${sel === v.id ? 'on' : ''}" data-act="car" data-id="${v.id}" title="${esc(v.name)}">
        <span class="st ${mon.vehicleStatus(v.id)}"></span>
        <div class="cl">${v.coach}</div><div class="ty">${v.type}</div><div class="id">${v.id}</div>
        <div class="ic">${v.driving ? ICON.cab : ''}${v.pantograph ? ICON.panto : ''}${v.motored ? ICON.motor : ''}</div>
      </div>`).join('')}</div>
    <div class="dir"><span>◀ FRONT (direction of travel)</span><span>REAR</span></div>`;

  const header = (eyebrow, title, lede) => `<div class="eyebrow">${eyebrow}</div><h2>${title}</h2>${lede ? `<p class="lede">${lede}</p>` : ''}`;
  const kpi = (k, v, unit, src, liveKey) => `<div class="kpi ${liveKey ? 'live' : ''}"><div class="k">${k}${src ? ` <span class="src">${src}</span>` : ''}</div><div class="v">${liveKey ? `<span data-live="${liveKey}">${v}</span>` : v}${unit ? `<small>${unit}</small>` : ''}</div></div>`;
  const legend = () => `<div class="legend">${Object.keys(CONFIDENCE).map((k) => cf(k)).join('')}</div>`;

  const panels = {
    overview: () => ({
      head: header('Hitachi AT300 · Class 801/1', 'Azuma', 'Electric intercity train built by Hitachi Rail for LNER on the East Coast Main Line. This is a 5-car set; explore its exterior, formation, systems, devices and live monitoring.'),
      body: `
      <div class="sec"><h3>Key figures</h3><div class="kpis">
        ${kpi('Max. operating speed', '201', 'km/h', 'S1')}${kpi('Traction power', '2,712', 'kW', 'S1 S4')}
        ${kpi('Length (over couplers)', '129.7', 'm', 'S2')}${kpi('Tare mass', '233', 't', 'S2')}
        ${kpi('Seats', '302', '', 'S2')}${kpi('Supply', '25 kV', 'AC', 'S1')}</div></div>
      <div class="sec"><h3>Live <span class="r">physics model</span></h3><div class="kpis">
        ${kpi('Speed', '0', 'km/h', '', 'kmh')}${kpi('Acceleration', '0', 'm/s²', '', 'acc')}
        ${kpi('Power at the pantograph', '0', '', '', 'mw')}${kpi('Next stop', '—', '', '', 'next')}</div></div>
      <div class="sec"><h3>Formation <span class="r">click a car</span></h3>${formation(null)}</div>
      <div class="sec"><h3>Explore</h3><div class="chips">
        <button class="chip" data-mode="vehicles">Vehicles &amp; structure</button><button class="chip" data-mode="systems">On-board systems</button>
        <button class="chip" data-mode="devices">Devices &amp; sensors</button><button class="chip" data-mode="monitoring">Monitoring demo</button>
        <button class="chip" data-mode="stations">ECML stations</button><button class="chip" data-act="tour">▶ Presentation tour</button></div></div>
      <div class="sec"><h3>How to read this demo</h3><div class="note">Every fact carries a badge: ${legend()}<br>Source ids (S1–S10) are listed under <b>Specs</b>. The motion and all live values come from one physics model built on the published specifications; monitoring values are simulated for demonstration.</div></div>`,
    }),

    vehicles: () => {
      const v = vehicle(st.car) || VEHICLES[0];
      const idx = VEHICLES.indexOf(v);
      const devs = DEVICES.filter((d) => d.vehicle === v.id);
      const cats = Object.keys(CATEGORIES).map((c) => [c, devs.filter((d) => d.category === c).length]);
      return {
        head: header('Vehicles &amp; structure', `Coach ${v.coach} · ${v.type}`, esc(v.role)),
        body: `
        <div class="sec"><h3>Formation <span class="r">DPTS-MS-MS-MC-DPTF ${cf('confirmed', ['S1', 'S2'])}</span></h3>${formation(v.id)}
          <div class="chips" style="margin-top:.6rem"><button class="chip ${view.explodeTarget ? 'on' : ''}" data-act="explode">${view.explodeTarget ? 'Close exploded view' : 'Exploded view'}</button>
          <button class="chip" data-act="focus-car">Focus camera</button><button class="chip ${view.xrayTarget ? 'on' : ''}" data-act="xray">Cutaway interior</button></div></div>
        <div class="sec"><h3>Vehicle</h3>
          <div class="row"><span class="l">Vehicle id</span><span class="v mono">${v.id} ${cf('brief', ['S8'])}</span></div>
          <div class="row"><span class="l">Type</span><span class="v">${esc(v.name)} ${cf('confirmed', ['S1'])}</span></div>
          <div class="row"><span class="l">Type code</span><span class="v">${v.type.split('').map((c) => `<span title="${esc(TYPE_CODES[c])}" class="mono">${c}</span>`).join('')} <span style="color:var(--muted);font-weight:500">${v.type.split('').map((c) => TYPE_CODES[c]).join(' · ')}</span></span></div>
          <div class="row"><span class="l">Position</span><span class="v">Car ${idx + 1} of 5 · coach letter ${v.coach} ${cf('confirmed', ['S3'])}</span></div>
          <div class="row"><span class="l">Body length</span><span class="v mono">${v.driving ? GEOM.drivingLen : GEOM.interLen} m ${cf('confirmed', ['S1'])}</span></div>
          <div class="row"><span class="l">Bogies</span><span class="v">${esc(v.bogies)} ${cf('confirmed', ['S2'])}</span></div>
          <div class="row"><span class="l">Seats (design)</span><span class="v mono">${v.seats.first ? `${v.seats.first} first` : ''}${v.seats.first && v.seats.standard ? ' · ' : ''}${v.seats.standard ? `${v.seats.standard} standard` : ''} ${cf('confirmed', v.seats.src)}</span></div>
          <div class="row"><span class="l">Underframe</span><span class="v">${esc(v.underframe)} ${cf(v.underframe.includes('inferred') ? 'inferred' : 'confirmed', ['S1'])}</span></div>
          <div class="row"><span class="l">Health</span><span class="v"><span class="cf ${mon.vehicleStatus(v.id) === 'ok' ? 'confirmed' : 'inferred'}" style="color:var(--${mon.vehicleStatus(v.id) === 'ok' ? 'ok' : mon.vehicleStatus(v.id)})">${mon.vehicleStatus(v.id).toUpperCase()}</span> <span class="src">demo</span></span></div></div>
        <div class="sec"><h3>Facilities ${cf('confirmed', v.facilitiesSrc)}</h3><ul class="facts">${v.facilities.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>
        <div class="sec"><h3>Devices on this car <span class="r">${devs.length}</span></h3><div class="chips">${cats.map(([c, n]) => `<button class="chip" data-act="devjump" data-cat="${c}">${CATEGORIES[c].label} <span class="n">${n}</span></button>`).join('')}</div></div>
        <div class="sec"><div class="note"><b>Structure.</b> Aluminium double-skin car bodies, friction-stir welded and air-tight (S1). Driving cars carry the pantograph and a crash-energy-absorbing nose with an automatic coupler behind an opening cover (S1).</div></div>`,
      };
    },

    systems: () => {
      const s = sysById(st.system);
      const list = `<div class="cards">${SYSTEMS.map((x) => `
        <button class="card ${x.id === st.system ? 'on' : ''}" data-act="system" data-id="${x.id}">
          <span class="ab">${x.short}</span><span class="tx"><b>${esc(x.name)}${x.inBrief ? '<span class="brieftag">BRIEF</span>' : ''}</b><span>${esc(x.summary)}</span></span>
          <span class="sd ${mon.systemStatus(x.id)}"></span></button>`).join('')}</div>`;
      if (!s) return {head: header('On-board systems', 'Systems', 'Select a system to highlight its equipment on the train and see what the materials say about it.'), body: `<div class="sec">${list}</div>`};
      const nDev = DEVICES.filter((d) => d.system === s.id).length;
      return {
        head: header(`System · ${s.short}`, esc(s.longName ? `${s.name} — ${s.longName}` : s.name), esc(s.summary)),
        body: `
        <div class="sec"><div class="chips"><button class="chip" data-act="system" data-id="">← All systems</button><button class="chip ${view.xrayTarget ? 'on' : ''}" data-act="xray">Cutaway interior</button>
          <button class="chip" data-act="devjump-sys" data-id="${s.id}">Devices <span class="n">${nDev}</span></button></div></div>
        <div class="sec"><h3>What the materials say</h3><ul class="facts">${s.facts.map((f) => `<li><span class="cf-wrap">${cf(f.conf, f.src)}</span><span>${esc(f.t)}</span></li>`).join('')}</ul></div>
        <div class="sec"><h3>Monitoring relevance</h3><div class="note">${esc(s.monitoring)}</div></div>
        <div class="sec"><h3>Status <span class="r">demo</span></h3><div class="row"><span class="l">Fleet status</span><span class="v" style="color:var(--${mon.systemStatus(s.id) === 'ok' ? 'ok' : mon.systemStatus(s.id)})">${mon.systemStatus(s.id).toUpperCase()}</span></div></div>
        <div class="sec"><h3>Other systems</h3>${list}</div>`,
      };
    },

    devices: () => {
      const d = devById(st.device);
      const list = DEVICES.filter((x) => (st.devCar === 'all' || x.vehicle === st.devCar) && (st.devCat === 'all' || x.category === st.devCat));
      const cars = `<div class="chips"><button class="chip ${st.devCar === 'all' ? 'on' : ''}" data-act="devcar" data-id="all">All cars</button>${VEHICLES.map((v) => `<button class="chip ${st.devCar === v.id ? 'on' : ''}" data-act="devcar" data-id="${v.id}">${v.coach}</button>`).join('')}</div>`;
      const cats = `<div class="chips" style="margin-top:.4rem"><button class="chip ${st.devCat === 'all' ? 'on' : ''}" data-act="devcat" data-id="all">All</button>${Object.entries(CATEGORIES).map(([k, c]) => `<button class="chip ${st.devCat === k ? 'on' : ''}" data-act="devcat" data-id="${k}" title="${esc(c.hint)}">${c.label}</button>`).join('')}</div>`;
      const detail = d
        ? (() => {
            const T = DEVICE_TYPES[d.type];
            const m = mon.st[d.id] || {};
            return `<div class="sec"><h3>Selected device</h3>
            <div class="row"><span class="l">Device</span><span class="v"><b>${esc(T.name)}</b>${T.inBrief ? '<span class="brieftag">BRIEF</span>' : ''}</span></div>
            <div class="row"><span class="l">Id</span><span class="v mono" style="font-size:.72rem">${esc(d.id)}</span></div>
            <div class="row"><span class="l">Location</span><span class="v">${esc(where(d))} ${cf('inferred')}</span></div>
            <div class="row"><span class="l">Position hint</span><span class="v mono" style="font-size:.72rem">x ${d.pos.x.toFixed(1)} m · y ${d.pos.y.toFixed(2)} m · ${d.pos.z > 0.3 ? 'right side' : d.pos.z < -0.3 ? 'left side' : 'centre'}</span></div>
            <div class="row"><span class="l">System</span><span class="v"><a href="#" data-act="system-go" data-id="${T.system}">${esc(sysById(T.system)?.name)}</a></span></div>
            <div class="row"><span class="l">Category</span><span class="v">${esc(CATEGORIES[d.category].label)}</span></div>
            <div class="row"><span class="l">Live value</span><span class="v mono" data-dev-live="${d.id}" style="color:var(--${m.status === 'ok' ? 'ink' : m.status || 'ink'})">${esc(m.text || '—')}</span></div>
            <div class="row"><span class="l">Basis</span><span class="v">${cf(d.conf, d.src)}</span></div>
            <p class="lede" style="margin-top:.6rem">${esc(T.desc)}</p>
            <div class="note" style="margin-top:.5rem"><b>Why monitor it:</b> ${esc(T.why)}</div></div>`;
          })()
        : '';
      return {
        head: header('Devices &amp; sensors', 'Devices', 'Device-level annotations on the train. Switch, Controller, Door Access and Door Egress devices come from the brief; their placement and meaning are interpreted, and flagged as such.'),
        body: `<div class="sec">${cars}${cats}</div>${detail}
          <div class="sec"><h3>${list.length} devices <span class="r">click to locate</span></h3><div class="cards">${list
            .slice(0, 80)
            .map((x) => {
              const m = mon.st[x.id] || {};
              return `<button class="card ${x.id === st.device ? 'on' : ''}" data-act="device" data-id="${x.id}"><span class="ab">${shortType(x.type)}</span><span class="tx"><b>${esc(x.name)}${DEVICE_TYPES[x.type].inBrief ? '<span class="brieftag">BRIEF</span>' : ''}</b><span>${esc(where(x))}</span></span><span class="val" data-dev-live="${x.id}">${esc((m.text || '').split(' · ')[0])}</span><span class="sd ${m.status || 'ok'}"></span></button>`;
            })
            .join('')}${list.length > 80 ? `<div class="empty">${list.length - 80} more — narrow the filter</div>` : ''}</div></div>`,
      };
    },

    monitoring: () => ({
      head: header('Rail monitoring platform · demo', 'Monitoring', 'Signals a monitoring platform would ingest from this train. Values are simulated from the physics model; inject a fault to see how it surfaces.'),
      body: `
      <div class="sec"><h3>Vehicle health</h3><div class="health" data-mon="health"></div></div>
      <div class="sec"><h3>Key signals <span class="r">live · demo values</span></h3><div class="sig" data-mon="signals"></div></div>
      <div class="sec"><h3>Trend <span class="r">last 2 min</span></h3><svg class="spark" data-mon="spark" viewBox="0 0 300 64" preserveAspectRatio="none"></svg>
        <div class="legend" style="font-size:.64rem;color:var(--muted);gap:.8rem"><span><i style="display:inline-block;width:10px;height:2px;background:var(--accent);vertical-align:middle"></i> speed</span><span><i style="display:inline-block;width:10px;height:2px;background:var(--warn);vertical-align:middle"></i> hottest axle-box</span></div></div>
      <div class="sec"><h3>Alerts</h3><div class="alerts" data-mon="alerts"></div></div>
      <div class="sec"><h3>Inject a fault <span class="r">scenario</span></h3><div class="faults">${Object.entries(FAULTS)
        .map(([k, f]) => `<button class="fault ${mon.active[k] !== undefined ? 'on' : ''}" data-act="fault" data-id="${k}"><span><b>${esc(f.name)}</b><span>${esc(f.where)}</span></span><span class="go">${mon.active[k] !== undefined ? 'CLEAR' : 'INJECT'}</span></button>`)
        .join('')}</div>
        <div class="chips" style="margin-top:.5rem"><button class="chip" data-act="faults-clear">Clear all faults</button></div>
        <div class="note" style="margin-top:.6rem" data-mon="story">Choose a scenario: the 3D marker, the vehicle tile and the alert feed react together.</div></div>`,
    }),

    stations: () => {
      const sel = STATIONS.find((x) => x.id === st.station);
      return {
        head: header('East Coast Main Line', 'Stations', "London King's Cross to Edinburgh Waverley. The train stops at the bold stations; the others are passed at line speed."),
        body: `
        <div class="sec"><h3>Next stop</h3><div class="nextcard">${kpi('Station', '—', '', '', 'next')}${kpi('Distance', '—', '', '', 'distnext')}${kpi('ETA', '—', '', '', 'eta')}</div></div>
        ${sel ? stationDetail(sel) : ''}
        <div class="sec"><h3>Route <span class="r">schematic · positions inferred</span></h3><div data-map>${routeMap(STATIONS, S, sel?.id)}</div></div>
        <div class="sec stlist"><h3>Stations</h3><div class="cards">${STATIONS.map(
          (x) => `<button class="card ${x.id === st.station ? 'on' : ''}" data-act="station" data-id="${x.id}"><span class="ab">${x.id}</span><span class="tx"><b>${esc(x.name)}</b><span>${x.stop ? 'Stop' : 'Pass'} · ${fmt(x.km, 1)} km from KGX</span></span>${x.stop ? `<span class="slim" data-act="goto" data-id="${x.id}">Go</span>` : ''}</button>`,
        ).join('')}</div></div>`,
      };
    },

    specs: () => {
      const groups = [...new Set(SPECS.map((s) => s.group))];
      return {
        head: header('About · technical specifications', 'Specifications &amp; sources', 'Engineering data is for the Class 801/1; the purple Lumo Class 810 exterior is a visual reference only. Historical design and in-service values are labelled separately.'),
        body: `
        ${groups.map((g) => `<div class="sec"><h3>${g}</h3>${SPECS.filter((s) => s.group === g).map((s) => `<div class="row"><span class="l">${esc(s.label)}</span><span class="v">${esc(s.v)} ${cf(s.conf, s.src)}${s.note ? `<span style="display:block;width:100%;font-size:.7rem;color:var(--muted);font-weight:500">${esc(s.note)}</span>` : ''}</span></div>`).join('')}</div>`).join('')}
        <div class="sec"><h3>Confidence legend</h3>${Object.entries(CONFIDENCE).map(([k, c]) => `<div class="row"><span class="l">${cf(k)}</span><span class="v" style="font-weight:500">${esc(c.hint)}</span></div>`).join('')}</div>
        <div class="sec"><h3>Sources</h3>${Object.entries(SOURCES).map(([k, s]) => `<div class="row"><span class="l mono">${k}</span><span class="v" style="font-weight:500;display:block">${esc(s.title)}<span style="display:block;font-size:.7rem;color:var(--muted)">${esc(s.detail)} · <span class="mono">${esc(s.file)}</span></span></span></div>`).join('')}</div>
        <div class="sec"><h3>Key assumptions</h3><ul class="facts">
          <li><span class="cf inferred">Inferred</span><span>Body height (~3.62 m), wheel size, bogie wheelbase and the livery geometry are scaled from the side elevation and photos.</span></li>
          <li><span class="cf inferred">Inferred</span><span>Running resistance, rotating mass, regen limits and the jerk limit in the physics model.</span></li>
          <li><span class="cf inferred">Inferred</span><span>Generator unit under coach C; emergency-traction power scaling is illustrative because GU electrical output is not stated; trailing pantograph raised; coach E leading.</span></li>
          <li><span class="cf inferred">Inferred</span><span>The purple Lumo/Class 810 appearance is not evidence for Class 801 dimensions or engineering specifications.</span></li>
          <li><span class="cf brief">From brief</span><span>Vehicle ids 852001–852005 and the device types Switch, Controller, Door Access and Door Egress.</span></li>
          <li><span class="cf demo">Demo value</span><span>All monitoring values, thresholds, passenger counts and fault scenarios.</span></li>
          <li><span class="cf inferred">Inferred</span><span>Station CRS codes, route distances and map positions; one generic station model is used for every stop.</span></li></ul></div>`,
      };
    },
  };

  const stationDetail = (s) => `<div class="sec"><h3>${esc(s.name)}</h3>
    <div class="row"><span class="l">Code</span><span class="v mono">${s.id} ${cf('inferred')}</span></div>
    <div class="row"><span class="l">Distance from KGX</span><span class="v mono">${fmt(s.km, 1)} km ${cf('inferred')}</span></div>
    <div class="row"><span class="l">Region</span><span class="v">${esc(s.region)}</span></div>
    <div class="row"><span class="l">In this demo</span><span class="v">${s.stop ? 'Scheduled stop' : 'Passed non-stop'}</span></div>
    ${s.facts.length ? `<ul class="facts" style="margin-top:.4rem">${s.facts.map((f) => `<li>${cf(f.conf, f.src)}<span>${esc(f.t)}</span></li>`).join('')}</ul>` : `<div class="note" style="margin-top:.4rem">No station-specific facts in the materials; listed for route context.</div>`}
    ${s.stop ? `<div class="chips" style="margin-top:.5rem"><button class="chip" data-act="goto" data-id="${s.id}">Place train at ${esc(s.short || s.name)}</button></div>` : ''}</div>`;

  let panelKey = '';
  const renderPanel = (force = false) => {
    const key = JSON.stringify([st.mode, st.car, st.system, st.device, st.devCar, st.devCat, st.station, view.explodeTarget, view.xrayTarget, Object.keys(mon.active).join()]);
    if (!force && key === panelKey) return;
    panelKey = key;
    const p = panels[st.mode]();
    const scroll = panelB.scrollTop;
    panelH.innerHTML = p.head;
    panelB.innerHTML = p.body;
    if (!force) panelB.scrollTop = scroll;
    $$('.rail [data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === st.mode));
    updateMonitor(true);
  };

  // monitoring blocks refresh without re-rendering the panel
  const updateMonitor = () => {
    if (st.mode === 'monitoring') {
      const h = panelB.querySelector('[data-mon="health"]');
      if (h) h.innerHTML = VEHICLES.map((v) => `<div class="hc ${mon.vehicleStatus(v.id)}" data-act="car" data-id="${v.id}"><b>${v.coach}</b><span>${v.id}</span></div>`).join('');
      const sg = panelB.querySelector('[data-mon="signals"]');
      if (sg) {
        const vals = (type) => DEVICES.filter((d) => d.type === type).map((d) => mon.st[d.id]?.value ?? 0);
        const axle = Math.max(...vals('axleTemp'));
        const sal = vals('tempSensor');
        const bcp = Math.max(...vals('brakePress'));
        const mr = vals('mainRes');
        const pax = vals('paxCount').reduce((a, b) => a + b, 0);
        const rows = [
          ['Supply', live.supply()],
          ['Line voltage', live.lineV()],
          ['Traction power', live.mw()],
          ['Regenerative effort', live.regenKN()],
          ['EP friction effort', live.fricKN()],
          ['Brake cylinder (max)', `${bcp.toFixed(2)} bar`],
          ['Main reservoir', `${(mr.reduce((a, b) => a + b, 0) / mr.length).toFixed(2)} bar`],
          ['Hottest axle-box', `${axle.toFixed(0)} °C`],
          ['Saloon temp (avg)', `${(sal.reduce((a, b) => a + b, 0) / sal.length).toFixed(1)} °C`],
          ['Passengers on board', `${fmt(pax)}`],
          ['Energy in / regen', `${fmt(S.kwhIn)} / ${fmt(S.kwhRegen)} kWh`],
          ['Generator unit', mon.gu.state === 'standby' ? 'Standby' : mon.gu.state.toUpperCase()],
        ];
        sg.innerHTML = rows.map(([l, v]) => `<span class="l">${l}</span><span class="v">${esc(v)}</span>`).join('');
      }
      const al = panelB.querySelector('[data-mon="alerts"]');
      if (al) al.innerHTML = mon.alerts.length ? mon.alerts.map((a) => `<div class="alert ${a.kind === 'alert' ? '' : 'warn'}"><span class="t">${hms(a.t)}</span><span>${esc(a.text)}</span></div>`).join('') : '<div class="empty">No active alerts. All monitored signals within limits.</div>';
      const sp = panelB.querySelector('[data-mon="spark"]');
      if (sp) {
        const line = (arr, max, col) => {
          if (arr.length < 2) return '';
          const pts = arr.map((v, i) => `${((i / 119) * 300).toFixed(1)},${(62 - (v / max) * 58).toFixed(1)}`).join(' ');
          return `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.8" vector-effect="non-scaling-stroke"/>`;
        };
        sp.innerHTML = `<line x1="0" y1="62" x2="300" y2="62" stroke="rgba(14,22,32,.15)"/>${line(hist.speed, 225, '#00a6d6')}${line(hist.axle, 120, '#e08a00')}`;
      }
      const story = panelB.querySelector('[data-mon="story"]');
      const act = Object.keys(mon.active);
      if (story && act.length) story.innerHTML = act.map((k) => `<b>${esc(FAULTS[k].name)}.</b> ${esc(FAULTS[k].story)}`).join('<br>');
    }
    if (st.mode === 'vehicles' || st.mode === 'overview') {
      panelB.querySelectorAll('.formation .car').forEach((el) => {
        const s = mon.vehicleStatus(el.dataset.id);
        el.querySelector('.st').className = `st ${s}`;
      });
    }
    if (st.mode === 'devices') {
      panelB.querySelectorAll('[data-dev-live]').forEach((el) => {
        const m = mon.st[el.dataset.devLive];
        if (!m) return;
        const t = el.classList.contains('val') ? m.text.split(' · ')[0] : m.text;
        if (el.textContent !== t) el.textContent = t;
      });
    }
    if (st.mode === 'stations') {
      const m = panelB.querySelector('[data-map]');
      if (m) m.innerHTML = routeMap(STATIONS, S, st.station);
    }
  };

  // ------------------------------------------------------------------ actions
  let interiorPreviousXray = 0;
  const leaveInterior = () => {
    if (!rig.interiorActive) return;
    rig.setView('hero');
    view.xrayTarget = interiorPreviousXray;
  };
  const setCameraView = (name) => {
    leaveInterior();
    rig.setView(name);
  };
  const focusCamera = (target) => {
    leaveInterior();
    rig.focus(target);
  };
  const enterInterior = () => {
    if (rig.interiorActive) {
      leaveInterior();
      return;
    }
    const car = train.cars.find((c) => c.v.id === st.car);
    if (!car) throw new Error(`Unknown coach: ${st.car}`);
    const centre = train.carCentre(st.car);
    interiorPreviousXray = view.xrayTarget;
    view.xrayTarget = 1;
    const limit = car.len / 2 - 1.15;
    rig.enterInterior({x: centre.x, minX: centre.x - limit, maxX: centre.x + limit});
  };
  const setMode = (m) => {
    leaveInterior();
    st.mode = m;
    view.mode = m;
    if (m !== 'vehicles') view.explodeTarget = 0;
    if (m === 'systems' && !st.system) view.xrayTarget = 0;
    // devices are shown on and inside the train: open the body
    if (m === 'devices') view.xrayTarget = 1;
    if (m === 'overview' || m === 'stations' || m === 'specs') {
      view.xrayTarget = 0;
      st.system = null;
    }
    view.sel = m === 'vehicles' ? st.car : null;
    renderPanel(true);
  };
  const focusCar = (id) => {
    const c = train.carCentre(id);
    focusCamera({tx: c.x, ty: 2.0, tz: 0, az: 164, el: 9, d: 40, fov: 34});
  };
  const selectCar = (id, focus = true) => {
    st.car = id;
    st.devCar = id;
    view.sel = st.mode === 'vehicles' ? id : null;
    if (focus) focusCar(id);
    renderPanel();
  };
  const SYS_VIEW = {power: 'panto', brakes: 'bogie', running: 'bogie', doors: 'hero', otmr: 'cab', safety: 'cab', gu: null, aps: null, traction: null, tcms: null, hvac: null, catering: null, gangway: null};
  const selectSystem = (id, move = true) => {
    st.system = id || null;
    const s = sysById(id);
    view.xrayTarget = s && ['otmr', 'catering', 'tcms', 'safety', 'gangway'].includes(s.id) ? 1 : 0;
    if (s && move) {
      const v = SYS_VIEW[s.id];
      if (v) setCameraView(v);
      else if (['gu', 'aps', 'traction'].includes(s.id)) {
        const car = s.id === 'gu' ? '852003' : s.id === 'aps' ? '852004' : '852004';
        const c = train.carCentre(car);
        focusCamera({tx: c.x + 2, ty: 0.8, tz: 0.6, az: -58, el: 5, d: 8.5, fov: 40});
      } else if (s.id === 'hvac') focusCamera({tx: 30, ty: 3.6, tz: 0, az: 158, el: 24, d: 48, fov: 34});
      else if (s.id === 'catering' || s.id === 'tcms' || s.id === 'gangway') focusCamera({tx: 20, ty: 2, tz: 0, az: 154, el: 14, d: 60, fov: 34});
    }
    renderPanel();
  };
  const focusDevice = (d) => {
    const w = train.worldOf(d.vehicle, d.pos);
    const side = d.pos.z < -0.3 ? -1 : 1;
    const roof = d.pos.zone === 'roof';
    const low = d.pos.zone === 'bogie' || d.pos.zone === 'underframe';
    // low equipment is shot along the gap over the other track, where no platform can hide it
    if (low) focusCamera({tx: w.x, ty: Math.max(0.5, w.y), tz: 0.8, az: -52, el: 5, d: 5.8, fov: 38});
    else if (d.pos.zone === 'interior' || d.pos.zone === 'cab') focusCamera({tx: w.x, ty: Math.max(2.0, w.y - 0.2), tz: 0, az: 152, el: 16, d: 10, fov: 40});
    else focusCamera({tx: w.x, ty: w.y, tz: 0, az: side > 0 ? 20 : 160, el: roof ? 24 : 8, d: roof ? 14 : 13, fov: 34});
    if (d.pos.zone === 'interior' || d.pos.zone === 'cab') view.xrayTarget = 1;
  };
  const selectDevice = (id, move = true) => {
    st.device = id;
    const d = devById(id);
    if (d) {
      st.devCar = st.devCar === 'all' ? 'all' : d.vehicle;
      if (move) focusDevice(d);
    }
    renderPanel();
  };

  // ------------------------------------------------------------------ hotspots
  const pool = new Map();
  const hot = (key, cls, html, onClick) => {
    let el = pool.get(key);
    if (!el) {
      el = document.createElement('div');
      el.className = 'hot';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        tour.stop();
        onClick();
      });
      hsLayer.appendChild(el);
      pool.set(key, el);
    }
    el.dataset.cls = cls;
    if (el._html !== html) {
      el.innerHTML = html;
      el._html = html;
    }
    return el;
  };
  const wv = new THREE.Vector3();
  const updateHotspots = () => {
    const want = [];
    const camZ = stage.camera.position.z;
    const xr = view.xray > 0.5;
    if (st.mode === 'vehicles') {
      for (const v of VEHICLES) {
        const c = train.carCentre(v.id, wv);
        c.y = 4.9 + view.explode * 0.9;
        want.push({key: 'car-' + v.id, pos: c.clone(), cls: `car ${st.car === v.id ? 'on lab' : ''}`, html: `<div class="d"><b>${v.coach}</b></div><div class="t">${v.type} · ${v.id}<small>${esc(v.name)}</small></div>`, click: () => selectCar(v.id)});
      }
    } else if (st.mode === 'devices' || (st.mode === 'systems' && st.system) || st.mode === 'monitoring') {
      let list;
      if (st.mode === 'devices') list = DEVICES.filter((d) => (st.devCar === 'all' || d.vehicle === st.devCar) && (st.devCat === 'all' || d.category === st.devCat));
      else if (st.mode === 'systems') list = DEVICES.filter((d) => d.system === st.system && d.vehicle === st.car);
      else list = DEVICES.filter((d) => MON_TYPES.includes(d.type) && (mon.st[d.id]?.status !== 'off') && (d.type !== 'axleTemp' || d.pos.axle === 0 || mon.st[d.id]?.status !== 'ok') && (d.type !== 'doorSensor' || mon.st[d.id]?.status !== 'ok'));
      if (list.length > 140) list = list.slice(0, 140);
      for (const d of list) {
        const m = mon.st[d.id] || {};
        const side = d.pos.z;
        const lowZone = d.pos.zone === 'bogie' || d.pos.zone === 'underframe';
        if (!xr && !lowZone && Math.abs(side) > 0.5 && Math.sign(side) !== Math.sign(camZ)) continue;
        const w = train.worldOf(d.vehicle, d.pos, new THREE.Vector3());
        const status = st.mode === 'monitoring' ? m.status || 'ok' : '';
        const lab = st.device === d.id || (st.mode === 'monitoring' && (m.status === 'warn' || m.status === 'alert'));
        want.push({key: d.id, pos: w, cls: `dev ${status} ${lab ? 'lab' : ''} ${st.device === d.id ? 'sel' : ''}`, html: `<div class="d"></div><div class="t">${esc(d.name)}<small>${esc(where(d))}${m.text ? ' · ' + esc(m.text) : ''}</small></div>`, click: () => {
          if (st.mode !== 'devices') setMode('devices');
          selectDevice(d.id);
        }});
      }
    }
    const seen = new Set();
    const W = stage.size.w;
    const H = stage.size.h;
    for (const h of want) {
      const p = stage.project(h.pos);
      if (!p || p[0] < -20 || p[0] > W + 20 || p[1] < -20 || p[1] > H + 20) continue;
      const el = hot(h.key, h.cls, h.html, h.click);
      el.className = `hot ${h.cls}`;
      el.style.transform = `translate3d(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px, 0)`;
      el.style.display = '';
      seen.add(h.key);
    }
    for (const [k, el] of pool) if (!seen.has(k)) el.style.display = 'none';
  };

  // ------------------------------------------------------------------ captions and toasts
  const cap = $('.caption');
  let capUntil = 0;
  let capStart = 0;
  const caption = (ey, title, text, dur = 6) => {
    cap.querySelector('.ey').textContent = ey;
    cap.querySelector('h4').textContent = title;
    cap.querySelector('p').textContent = text;
    cap.classList.add('show');
    capStart = performance.now() / 1000;
    capUntil = capStart + dur;
  };
  const toasts = $('.toasts');
  let lastEvent = null;
  const toast = (kind, text) => {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = text;
    toasts.prepend(el);
    setTimeout(() => el.classList.add('out'), 4200);
    setTimeout(() => el.remove(), 4700);
    while (toasts.children.length > 4) toasts.lastChild.remove();
  };

  // ------------------------------------------------------------------ tour
  const api = {setMode, selectCar, selectSystem, selectDevice, rig, S, mon, view, caption, st, renderPanel, focusCar, train};
  const tour = createTour(api, () => updateLive());
  Object.defineProperty(st, 'tour', {get: () => tour.running, enumerable: true});

  // ------------------------------------------------------------------ input
  const audio = createAudio();
  addEventListener('pointerdown', () => audio.start(), {capture: true});
  addEventListener('keydown', () => audio.start(), {capture: true});
  const userInput = () => {
    if (st.tour) tour.stop();
    tour.touch();
  };
  root.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('[data-act="tour"]')) userInput();
  });
  root.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mode]');
    if (m) {
      setMode(m.dataset.mode);
      return;
    }
    const v = e.target.closest('[data-view]');
    if (v) {
      setCameraView(v.dataset.view);
      return;
    }
    const r = e.target.closest('[data-rate]');
    if (r) {
      S.cmd.setRate(Number(r.dataset.rate));
      return;
    }
    const dr = e.target.closest('[data-drive]');
    if (dr) {
      S.cmd.setAuto(dr.dataset.drive === 'auto');
      return;
    }
    const a = e.target.closest('[data-act]');
    if (!a) return;
    const id = a.dataset.id;
    switch (a.dataset.act) {
      case 'tour':
        leaveInterior();
        if (st.tour) tour.stop();
        else tour.start();
        break;
      case 'interior':
        enterInterior();
        break;
      case 'sound':
        a.innerHTML = audio.toggle() ? ICON.sound : ICON.mute;
        break;
      case 'full':
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen?.();
        break;
      case 'pause':
        S.cmd.pause();
        break;
      case 'hold':
        S.cmd.hold();
        break;
      case 'estop':
        if (S.estop) S.cmd.reset();
        else S.cmd.estop();
        break;
      case 'skip':
        S.cmd.skip();
        break;
      case 'xray':
        view.xrayTarget = view.xrayTarget ? 0 : 1;
        renderPanel();
        break;
      case 'explode':
        view.explodeTarget = view.explodeTarget ? 0 : 1;
        if (view.explodeTarget) focusCamera(STRUCTURE_VIEW);
        renderPanel();
        break;
      case 'focus-car':
        focusCar(st.car);
        break;
      case 'car':
        if (st.mode !== 'vehicles' && st.mode !== 'monitoring') setMode('vehicles');
        selectCar(id);
        break;
      case 'system':
        selectSystem(id);
        break;
      case 'system-go':
        e.preventDefault();
        setMode('systems');
        selectSystem(id);
        break;
      case 'device':
        selectDevice(id);
        break;
      case 'devcar':
        st.devCar = id;
        st.device = null;
        if (id !== 'all') focusCar(id);
        renderPanel();
        break;
      case 'devcat':
        st.devCat = id;
        st.device = null;
        renderPanel();
        break;
      case 'devjump':
        st.devCat = a.dataset.cat;
        st.devCar = st.car;
        setMode('devices');
        break;
      case 'devjump-sys':
        st.devCat = 'all';
        st.devCar = st.car;
        setMode('devices');
        break;
      case 'fault':
        if (mon.active[id] !== undefined) mon.clear(id);
        else {
          mon.inject(id);
          const f = FAULTS[id];
          const d = devById(f.device);
          if (d) focusDevice(d);
        }
        renderPanel();
        break;
      case 'faults-clear':
        mon.clear();
        renderPanel();
        break;
      case 'station':
        st.station = id;
        renderPanel();
        break;
      case 'goto': {
        e.stopPropagation();
        const i = STOPS.findIndex((x) => x.id === id);
        if (i >= 0) {
          S.cmd.goto(i);
          st.station = id;
          setCameraView('hero');
          renderPanel();
        }
        break;
      }
    }
  });
  root.addEventListener('input', (e) => {
    if (e.target.dataset.act === 'notch') S.cmd.setNotch(Number(e.target.value) / 100);
  });

  // orbit, zoom and click-to-select on the canvas
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    userInput();
    drag = {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY};
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    rig.drag(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const ray = new THREE.Raycaster();
  canvas.addEventListener('pointerup', (e) => {
    if (drag && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), stage.camera);
      const hit = ray.intersectObjects(train.cars.map((c) => c.shell), false)[0];
      if (hit) {
        if (st.mode !== 'vehicles' && st.mode !== 'devices' && st.mode !== 'monitoring') setMode('vehicles');
        if (st.mode === 'devices') {
          st.devCar = hit.object.userData.car;
          renderPanel();
        } else selectCar(hit.object.userData.car);
      }
    }
    drag = null;
    canvas.classList.remove('drag');
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      userInput();
      rig.zoom(e.deltaY);
    },
    {passive: false},
  );
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (rig.interiorActive && rig.setMoveKey(k, true)) {
      userInput();
      e.preventDefault();
      return;
    }
    const viewKey = Object.entries(VIEWS).find(([, v]) => v.key === k);
    userInput();
    if (viewKey) setCameraView(viewKey[0]);
    else if (k === ' ') S.cmd.pause();
    else if (k === 's') S.cmd.hold();
    else if (k === 'e') (S.estop ? S.cmd.reset : S.cmd.estop)();
    else if (k === 'n') S.cmd.skip();
    else if (k === 'm') $('[data-act="sound"]').click();
    else if (k === 'x') {
      view.xrayTarget = view.xrayTarget ? 0 : 1;
      renderPanel();
    } else if (k === 't') st.tour ? tour.stop() : tour.start();
    else if (k === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    else if (k === 'escape') {
      st.device = null;
      st.system = null;
      view.xrayTarget = 0;
      setCameraView('hero');
      renderPanel();
    } else return;
    e.preventDefault();
  });
  addEventListener('keyup', (e) => rig.setMoveKey(e.key.toLowerCase(), false));
  addEventListener('blur', rig.clearMoveKeys);

  // the visible 3D area between the UI blocks, for framing
  const measure = () => {
    const rail = $('.rail').getBoundingClientRect();
    const panel = $('.panel').getBoundingClientRect();
    const top = $('.top').getBoundingClientRect();
    const dock = $('.dock').getBoundingClientRect();
    stage.setInsets({l: rail.right, r: innerWidth - panel.left, t: top.bottom, b: innerHeight - dock.top});
  };
  addEventListener('resize', () => requestAnimationFrame(measure));
  requestAnimationFrame(measure);

  // ------------------------------------------------------------------ per frame
  let tLive = 0;
  let tMon = 0;
  let tHist = 0;
  let loaded = false;
  renderPanel(true);
  const q = new URLSearchParams(location.search);
  if (!q.has('notour')) tour.start(true);

  return {
    systemDef: () => (st.mode === 'systems' && st.system ? sysById(st.system) : null),
    selectedDevice: () => (st.mode === 'devices' || st.mode === 'monitoring' ? st.device : null),
    beforeStep: (dt, T) => tour.step(dt, T),
    frame: (dt, T, nearStation) => {
      if (!loaded) {
        loaded = true;
        $('.loader').classList.add('hide');
      }
      tLive += dt;
      tMon += dt;
      tHist += dt;
      if (tLive > 0.1) {
        tLive = 0;
        updateLive();
      }
      if (tMon > 0.5) {
        tMon = 0;
        updateMonitor();
        renderPanel();
      }
      if (tHist > 1) {
        tHist = 0;
        hist.speed.push(S.v * 3.6);
        hist.axle.push(Math.max(...DEVICES.filter((d) => d.type === 'axleTemp').map((d) => mon.st[d.id]?.value ?? 0)));
        for (const k of ['speed', 'axle']) if (hist[k].length > 120) hist[k].shift();
      }
      updateHotspots();
      // sound level follows the real distance from the camera to the nearest part of the train (a pass-by roar trackside)
      const cx = stage.camera.position.x;
      const dx = cx > X_FRONT ? cx - X_FRONT : cx < X_FRONT - 129.7 ? X_FRONT - 129.7 - cx : 0;
      const camDist = !rig.custom && rig.view === 'trackside' ? Math.hypot(dx, stage.camera.position.z) : rig.cur.d;
      audio.update(S, camDist);
      // captions fade
      const now = performance.now() / 1000;
      if (cap.classList.contains('show')) {
        cap.querySelector('.prog i').style.width = `${Math.min(100, ((now - capStart) / (capUntil - capStart)) * 100)}%`;
        if (now > capUntil) cap.classList.remove('show');
      }
      // toasts from journey events
      if (S.events[0] && S.events[0] !== lastEvent) {
        const fresh = [];
        for (const ev of S.events) {
          if (ev === lastEvent) break;
          fresh.push(ev);
        }
        lastEvent = S.events[0];
        for (const ev of fresh.reverse().slice(-3)) if (['arrive', 'depart', 'alert', 'warn', 'door', 'brake'].includes(ev.kind)) toast(ev.kind === 'alert' ? 'alert' : ev.kind === 'warn' ? 'warn' : '', ev.text);
      }
      // the station panel follows the station the train is at
      if (nearStation && st.mode === 'stations' && !st.stationPinned && st.station !== nearStation.id && S.mode === 'dwell') {
        st.station = nearStation.id;
        renderPanel();
      }
    },
    setMode,
    st,
    tour,
  };
}
