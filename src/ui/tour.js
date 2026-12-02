// The presentation tour: a scripted walk through the demo that replaces a slide deck. It drives the same controls a
// visitor uses (modes, selections, camera, simulation commands, fault injection). Any click, drag, wheel or key hands
// control to the presenter; after 90 s without input the tour resumes.
import {DOORS} from '../sim/dynamics.js';
import {STRUCTURE_VIEW} from '../three/camera.js';

const IDLE = 90;

export function createTour(api, onChange = () => {}) {
  const {setMode, selectCar, selectSystem, selectDevice, rig, S, mon, view, caption, st, renderPanel} = api;
  const steps = [
    {d: 9, run: () => {
      setMode('overview');
      rig.setView('hero');
      caption('Hitachi AT300 · Class 801', 'LNER Azuma', 'An electric intercity train for the East Coast Main Line: five cars, 129.7 m, up to 201 km/h, drawing 25 kV AC from the overhead line.', 8.5);
    }},
    {d: 9, run: () => {
      if (S.mode === 'dwell') S.doorT = Math.max(S.doorT, DOORS.release + DOORS.open + DOORS.dwell - 0.5);
      rig.setView('front');
      caption('Departure', 'Doors close, interlock made, away', 'Every door is proven closed and locked before traction is allowed. The train then pulls away at up to 0.70 m/s² (Hitachi spec).', 8.5);
    }},
    {d: 9, run: () => {
      rig.setView('speed');
      caption('Traction', '2,712 kW from twelve 226 kW motors', 'Three motor cars with IGBT converters. The gauges, the effort bar and the energy meter all read the same physics model that moves the train.', 8.5);
    }},
    {d: 10, run: () => {
      setMode('vehicles');
      selectCar('852005', false);
      view.explodeTarget = 1;
      rig.focus(STRUCTURE_VIEW);
      caption('Formation', 'DPTS · MS · MS · MC · DPTF', 'Two driving pantograph trailers at the ends, three motor cars in between. Coach letters E to A, vehicle ids 852005 to 852001.', 9.5);
    }},
    {d: 8, run: () => {
      view.explodeTarget = 0;
      selectCar('852004');
      caption('Vehicle', 'Coach D · Motor Composite', 'First and standard class seating over a traction converter and the auxiliary power supply. Click any car to inspect it.', 7.5);
    }},
    {d: 9, run: () => {
      setMode('systems');
      selectSystem('power');
      caption('Systems · Power', 'Pantograph and 25 kV supply', 'The trailing pantograph collects 25 kV 50 Hz. The vacuum circuit breaker opens automatically through neutral sections.', 8.5);
    }},
    {d: 9, run: () => {
      selectSystem('brakes');
      caption('Systems · Brakes', 'Regenerative first, EP disc brakes to stop', 'Service braking at 1.0 m/s², emergency at 1.2 m/s². Regeneration returns energy to the line; friction brakes take over at low speed.', 8.5);
    }},
    {d: 8, run: () => {
      selectSystem('doors');
      caption('Systems · Passenger doors', 'Two single-leaf pocket doors per side, per car', 'Selective door operation uses the GPS train position at short platforms. Each door has an external coach display.', 7.5);
    }},
    {d: 9, run: () => {
      st.devCar = '852005';
      st.devCat = 'access';
      setMode('devices');
      selectDevice('852005-doorAccess-1L');
      caption('Devices', 'Door Access and Door Egress devices', 'Device types from the brief, placed at every door, with switches and controllers on each car. Each one carries its source and confidence.', 8.5);
    }},
    {d: 11, run: () => {
      st.devCat = 'all';
      setMode('monitoring');
      rig.setView('side');
      mon.inject('axle');
      caption('Monitoring', 'A bearing starts to run hot', 'One axle-box on coach B heats up far faster than its neighbours. The platform flags it as a trend, minutes before a wayside detector would trip.', 10.5);
    }},
    {d: 11, run: () => {
      mon.clear('axle');
      mon.inject('ohl');
      rig.setView('panto');
      caption('Monitoring · Resilience', 'Overhead supply lost', 'Line voltage drops, the breaker opens and regeneration is unavailable. The generator unit starts and provides emergency traction and hotel power.', 10.5);
    }},
    {d: 14, run: () => {
      mon.clear();
      setMode('stations');
      S.cmd.approach(300);
      st.station = S.nextStop().id;
      renderPanel();
      rig.setView('trackside');
      caption('Stations', `Arriving at ${S.nextStop().name}`, 'The auto-driver follows a braking curve to the stop mark. The station boards, platform and route map follow the journey.', 13.5);
    }},
    {d: 23, run: () => {
      rig.setView('hero');
      caption('Arrival', 'Braking to the stop mark, then doors release', 'Regeneration does most of the braking; the EP friction brake finishes the stop. Doors release only at a stand, on the platform side, and passenger counts per car update.', 22);
    }},
    {d: 9, run: () => {
      setMode('overview');
      rig.setView('hero');
      caption('Your turn', 'Explore the Azuma', 'Use the modes on the left, drag to orbit, click a car or a device. Press T to restart this tour at any time.', 8.5);
    }},
  ];

  const tour = {running: false, i: 0, t: 0, idle: 0};
  tour.start = (attract = false) => {
    tour.running = true;
    tour.i = attract ? 0 : 0;
    tour.t = 0;
    tour.idle = 0;
    if (S.paused) S.cmd.pause(false);
    if (S.estop) S.cmd.reset();
    S.hold = false;
    S.cmd.setAuto(true);
    steps[0].run();
    onChange();
  };
  tour.stop = () => {
    if (!tour.running) return;
    tour.running = false;
    view.explodeTarget = 0;
    onChange();
  };
  tour.touch = () => {
    tour.idle = 0;
  };
  tour.step = (dt) => {
    if (!tour.running) {
      tour.idle += dt;
      if (tour.idle > IDLE) tour.start();
      return;
    }
    tour.t += dt;
    if (tour.t >= steps[tour.i].d) {
      tour.t = 0;
      tour.i = (tour.i + 1) % steps.length;
      if (tour.i === 0) tour.i = 1; // loop from the departure
      steps[tour.i].run();
    }
  };
  return tour;
}
