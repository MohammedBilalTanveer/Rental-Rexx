// Abstract, stylised Melbourne coverage graphic (not a real map). Sample coverage only.
import { PLACES } from '../../data/seed';

export const COVERAGE_AREAS = [
  { key: 'cbd', name: 'Melbourne CBD', label: true },
  { key: 'southbank', name: 'Southbank' },
  { key: 'docklands', name: 'Docklands', label: true },
  { key: 'carlton', name: 'Carlton' },
  { key: 'fitzroy', name: 'Fitzroy', label: true },
  { key: 'richmond', name: 'Richmond' },
  { key: 'southyarra', name: 'South Yarra', label: true },
  { key: 'toorak', name: 'Toorak' },
  { key: 'hawthorn', name: 'Hawthorn', label: true },
  { key: 'stkilda', name: 'St Kilda', label: true },
  { key: 'portmelb', name: 'Port Melbourne', label: true },
  { key: 'brighton', name: 'Brighton', label: true },
  { key: 'essendon', name: 'Essendon Fields', label: true },
  { key: 'airport', name: 'Melbourne Airport', label: true },
];

const W = 400;
const H = 440;
const project = ({ lat, lng }) => ({
  x: ((lng - 144.8) / 0.28) * W,
  y: ((-37.64 - lat) / 0.3) * H,
});

const LABEL_SIDE = { docklands: 'start-left', portmelb: 'start-left', airport: 'right', essendon: 'right' };

export function CoverageMap() {
  const cbd = project(PLACES.cbd);
  return (
    <figure className="pub-map">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="cov-map-title cov-map-desc">
        <title id="cov-map-title">Stylised Melbourne coverage graphic</title>
        <desc id="cov-map-desc">
          An abstract illustration showing sample service areas around the Melbourne CBD, inner suburbs, the bayside and
          Melbourne Airport. Not to scale; sample coverage to be confirmed.
        </desc>
        <defs>
          <pattern id="cov-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="rgba(201,173,120,0.08)" strokeWidth="1" />
          </pattern>
          <radialGradient id="cov-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#b8975a" stopOpacity="0.28" />
            <stop offset="1" stopColor="#b8975a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="#0e1726" />
        <rect width={W} height={H} fill="url(#cov-grid)" />
        {/* Port Phillip (abstract) */}
        <path d="M0 352 C60 336 110 318 150 318 C170 306 180 300 190 302 C215 306 245 314 258 328 C270 345 280 370 288 395 L302 440 L0 440 Z" fill="#152136" stroke="rgba(201,173,120,0.35)" strokeWidth="1" />
        <text x="70" y="410" className="pub-map-water">Port Phillip</text>
        {/* Yarra (abstract) */}
        <path d="M400 236 C362 248 332 272 302 262 S258 270 238 264 S206 262 196 276 S182 296 176 306" fill="none" stroke="rgba(201,173,120,0.4)" strokeWidth="2" strokeLinecap="round" />
        {/* Coverage rings */}
        <circle cx={cbd.x} cy={cbd.y} r="120" fill="url(#cov-glow)" />
        <circle cx={cbd.x} cy={cbd.y} r="70" fill="none" stroke="rgba(201,173,120,0.45)" strokeDasharray="3 5" />
        <circle cx={cbd.x} cy={cbd.y} r="140" fill="none" stroke="rgba(201,173,120,0.25)" strokeDasharray="3 6" />
        {/* Airport corridor */}
        <path d={`M${cbd.x} ${cbd.y} Q 150 170 ${project(PLACES.airport).x} ${project(PLACES.airport).y}`} fill="none" stroke="#c9ad78" strokeWidth="1.5" strokeDasharray="6 5" opacity="0.8" />
        {COVERAGE_AREAS.map((a) => {
          const p = project(PLACES[a.key]);
          const main = a.key === 'cbd' || a.key === 'airport';
          const side = LABEL_SIDE[a.key];
          const left = side === 'start-left';
          return (
            <g key={a.key}>
              {main && <circle cx={p.x} cy={p.y} r="10" fill="none" stroke="#c9ad78" strokeOpacity="0.6" />}
              <circle cx={p.x} cy={p.y} r={main ? 5 : 3.5} fill={main ? '#e6d7b8' : '#b8975a'} />
              {a.label && (
                <text
                  x={left ? p.x - 9 : p.x + 9}
                  y={p.y + 4}
                  textAnchor={left ? 'end' : 'start'}
                  className={main ? 'pub-map-label is-main' : 'pub-map-label'}
                >
                  {a.name}
                </text>
              )}
            </g>
          );
        })}
        <g transform="translate(362 34)" aria-hidden="true">
          <path d="M0 -14 L5 4 L0 0 L-5 4 Z" fill="#c9ad78" />
          <text x="0" y="18" textAnchor="middle" className="pub-map-label">N</text>
        </g>
      </svg>
      <figcaption>
        <span className="pub-map-badge">Sample coverage, to be confirmed</span>
        Abstract illustration — not to scale and not live tracking.
      </figcaption>
    </figure>
  );
}
