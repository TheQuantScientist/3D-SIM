// Schematic map of the ECML, drawn from station coordinates (inferred, general knowledge) and turned so north points
// right: London on the left, Edinburgh on the right. The train marker sits at the journey position.
import {CONTEXT_PLACES} from '../data/stations.js';

const W = 340;
const H = 150;
const LAT = [51.35, 56.15];
const LON = [-3.35, 0.15];
const k = Math.cos((54 * Math.PI) / 180);
const sx = (W - 30) / (LAT[1] - LAT[0]);
const sy = sx * k;
const xy = (lat, lon) => [15 + (lat - LAT[0]) * sx, 18 + (LON[1] - lon) * sy];

export function routeMap(stations, S, selId) {
  const pts = stations.map((s) => xy(s.lat, s.lon));
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  // position of the train along the polyline, by route km
  const km = S.s / 1000;
  let tp = pts[0];
  let doneIdx = 0;
  for (let i = 1; i < stations.length; i++) {
    if (km <= stations[i].km) {
      const t = (km - stations[i - 1].km) / (stations[i].km - stations[i - 1].km);
      tp = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
      doneIdx = i - 1;
      break;
    }
    tp = pts[i];
    doneIdx = i;
  }
  const done = pts.slice(0, doneIdx + 1).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ` L${tp[0].toFixed(1)} ${tp[1].toFixed(1)}`;
  const ctx = CONTEXT_PLACES.filter((c) => c.lat < LAT[1] + 0.05)
    .map((c) => {
      const [x, y] = xy(c.lat, c.lon);
      const [ax, ay] = xy(53.522, -1.14); // via Doncaster
      return `<path class="lnd" d="M${ax} ${ay} L${x} ${y}"/><circle class="ctx" cx="${x}" cy="${y}" r="3"/><text class="ctx" x="${x}" y="${y + 13}" text-anchor="middle">${c.name}</text>`;
    })
    .join('');
  const st = stations
    .map((s, i) => {
      const [x, y] = pts[i];
      const L = {KGX: [0, 14, 'start'], PBO: [0, -9, 'middle'], YRK: [0, -9, 'middle'], DAR: [-4, 15, 'end'], NCL: [4, -9, 'start'], EDB: [0, 15, 'end']}[s.id] || [0, -9, 'middle'];
      const lab = s.stop ? `<text class="stop" x="${x + L[0]}" y="${y + L[1]}" text-anchor="${L[2]}">${s.short || s.name}</text>` : '';
      return `<circle class="s ${s.stop ? 'stop' : ''} ${s.id === selId ? 'on' : ''}" data-act="station" data-id="${s.id}" cx="${x}" cy="${y}" r="${s.stop ? 4.2 : 2.6}"><title>${s.name}</title></circle>${lab}`;
    })
    .join('');
  return `<svg class="map" viewBox="0 0 ${W} ${H}">${ctx}<path class="ln" d="${path}"/><path class="done" d="${done}"/>${st}
    <circle class="trh" cx="${tp[0]}" cy="${tp[1]}" r="10"/><circle class="tr" cx="${tp[0]}" cy="${tp[1]}" r="5"/>
    <text x="${W - 8}" y="${H - 6}" text-anchor="end" class="ctx" style="font-size:8px">north →</text></svg>`;
}
