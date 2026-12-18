// Stylised Melbourne map (inline SVG, no tiles or map libraries) with sample vehicle positions.
// Equirectangular projection of lat/lng over a fixed bounding box. Positions are SAMPLE data only.
import { PLACES } from '../../../data/seed';
import { gpsStatus } from '../../../services/fleet';
import { GPS_STATUS_META } from '../../../data/constants';
import { formatTime } from '../../../utils/time';
import { placeShort } from './shared';

export const BOUNDS = { latTop: -37.64, latBottom: -37.95, lngLeft: 144.8, lngRight: 145.08 };
const W = 600;
const H = Math.round((W * (BOUNDS.latTop - BOUNDS.latBottom)) / (BOUNDS.lngRight - BOUNDS.lngLeft)); // ≈ 664

export const project = (lat, lng) => ({
  x: ((lng - BOUNDS.lngLeft) / (BOUNDS.lngRight - BOUNDS.lngLeft)) * W,
  y: ((BOUNDS.latTop - lat) / (BOUNDS.latTop - BOUNDS.latBottom)) * H,
});
const inBounds = (lat, lng) => lat <= BOUNDS.latTop && lat >= BOUNDS.latBottom && lng >= BOUNDS.lngLeft && lng <= BOUNDS.lngRight;
const path = (pts, close) => pts.map(([lng, lat], i) => { const p = project(lat, lng); return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join(' ') + (close ? ' Z' : '');

// Port Phillip Bay (northern shore, stylised) — [lng, lat]
const BAY = [
  [144.8, -37.874], [144.83, -37.871], [144.86, -37.866], [144.885, -37.862], [144.905, -37.868], [144.912, -37.856],
  [144.908, -37.842], [144.92, -37.838], [144.935, -37.846], [144.955, -37.856], [144.972, -37.866], [144.982, -37.88],
  [144.99, -37.9], [144.995, -37.918], [145.003, -37.935], [145.008, -37.95], [144.8, -37.95],
];
const YARRA = [
  [144.905, -37.838], [144.918, -37.83], [144.935, -37.824], [144.948, -37.8215], [144.962, -37.8195], [144.975, -37.821],
  [144.985, -37.826], [144.993, -37.833], [145.003, -37.836], [145.015, -37.829], [145.022, -37.817], [145.03, -37.806],
  [145.042, -37.799], [145.058, -37.791], [145.08, -37.782],
];
const MARIBYRNONG = [[144.918, -37.83], [144.905, -37.815], [144.895, -37.795], [144.88, -37.775], [144.86, -37.76], [144.835, -37.745]];
const ROADS = [
  // Tullamarine Fwy (airport ↔ city)
  [[144.845, -37.678], [144.87, -37.7], [144.895, -37.732], [144.92, -37.763], [144.94, -37.788], [144.952, -37.805]],
  // Monash Fwy (south-east)
  [[144.968, -37.828], [144.99, -37.838], [145.02, -37.848], [145.05, -37.86], [145.08, -37.872]],
  // West Gate Fwy (west)
  [[144.955, -37.826], [144.93, -37.83], [144.9, -37.834], [144.86, -37.84], [144.8, -37.848]],
  // Eastern Fwy
  [[144.985, -37.795], [145.01, -37.79], [145.04, -37.787], [145.08, -37.79]],
];
const CBD = { lat1: -37.8075, lat2: -37.8205, lng1: 144.951, lng2: 144.973 };
const LABEL_KEYS = ['docklands', 'stkilda', 'richmond', 'southyarra', 'toorak', 'carlton', 'fitzroy', 'brighton', 'hawthorn', 'essendon', 'portmelb'];

const STATUS_CLASS = { reporting: 'is-reporting', stale: 'is-stale', offline: 'is-offline' };

/**
 * <FleetMap vehicles now selectedId onSelect compact />
 * Markers are real <button>s overlaid on the SVG so they are keyboard focusable.
 */
export default function FleetMap({ vehicles, now, selectedId, onSelect, compact, label = 'Sample fleet map of Melbourne' }) {
  const placed = vehicles.filter((v) => v.gps && typeof v.gps.lat === 'number' && inBounds(v.gps.lat, v.gps.lng));
  const selected = placed.find((v) => v.id === selectedId);
  const trail = selected?.gps?.history?.filter((p) => inBounds(p.lat, p.lng)) || [];
  const c1 = project(CBD.lat1, CBD.lng1);
  const c2 = project(CBD.lat2, CBD.lng2);
  const airport = project(PLACES.airport.lat, PLACES.airport.lng);

  return (
    <div className={`fm${compact ? ' fm-compact' : ''}`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="fm-svg" role="img" aria-label={`${label}. Stylised illustration, not to scale; vehicle positions are sample data.`}>
        <defs>
          <pattern id="fm-grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M30 0H0V30" fill="none" stroke="#e3ddd1" strokeWidth="0.6" />
          </pattern>
          <linearGradient id="fm-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c9d6e2" />
            <stop offset="1" stopColor="#b5c6d6" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="#f3efe7" />
        <rect width={W} height={H} fill="url(#fm-grid)" />
        <path d={path(BAY, true)} fill="url(#fm-water)" stroke="#9fb3c7" strokeWidth="1.2" />
        <text {...(() => { const p = project(-37.918, 144.87); return { x: p.x, y: p.y }; })()} className="fm-water-label" textAnchor="middle">Port Phillip Bay</text>
        {ROADS.map((r, i) => <path key={i} d={path(r)} fill="none" stroke="#d9cfbd" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />)}
        <path d={path(MARIBYRNONG)} fill="none" stroke="#9fb3c7" strokeWidth="2" strokeLinecap="round" />
        <path d={path(YARRA)} fill="none" stroke="#8fa8c0" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        {!compact && (() => { const p = project(-37.8285, 145.012); return <text x={p.x} y={p.y + 12} className="fm-river-label">Yarra River</text>; })()}
        {/* CBD grid block */}
        <g aria-hidden="true">
          <rect x={c1.x} y={c1.y} width={c2.x - c1.x} height={c2.y - c1.y} fill="#e6dccb" stroke="#c9b991" strokeWidth="1" rx="1.5" />
          {[1, 2, 3, 4].map((i) => <line key={`v${i}`} x1={c1.x + ((c2.x - c1.x) * i) / 5} x2={c1.x + ((c2.x - c1.x) * i) / 5} y1={c1.y} y2={c2.y} stroke="#cfc0a0" strokeWidth="0.6" />)}
          {[1, 2].map((i) => <line key={`h${i}`} x1={c1.x} x2={c2.x} y1={c1.y + ((c2.y - c1.y) * i) / 3} y2={c1.y + ((c2.y - c1.y) * i) / 3} stroke="#cfc0a0" strokeWidth="0.6" />)}
          <text x={(c1.x + c2.x) / 2} y={c1.y - 6} textAnchor="middle" className="fm-cbd-label">Melbourne CBD</text>
        </g>
        {/* Airport */}
        <g aria-hidden="true">
          <circle cx={airport.x} cy={airport.y} r="13" fill="#fff" stroke="#9f8048" strokeWidth="1.4" />
          <path d={`M${airport.x - 6} ${airport.y + 1} L${airport.x + 6} ${airport.y - 3} L${airport.x + 6} ${airport.y - 1} L${airport.x + 1} ${airport.y + 1} L${airport.x + 2} ${airport.y + 6} L${airport.x} ${airport.y + 6} L${airport.x - 2} ${airport.y + 2} L${airport.x - 6} ${airport.y + 3} Z`} fill="#8a6d3b" />
          <text x={airport.x + 18} y={airport.y + 4} className="fm-place-label strong">Melbourne Airport</text>
        </g>
        {/* Suburb labels */}
        {!compact && LABEL_KEYS.map((k) => {
          const p = project(PLACES[k].lat, PLACES[k].lng);
          return (
            <g key={k} aria-hidden="true">
              <circle cx={p.x} cy={p.y} r="2" fill="#8b92a0" />
              <text x={p.x + 5} y={p.y - 4} className="fm-place-label">{placeShort(PLACES[k])}</text>
            </g>
          );
        })}
        {/* Selected vehicle sample history */}
        {trail.length > 1 && (
          <g aria-hidden="true">
            <polyline points={trail.map((p) => { const q = project(p.lat, p.lng); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(' ')}
              fill="none" stroke="#b8975a" strokeWidth="3" strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round" />
            {trail.map((p, i) => {
              const q = project(p.lat, p.lng);
              return (
                <g key={i}>
                  <circle cx={q.x} cy={q.y} r="3.4" fill="#fff" stroke="#8a6d3b" strokeWidth="1.5" />
                  {!compact && i < trail.length - 1 && <text x={q.x + 6} y={q.y + 12} className="fm-trail-label">{formatTime(p.at)}</text>}
                </g>
              );
            })}
          </g>
        )}
        <text x={W - 8} y={H - 8} textAnchor="end" className="fm-credit">Stylised · not to scale · sample positions</text>
      </svg>

      <div className="fm-markers">
        {placed.map((v) => {
          const st = gpsStatus(v, now);
          const p = project(v.gps.lat, v.gps.lng);
          const isSel = v.id === selectedId;
          return (
            <button
              key={v.id}
              type="button"
              className={`fm-marker ${STATUS_CLASS[st] || ''}${isSel ? ' is-selected' : ''}`}
              style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
              aria-label={`${v.registration} — ${GPS_STATUS_META[st]?.label || st}. Last sample position ${formatTime(v.gps.lastReportedAt)}. Show details`}
              aria-pressed={onSelect ? isSel : undefined}
              onClick={() => onSelect?.(v.id)}
              tabIndex={onSelect ? 0 : -1}
            >
              <span className="fm-dot" aria-hidden="true" />
              <span className="fm-tag" aria-hidden="true">{v.registration}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MapLegend() {
  return (
    <ul className="fm-legend" aria-label="Map legend">
      <li><span className="fm-key is-reporting" aria-hidden="true" /> Reporting (sample) — under 15 min</li>
      <li><span className="fm-key is-stale" aria-hidden="true" /> Stale (sample) — 15 min to 24 h</li>
      <li><span className="fm-key is-offline" aria-hidden="true" /> Offline (sample) — over 24 h</li>
      <li><span className="fm-key-line" aria-hidden="true" /> Sample location history</li>
    </ul>
  );
}
