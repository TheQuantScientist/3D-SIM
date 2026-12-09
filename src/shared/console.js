import {MODEL_DATABASE, getSource} from './data.js';

const C = {
  ink: '#172129',
  muted: '#64717b',
  line: 'rgba(27,42,51,.13)',
  paper: 'rgba(250,251,251,.95)',
  red: '#b71936',
  redDark: '#8f1029',
  blue: '#1487ae',
  amber: '#d88724',
  green: '#22836d',
};

const MODES = [
  ['overview', 'Overview'],
  ['formation', 'Formation'],
  ['interior', 'Passenger interior'],
  ['powerpack', 'MTU powerpack'],
  ['traction', 'Traction'],
  ['bogie', 'Bogie explorer'],
  ['pantograph', 'Pantograph'],
  ['cab', 'Driver cab'],
  ['maintenance', 'Maintenance'],
];
const CAMERAS = ['Hero Front', 'Hero Side', 'Roof Inspection', 'Trackside Fly-by', 'Aerial', 'Driver Eye', 'Bogie Inspection'];
const PANELS = ['Overview', 'Performance', 'Powertrain', 'Traction', 'Bogies', 'Facilities', 'Maintenance'];

const el = (html) => {
  const node = document.createElement('template');
  node.innerHTML = html.trim();
  return node.content.firstElementChild;
};
const fmt = (value, digits = 0) => Number.isFinite(value) ? value.toFixed(digits) : '—';

const CSS = `
.az-ui{position:absolute;inset:0;width:1600px;height:900px;transform-origin:top left;color:${C.ink};font:500 13px/1.35 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;pointer-events:none;-webkit-font-smoothing:antialiased}
.az-ui *{box-sizing:border-box}
.az-ui button,.az-ui input,.az-ui select{font:inherit}
.az-header{position:absolute;left:0;right:0;top:0;height:76px;padding:17px 26px;display:flex;align-items:center;gap:17px;background:linear-gradient(180deg,rgba(251,252,252,.97),rgba(251,252,252,.78));border-bottom:1px solid ${C.line};}
.az-mark{width:5px;height:36px;background:${C.red};}
.az-title{font-size:21px;font-weight:800;letter-spacing:.015em}
.az-title small{display:block;color:${C.muted};font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;margin-top:3px}
.az-tag{padding:7px 10px;border:1px solid ${C.line};background:rgba(255,255,255,.8);border-radius:3px;font-size:10px;letter-spacing:.09em;text-transform:uppercase;color:${C.muted};}
.az-topread{margin-left:auto;display:flex;gap:22px;align-items:center}
.az-read{text-align:right;min-width:76px}.az-read b{display:block;font:700 19px/1.1 'JetBrains Mono',monospace}.az-read span{font-size:9px;color:${C.muted};letter-spacing:.12em;text-transform:uppercase}
.az-tour{pointer-events:auto!important;border:1px solid ${C.red};background:${C.red};color:white;padding:9px 13px;border-radius:3px;font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.az-nav{position:absolute;left:20px;top:104px;width:210px;display:grid;gap:6px;pointer-events:auto}
.az-nav button,.az-camera button,.az-actions button,.az-tabs button,.az-quick button,.az-system button,.az-form button{border:1px solid ${C.line};background:rgba(251,252,252,.92);color:${C.ink};cursor:pointer;border-radius:3px}
.az-nav button{text-align:left;padding:10px 12px;min-height:36px;display:flex;gap:10px;align-items:center}
.az-nav button i{display:inline-block;width:6px;height:6px;background:#aab2b8;border-radius:50%}
.az-nav button.active{border-color:${C.red};color:${C.redDark};box-shadow:inset 3px 0 ${C.red};font-weight:700}
.az-nav button.active i{background:${C.red}}
.az-side{position:absolute;right:20px;top:104px;width:322px;max-height:636px;overflow:hidden;border:1px solid ${C.line};background:${C.paper};box-shadow:0 8px 26px rgba(27,42,51,.09);pointer-events:auto}
.az-side-head{padding:14px 15px 11px;border-bottom:1px solid ${C.line};display:flex;align-items:center;justify-content:space-between}
.az-kicker{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:${C.muted};font-weight:700}
.az-side-head h2{margin:4px 0 0;font-size:16px}
.az-confidence{color:${C.muted};font:10px 'JetBrains Mono',monospace}
.az-side-body{padding:12px 15px 14px;max-height:510px;overflow:auto}
.az-rows{display:grid;grid-template-columns:1fr;gap:0}
.az-data{display:grid;grid-template-columns:1fr auto;gap:9px 12px;font-size:11px;border-bottom:1px solid ${C.line};padding:6px 0}
.az-data span{color:${C.muted}}.az-data b{text-align:right;font:600 11px 'JetBrains Mono',monospace}
.az-note{margin-top:11px;padding:9px 10px;border-left:3px solid ${C.amber};background:#fff7e9;color:#594b38;font-size:10px;line-height:1.45}
.az-source{margin-top:10px;color:${C.muted};font-size:9px;line-height:1.45}
.az-flow{display:grid;gap:6px;margin:9px 0 3px;padding:8px 0;border-bottom:1px solid ${C.line}}
.az-flow-path{display:flex;align-items:center;justify-content:space-between;gap:3px;opacity:.38}
.az-flow-path.active{opacity:1}
.az-flow-node{flex:1;min-width:0;padding:5px 3px;border:1px solid ${C.line};background:#fff;text-align:center;border-radius:2px;font-size:8px;line-height:1.15;color:${C.muted}}
.az-flow-path.active .az-flow-node{border-color:${C.blue};color:${C.ink};background:#f2fbfd}
.az-flow-path.diesel.active .az-flow-node{border-color:${C.amber};background:#fff9ef}
.az-flow-arrow{color:#8e999f;font-size:9px}
.az-flow-path.active .az-flow-arrow{color:${C.red};font-weight:800}
.az-camera{position:absolute;left:250px;top:91px;display:flex;gap:5px;max-width:780px;pointer-events:auto}
.az-camera button{padding:7px 9px;font-size:9px;letter-spacing:.04em}
.az-camera button.active,.az-tabs button.active{border-color:${C.blue};color:${C.blue};background:#f2fbfd}
.az-bottom{position:absolute;left:250px;right:360px;bottom:18px;min-height:126px;padding:13px 15px 12px;border:1px solid ${C.line};background:rgba(250,251,251,.94);box-shadow:0 6px 24px rgba(27,42,51,.08);pointer-events:auto}
.az-tabs{display:flex;gap:4px;border-bottom:1px solid ${C.line};padding-bottom:8px}
.az-tabs button{padding:6px 9px;font-size:9px}
.az-controls{display:flex;align-items:center;gap:18px;padding-top:10px}
.az-range{min-width:130px;flex:1}
.az-range label{display:flex;justify-content:space-between;font-size:9px;color:${C.muted};text-transform:uppercase;letter-spacing:.08em}
.az-range input{width:100%;accent-color:${C.red};height:18px}
.az-actions{display:flex;flex-wrap:wrap;gap:5px}
.az-actions button,.az-quick button,.az-system button,.az-form button{padding:7px 9px;font-size:9px}
.az-actions button[aria-pressed=true],.az-system button.active{border-color:${C.red};color:${C.redDark};background:#fff7f8}
.az-quick{position:absolute;left:250px;bottom:160px;display:flex;gap:6px;pointer-events:auto}
.az-quick button{background:rgba(250,251,251,.93)}
.az-system{position:absolute;left:250px;top:140px;display:flex;gap:5px;pointer-events:auto}
.az-system button{background:rgba(250,251,251,.94)}
.az-form{position:absolute;left:250px;top:184px;display:flex;gap:5px;pointer-events:auto}
.az-subsystems{position:absolute;left:250px;top:222px;display:none;gap:5px;pointer-events:auto}
.az-subsystems.visible{display:flex}
.az-maintenance{position:absolute;left:250px;top:222px;display:none;gap:5px;pointer-events:auto}
.az-maintenance.visible{display:flex}
.az-mode-title{position:absolute;left:250px;top:263px;max-width:500px;pointer-events:none}
.az-mode-title b{display:block;font-size:24px;letter-spacing:-.02em;text-shadow:0 1px 5px white}
.az-mode-title span{display:block;margin-top:4px;color:#46525b;font-size:11px;text-shadow:0 1px 4px white}
.az-note-bottom{position:absolute;left:250px;bottom:9px;color:#45535d;font-size:9px;text-shadow:0 1px 4px #fff}
.az-callout{position:absolute;padding:7px 9px;border-left:2px solid ${C.red};background:rgba(250,251,251,.9);font-size:10px;box-shadow:0 1px 5px #0001}
.az-callout b{display:block;font-size:11px}
.az-mobile{display:none}
.az-progress{position:absolute;left:250px;right:360px;bottom:0;height:3px;background:#0001}
.az-progress i{height:100%;display:block;background:${C.red};width:0}
.az-tourlabel{position:absolute;left:50%;top:70px;transform:translateX(-50%);padding:6px 10px;background:rgba(255,255,255,.86);border:1px solid ${C.line};font-size:9px;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap}
.az-cursor{position:absolute;left:0;top:0;z-index:40;width:25px;height:29px;pointer-events:none;filter:drop-shadow(0 1px 2px #0005);transform-origin:4px 4px}
.az-cursor svg{width:25px;height:29px}
@media (max-width:820px) and (orientation:portrait){
 .az-ui{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;transform:none!important;font-size:14px}
 .az-header{height:68px;padding:10px 12px;gap:8px}.az-title{font-size:16px}.az-title small{font-size:8px}.az-mark{height:30px}
 .az-tag,.az-topread,.az-nav,.az-camera,.az-side,.az-bottom,.az-quick,.az-system,.az-form,.az-mode-title,.az-note-bottom,.az-progress,.az-tourlabel{display:none!important}
 .az-tour{margin-left:auto;padding:10px 11px}
 .az-mobile{display:block;position:absolute;inset:76px 10px 12px;pointer-events:none}
 .az-mobile-status{position:absolute;top:8px;left:0;right:0;padding:10px 12px;background:rgba(250,251,251,.94);border:1px solid ${C.line};display:flex;justify-content:space-between;align-items:center}
 .az-mobile-status b{font:700 17px 'JetBrains Mono',monospace}.az-mobile-status small{display:block;font-size:9px;color:${C.muted}}
 .az-mobile-actions{position:absolute;bottom:0;left:0;right:0;padding:10px;background:rgba(250,251,251,.96);border:1px solid ${C.line};display:grid;grid-template-columns:repeat(4,1fr);gap:6px;pointer-events:auto}
 .az-mobile-actions button{border:1px solid ${C.line};background:white;border-radius:4px;padding:10px 3px;font-size:10px;color:${C.ink}}
 .az-mobile-actions button.active{border-color:${C.red};color:${C.redDark}}
 .az-mobile-hint{position:absolute;bottom:113px;left:0;right:0;text-align:center;color:#394650;text-shadow:0 1px 4px white;font-size:10px}
}
`;

function button(text, action, className = '') {
  return `<button type="button" class="${className}" data-action="${action}">${text}</button>`;
}

export function createConsole(app) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const root = el('<div class="az-ui"></div>');
  root.innerHTML = `
    <header class="az-header">
      <i class="az-mark"></i>
      <div class="az-title">AZUMA SYSTEMS<small>Engineering demonstrator · Class 800 / 801 / 802</small></div>
      <div class="az-tag" data-bind="variant">CLASS 800 · 5 CAR</div>
      <div class="az-tag" data-bind="modeTag">EXTERIOR OVERVIEW</div>
      <div class="az-topread">
        <div class="az-read"><b data-bind="speed">0.0</b><span>km/h</span></div>
        <div class="az-read"><b data-bind="rpm">—</b><span>engine rpm</span></div>
        <div class="az-read"><b data-bind="power">—</b><span>traction kW</span></div>
      </div>
      <button class="az-tour" type="button" data-action="tour">Start auto tour</button>
    </header>
    <nav class="az-nav">${MODES.map(([key, title]) => button(`<i></i>${title}`, `mode:${key}`)).join('')}</nav>
    <div class="az-camera">${CAMERAS.map((name) => button(name, `camera:${name}`)).join('')}</div>
    <div class="az-system">
      ${button('Electric', 'traction:electric')}${button('Diesel', 'traction:diesel')}${button('Auxiliary', 'traction:auxiliary')}
      ${button('Class 800', 'class:800')}${button('801', 'class:801')}${button('802', 'class:802')}
    </div>
    <div class="az-form">
      ${button('5 cars', 'cars:5')}${button('9 cars', 'cars:9')}${button('10 cars', 'cars:10')}
      ${button('Coach −', 'coach:prev')}${button('Coach +', 'coach:next')}${button('Isolate', 'coach:isolate')}${button('Hide coach', 'coach:hide')}
    </div>
    <div class="az-subsystems">
      ${button('All', 'subsystem:all')}${button('Crankshaft', 'subsystem:crankshaft')}${button('Pistons', 'subsystem:pistons')}
      ${button('Cylinder banks', 'subsystem:cylinderBank')}${button('Turbo', 'subsystem:turbo')}${button('Generator', 'subsystem:generator')}
      ${button('Cooling', 'subsystem:cooling')}${button('Fuel', 'subsystem:fuel')}
    </div>
    <div class="az-maintenance">
      ${button('All parts', 'maintenance:all')}${button('Body shell', 'maintenance:body')}${button('Roof', 'maintenance:roof')}
      ${button('Interior', 'maintenance:interior')}${button('Engine module', 'maintenance:engine')}${button('Generator', 'maintenance:generator')}
      ${button('Electrical', 'maintenance:electrical')}${button('Bogies', 'maintenance:bogies')}${button('Suspension', 'maintenance:suspension')}
    </div>
    <div class="az-mode-title"><b data-bind="modeTitle">A long-distance bi-mode train</b><span data-bind="modeSub">Power from overhead AC or onboard diesel generator sets, depending on operating mode.</span></div>
    <section class="az-side">
      <div class="az-side-head"><div><div class="az-kicker" data-bind="panelName">LIVE ENGINEERING PANEL</div><h2 data-bind="panelTitle">Train overview</h2></div><div class="az-confidence" data-bind="confidence">SOURCED</div></div>
      <div class="az-side-body">
        <div class="az-rows" data-bind="dataRows"></div>
        <div class="az-flow" data-bind="flowDiagram">
          <div class="az-flow-path electric">
            <span class="az-flow-node">Pantograph</span><i class="az-flow-arrow">›</i><span class="az-flow-node">Transformer</span><i class="az-flow-arrow">›</i>
            <span class="az-flow-node">Converter<br>+ inverter</span><i class="az-flow-arrow">›</i><span class="az-flow-node">Motor</span><i class="az-flow-arrow">›</i><span class="az-flow-node">Wheelset</span>
          </div>
          <div class="az-flow-path diesel">
            <span class="az-flow-node">Fuel</span><i class="az-flow-arrow">›</i><span class="az-flow-node">MTU engine</span><i class="az-flow-arrow">›</i>
            <span class="az-flow-node">Generator</span><i class="az-flow-arrow">›</i><span class="az-flow-node">Converter</span><i class="az-flow-arrow">›</i><span class="az-flow-node">Motor + wheel</span>
          </div>
        </div>
        <div class="az-note" data-bind="note">Schematic geometry is explicitly identified where source drawings or dimensions are absent.</div>
        <div class="az-source" data-bind="source"></div>
      </div>
    </section>
    <div class="az-quick">
      ${button('Pause', 'toggle:paused')}
      ${button('Raise pantograph', 'pantograph:raise')}${button('Lower', 'pantograph:lower')}
      ${button('Contact', 'pantograph:contact')}${button('Inspection', 'pantograph:inspection')}
      ${button('Doors', 'toggle:doorsOpen')}${button('Lights', 'toggle:lightsOn')}
      ${button('Open roof', 'toggle:roofRemoved')}${button('Explode', 'toggle:exploded')}
    </div>
    <div class="az-bottom">
      <div class="az-tabs">${PANELS.map((name) => button(name, `panel:${name}`)).join('')}</div>
      <div class="az-controls">
        <div class="az-range"><label><span>Traction demand</span><b data-bind="throttleText">28%</b></label><input type="range" min="0" max="1" step="0.01" value="0.28" data-control="throttle"></div>
        <div class="az-range"><label><span>Brake demand</span><b data-bind="brakeText">0%</b></label><input type="range" min="0" max="1" step="0.01" value="0" data-control="brake"></div>
        <div class="az-range"><label><span>Train speed</span><b data-bind="speedText">0.0 km/h</b></label><div class="az-data"><span>Acceleration</span><b data-bind="acceleration">0.00 m/s²</b></div></div>
        <div class="az-actions">
          ${button('Engine start/stop', 'toggle:engineOn')}${button('Emergency brake', 'toggle:emergencyBrake')}
          ${button('Solid', 'cutaway:solid')}${button('Glass', 'cutaway:glass')}${button('Section', 'cutaway:section')}${button('X-ray', 'cutaway:xray')}
        </div>
      </div>
    </div>
    <div class="az-note-bottom" data-bind="sourceNote">Numerical values retain their source confidence; unknowns are not inferred.</div>
    <div class="az-tourlabel" data-bind="tourLabel">Auto tour · visitor has control</div>
    <div class="az-progress"><i data-bind="progress"></i></div>
    <div class="az-mobile">
      <div class="az-mobile-status"><div><small data-bind="mobileMode">OVERVIEW</small><b><span data-bind="mobileSpeed">0.0</span> km/h</b></div><div><small>ENGINE</small><b data-bind="mobileRpm">— rpm</b></div></div>
      <div class="az-mobile-hint">Rotate your phone for the full engineering console</div>
      <div class="az-mobile-actions">
        ${button('Overview', 'mode:overview')}${button('Powerpack', 'mode:powerpack')}${button('Traction', 'mode:traction')}${button('Bogie', 'mode:bogie')}
        ${button('Pantograph', 'mode:pantograph')}${button('Cab', 'mode:cab')}${button('Doors', 'toggle:doorsOpen')}${button('Tour', 'tour')}
      </div>
    </div>
    <div class="az-cursor" aria-hidden="true"><svg viewBox="0 0 34 38"><path d="M4 3 L29 17 L18 19 L14 32 Z" fill="#141b20" stroke="#fff" stroke-width="2.1" stroke-linejoin="round"/></svg></div>
  `;
  app.appendChild(root);
  const bind = (key) => root.querySelector(`[data-bind="${key}"]`);
  const rows = bind('dataRows');
  const setText = (key, value) => {
    const node = bind(key);
    if (node) node.textContent = value;
  };
  const setRows = (items) => {
    rows.replaceChildren();
    for (const [label, value] of items) {
      const line = el(`<div class="az-data"><span></span><b></b></div>`);
      line.children[0].textContent = label;
      line.children[1].textContent = value;
      rows.appendChild(line);
    }
  };

  const panelData = (panel, state, facts, trainInfo) => {
    const selected = trainInfo.coachRecords[state.selectedCoach];
    const code = selected?.userData.code ?? '—';
    const exactCoach = state.cars === 5 ? MODEL_DATABASE.coaches.five_car_vehicle_data.value[state.selectedCoach] : null;
    const sourceFile = state.cars === 5 ? 'Develop_of_class_800_801.pdf' : 'LNER2710_Azuma_Seat_Maps_Update_V3.pdf';
    const sourcePage = state.cars === 5 ? 'pp. 12–13' : 'seat-map source; car-specific dimensions not supplied';
    const common = [
      ['Formation length', state.cars === 5 ? `${fmt(facts.fiveCarLength / 1000, 2)} m` : 'Not specified in source'],
      ['Track gauge', `${fmt(facts.gauge)} mm`],
      ['Coach selected', `Coach ${String.fromCharCode(65 + state.selectedCoach)} · ${code}`],
    ];
    if (panel === 'Performance') return [
      ['Train speed', `${fmt(state.speedKph, 1)} km/h`],
      ['Operating speed', facts.maxSpeed === null ? 'Not supplied' : `${fmt(facts.maxSpeed)} km/h`],
      ['Acceleration rating', facts.acceleration === null ? 'Not supplied' : `${fmt(facts.acceleration, 2)} m/s²`],
      ['Service deceleration', `${fmt(facts.standardDeceleration, 2)} m/s²`],
      ['Emergency deceleration', `${fmt(facts.emergencyDeceleration, 2)} m/s²`],
      ['Tare mass', facts.trainMassKg ? `${fmt(facts.trainMassKg / 1000)} t` : 'Not supplied'],
      ['Train power', facts.trainPowerKw ? `${fmt(facts.trainPowerKw)} kW` : 'Not supplied'],
    ];
    if (panel === 'Powertrain') return [
      ['Engine', 'MTU 12V1600 R80L'],
      ['Cylinder bore', `${fmt(facts.engineBoreMm)} mm`],
      ['Piston stroke', `${fmt(facts.engineStrokeMm)} mm`],
      ['Rated engine power', `${fmt(facts.engineRatedPowerKw)} kW at 1,900 rpm`],
      ['Engine speed', `${fmt(state.engineRpm)} rpm`],
      ['Load-based power indicator', `${fmt(state.enginePowerKw)} kW (linear proxy)`],
      ['Peak torque rating', `${fmt(facts.enginePeakTorqueNm)} N·m`],
      ['Generator electrical output', 'Not stated in source'],
      ['Fuel flow / boost / exhaust temp', 'Not stated in source'],
    ];
    if (panel === 'Traction') return [
      ['Mode', state.tractionMode.toUpperCase()],
      ['Pantograph', state.pantograph > 0.5 ? 'RAISED · schematic contact state' : 'LOWERED'],
      ['Power flow', `${Math.round(state.powerFlow * 100)}% normalized indication`],
      ['Traction power rating', facts.trainPowerKw ? `${fmt(facts.trainPowerKw)} kW` : 'Not supplied'],
      ['Traction motor rating', `${fmt(facts.motorContinuousKw)} kW continuous`],
      ['Auxiliary supply', `${fmt(facts.apsKva)} kVA`],
      ['Generator output', 'Not stated in source'],
    ];
    if (panel === 'Bogies') return [
      ['Bogie type', 'Bolsterless arrangement · visual schematic'],
      ['Wheel diameter', 'Not supplied'],
      ['Axle spacing', 'Not supplied'],
      ['Suspension travel', 'Not supplied'],
      ['Brake / traction motor layout', 'Illustrative only; detailed drawing absent'],
      ['Wheel speed', `${fmt(state.speedKph, 1)} km/h train speed`],
    ];
    if (panel === 'Facilities') return [
      ['Coach role', exactCoach?.role ?? 'Coach-specific role not supplied'],
      ['First-class seats', exactCoach?.seats?.first ?? 'Not supplied for this coach'],
      ['Standard seats', exactCoach?.seats?.standard ?? 'Not supplied for this coach'],
      ['Facilities', exactCoach?.facilities?.join(', ') ?? 'Use supplied coach maps; not resolved per coach here'],
      ['Door state', state.doorsOpen ? 'OPEN · animation only' : 'CLOSED'],
      ['Accessibility', 'Source-specific locations shown only where mapped'],
    ];
    if (panel === 'Maintenance') return [
      ['Selected module', state.selectedSubsystem ?? 'all'],
      ['Access state', state.exploded ? 'Exploded view · visual sequence' : 'Assembled'],
      ['Service intervals', 'Not supplied'],
      ['Access-panel drawings', 'Not supplied'],
      ['Powerpack envelope', 'Schematic; external dimensions absent'],
      ['Unknowns', 'Retained as unknown; no guessed ratings'],
    ];
    return [
      ...common,
      ['Maximum speed', facts.maxSpeed === null ? 'Not supplied' : `${fmt(facts.maxSpeed)} km/h`],
      ['Engine rating', `${fmt(facts.engineRatedPowerKw)} kW @ 1,900 rpm`],
      ['Passenger capacity', `${fmt((facts.firstClassSeats ?? 0) + (facts.standardSeats ?? 0))} seats`],
      ['Coach length', state.cars === 5 ? `${fmt(selected?.userData.length, 2)} m` : 'Visual template; 9/10-car lengths unavailable'],
    ];
  };

  const update = (state, stage, options = {}) => {
    const facts = options.facts;
    const trainInfo = options.trainInfo;
    const speed = fmt(state.speedKph, 1);
    const rpm = state.engineRpm > 0 ? `${fmt(state.engineRpm)}` : 'OFF';
    const power = Number.isFinite(state.tractionPowerKw) ? fmt(state.tractionPowerKw) : '—';
    setText('speed', speed);
    setText('rpm', rpm);
    setText('power', power);
    setText('mobileSpeed', speed);
    setText('mobileRpm', `${rpm} rpm`);
    setText('variant', `CLASS ${state.trainClass} · ${state.cars} CAR`);
    setText('modeTag', state.mode.toUpperCase());
    setText('mobileMode', state.mode.toUpperCase());
    setText('speedText', `${speed} km/h`);
    setText('acceleration', `${fmt(state.accelerationMps2, 2)} m/s²`);
    setText('throttleText', `${Math.round(state.throttle * 100)}%`);
    setText('brakeText', `${Math.round(state.brake * 100)}%`);
    const throttle = root.querySelector('[data-control="throttle"]');
    const brake = root.querySelector('[data-control="brake"]');
    if (document.activeElement !== throttle) throttle.value = String(state.throttle);
    if (document.activeElement !== brake) brake.value = String(state.brake);

    root.querySelectorAll('[data-action^="mode:"]').forEach((node) => {
      node.classList.toggle('active', node.dataset.action === `mode:${state.mode}`);
    });
    root.querySelectorAll('[data-action^="camera:"]').forEach((node) => {
      node.classList.toggle('active', node.dataset.action === `camera:${state.camera}`);
    });
    root.querySelectorAll('[data-action^="panel:"]').forEach((node) => {
      node.classList.toggle('active', node.dataset.action === `panel:${state.panel}`);
    });
    root.querySelectorAll('[data-action^="traction:"]').forEach((node) => {
      node.classList.toggle('active', node.dataset.action === `traction:${state.tractionMode}`);
    });
    root.querySelectorAll('[data-action^="class:"]').forEach((node) => {
      node.classList.toggle('active', node.dataset.action === `class:${state.trainClass}`);
    });
    root.querySelectorAll('[data-action^="cars:"]').forEach((node) => {
      node.classList.toggle('active', node.dataset.action === `cars:${state.cars}`);
    });
    root.querySelectorAll('[data-action^="cutaway:"]').forEach((node) => {
      node.classList.toggle('active', node.dataset.action === `cutaway:${state.cutaway}`);
    });
    root.querySelectorAll('[data-action^="subsystem:"]').forEach((node) => {
      node.classList.toggle('active', node.dataset.action === `subsystem:${state.selectedSubsystem}`);
    });
    root.querySelector('.az-subsystems').classList.toggle('visible', state.mode === 'powerpack');
    root.querySelectorAll('[data-action^="maintenance:"]').forEach((node) => {
      node.classList.toggle('active', node.dataset.action === `maintenance:${state.maintenanceFocus}`);
    });
    root.querySelector('.az-maintenance').classList.toggle('visible', state.mode === 'maintenance');
    root.querySelector('.az-flow-path.electric').classList.toggle('active', state.tractionMode === 'electric' && state.pantograph > 0.2);
    root.querySelector('.az-flow-path.diesel').classList.toggle('active', state.tractionMode === 'diesel' || state.tractionMode === 'auxiliary');
    root.querySelector('.az-flow').style.display = ['Overview', 'Traction'].includes(state.panel) ? 'grid' : 'none';
    root.querySelectorAll('[data-action^="toggle:"]').forEach((node) => {
      const key = node.dataset.action.slice('toggle:'.length);
      node.setAttribute('aria-pressed', String(!!state[key]));
    });
    setText('panelName', `${state.panel.toUpperCase()} · LIVE READOUT`);
    setText('panelTitle', ({
      Overview: 'Train overview',
      Performance: 'Performance envelope',
      Powertrain: 'MTU powerpack',
      Traction: 'Traction energy path',
      Bogies: 'Running gear',
      Facilities: 'Passenger accommodation',
      Maintenance: 'Maintenance access',
    })[state.panel] ?? 'Train overview');
    const selected = trainInfo.coachRecords[state.selectedCoach];
    const sourcePath = ({
      Performance: state.trainClass === 802 ? null : 'performance.maximum_operating_speed',
      Powertrain: 'engines.mtu_engine_bore',
      Traction: 'traction_system.traction_motor_continuous_power',
      Bogies: 'bogies.configuration',
      Maintenance: 'maintenance.access_panels_and_service_clearances',
    })[state.panel];
    setText('confidence', state.panel === 'Maintenance'
      ? 'LIMITED DATA'
      : state.panel === 'Facilities' && state.cars !== 5
        ? 'SCHEMATIC'
        : 'SOURCE-MAPPED');
    setRows(panelData(state.panel, state, facts, trainInfo));
    setText('note', state.modeNote || 'Illustrative geometry is labelled where source drawings or dimensions are absent. Gauge values remain source-linked.');
    const panelSource = sourcePath ? getSource(sourcePath) : null;
    setText('source', panelSource ?? `${state.cars === 5 ? 'Develop_of_class_800_801.pdf' : 'LNER2710_Azuma_Seat_Maps_Update_V3.pdf'} · ${state.cars === 5 ? 'coach sequence and lengths; exact coach facilities from source maps' : 'formation sequence; individual 9/10-car dimensions are not supplied'} · ${getSource('dimensions.track_gauge')}`);
    setText('sourceNote', state.variant.confidence === 'dated secondary order-table estimate'
      ? 'Class 802 values are dated secondary order-table estimates; motion limits are intentionally not inferred.'
      : 'Sourced engineering values are distinguished from visual estimates; missing specifications remain unknown.');
    setText('modeTitle', options.title || (({
      overview: 'A long-distance bi-mode train',
      exterior: 'A long-distance bi-mode train',
      formation: `Coach ${String.fromCharCode(65 + state.selectedCoach)} · ${selected?.userData.code ?? 'coach'}`,
      interior: 'Passenger space · representative cutaway',
      powerpack: 'MTU 12V1600 powerpack · schematic teardown',
      traction: 'Two power paths · one traction chain',
      bogie: 'Running gear · visual construction model',
      pantograph: '25 kV AC collection · mechanism schematic',
      cab: 'Driver cab · representative view',
      maintenance: 'Maintenance access · exploded hierarchy',
    })[state.mode] ?? 'Azuma engineering demonstrator'));
    setText('modeSub', options.subtitle || (({
      powerpack: 'Bore and stroke are source-linked. One representative piston cycles; firing order, connecting-rod geometry and generator output are not supplied.',
      traction: 'Electric and diesel paths are animated from the shared operational state; ratings retain source confidence.',
      pantograph: 'Raise/lower animation is schematic; contact force, travel and exact roof coordinates are unavailable.',
      bogie: 'Wheel, axle, suspension and brake geometry are visual estimates where drawings are absent.',
      interior: 'Seat totals and facilities follow the source maps; detailed interior dimensions are not available.',
      maintenance: 'Exploded offsets explain access relationships and are not physical maintenance measurements.',
    })[state.mode] ?? 'The two sources of traction power feed the train’s electrical drive; Class 801 is not modelled as routine diesel traction.'));
    const prog = bind('progress');
    prog.style.width = `${Math.max(0, Math.min(1, options.progress ?? 0)) * 100}%`;
    setText('tourLabel', options.tourActive ? `AUTO TOUR · ${options.tourStep ?? ''} · CLICK TO TAKE CONTROL` : 'VISITOR CONTROL · AUTO TOUR PAUSED');
    root.querySelector('[data-action="tour"]').textContent = options.tourActive ? 'Take control' : 'Resume auto tour';
    setText('mobileMode', state.mode.toUpperCase());
    const cursor = root.querySelector('.az-cursor');
    if (options.cursor) {
      cursor.style.display = 'block';
      cursor.style.transform = `translate(${options.cursor.x}px,${options.cursor.y}px) scale(${options.cursor.press ? 0.88 : 1})`;
    } else {
      cursor.style.display = 'none';
    }
  };

  const spotForAction = (action) => {
    const node = Array.from(root.querySelectorAll('[data-action]')).find((candidate) => candidate.dataset.action === action);
    if (!node) return [800, 450];
    const bounds = node.getBoundingClientRect();
    const rootBounds = root.getBoundingClientRect();
    const scale = rootBounds.width / 1600 || 1;
    return [(bounds.left + bounds.width / 2 - rootBounds.left) / scale, (bounds.top + bounds.height / 2 - rootBounds.top) / scale];
  };
  return {root, update, spotForAction, MODES, CAMERAS, PANELS};
}

export function cameraChoices() {
  return CAMERAS.slice();
}

export function modeChoices() {
  return MODES.map(([key]) => key);
}
