import { useId } from 'react';
import type { ReactNode } from 'react';
import type { DiagramSpec } from '../curriculum/types';
import { palette } from '../theme/palette';

const P = palette;
const INK = P.deepInk;

function Deg(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Filled angle wedge at (cx, cy) from a1 to a2 degrees (SVG coords: 0° right, 90° down). */
function wedgePath(cx: number, cy: number, r: number, a1: number, a2: number): string {
  const x1 = cx + r * Math.cos(Deg(a1));
  const y1 = cy + r * Math.sin(Deg(a1));
  const x2 = cx + r * Math.cos(Deg(a2));
  const y2 = cy + r * Math.sin(Deg(a2));
  const large = a2 - a1 > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

function midPoint(cx: number, cy: number, r: number, a1: number, a2: number): [number, number] {
  const mid = ((a1 + a2) / 2) * (Math.PI / 180);
  return [cx + r * Math.cos(mid), cy + r * Math.sin(mid)];
}

function AngleTag({ x, y, n }: { x: number; y: number; n: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={12} fill={P.badgeRed} stroke={INK} strokeWidth={3} />
      <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="central" fontFamily="Anton, sans-serif" fontSize={14} fill={P.warmPaper}>
        {n}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Transversals (X, Z, F, C)
// ---------------------------------------------------------------------------
function TransversalSvg({ shape }: { shape: 'X' | 'Z' | 'F' | 'C' }) {
  const line = (x1: number, y1: number, x2: number, y2: number) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={6} strokeLinecap="round" />
  );
  const wedges: Array<[number, number, number, number, number]> = [];
  const tags: Array<{ x: number; y: number; n: string }> = [];
  let geometry: ReactNode = null;

  if (shape === 'X') {
    geometry = (
      <>
        {line(38, 100, 282, 100)}
        {line(72, 162, 248, 38)}
      </>
    );
    wedges.push([160, 100, 44, -33.69, 0], [160, 100, 44, 146.31, 180]);
    const [x1, y1] = midPoint(160, 100, 62, -33.69, 0);
    const [x2, y2] = midPoint(160, 100, 62, 146.31, 180);
    tags.push({ x: x1, y: y1, n: '1' }, { x: x2, y: y2, n: '2' });
  } else if (shape === 'Z') {
    geometry = (
      <>
        {line(64, 58, 286, 58)}
        {line(34, 150, 256, 150)}
        {line(242, 58, 96, 150)}
      </>
    );
    wedges.push([242, 58, 42, 147.26, 180], [96, 150, 42, -32.74, 0]);
    const [x1, y1] = midPoint(242, 58, 60, 147.26, 180);
    const [x2, y2] = midPoint(96, 150, 60, -32.74, 0);
    tags.push({ x: x1, y: y1, n: '1' }, { x: x2, y: y2, n: '2' });
  } else if (shape === 'F') {
    geometry = (
      <>
        {line(72, 68, 286, 68)}
        {line(72, 152, 286, 152)}
        {line(104, 26, 104, 186)}
      </>
    );
    wedges.push([104, 68, 42, -90, 0], [104, 152, 42, -90, 0]);
    const [x1, y1] = midPoint(104, 68, 62, -90, 0);
    const [x2, y2] = midPoint(104, 152, 62, -90, 0);
    tags.push({ x: x1, y: y1, n: '1' }, { x: x2 + 4, y: y2, n: '2' });
  } else {
    geometry = (
      <>
        {line(108, 68, 286, 68)}
        {line(108, 152, 286, 152)}
        {line(82, 28, 82, 186)}
      </>
    );
    wedges.push([82, 68, 42, 0, 90], [82, 152, 42, -90, 0]);
    const [x1, y1] = midPoint(82, 68, 64, 0, 90);
    const [x2, y2] = midPoint(82, 152, 64, -90, 0);
    tags.push({ x: x1 + 2, y: y1, n: '1' }, { x: x2 + 2, y: y2, n: '2' });
  }

  return (
    <svg viewBox="0 0 320 200" className="diagram-svg" role="img" aria-label={`${shape}-shape transversal diagram with two marked angles`}>
      <rect x="10" y="12" width="300" height="176" rx="16" fill={P.moonCream} opacity="0.35" />
      {geometry}
      {wedges.map(([cx, cy, r, a1, a2], i) => (
        <path key={i} d={wedgePath(cx, cy, r, a1, a2)} fill={P.gold} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      ))}
      {tags.map((t, i) => (
        <AngleTag key={i} x={t.x} y={t.y} n={t.n} />
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Two-set Venn diagram
// ---------------------------------------------------------------------------
function Venn2Svg({ highlight }: { highlight: 'union' | 'intersection' | 'onlyA' | 'onlyB' }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipA = `venn-clip-a-${uid}`;
  const cxA = 122;
  const cxB = 198;
  const cy = 104;
  const r = 64;
  return (
    <svg viewBox="0 0 320 200" className="diagram-svg" role="img" aria-label={`Venn diagram shading ${highlight}`}>
      <defs>
        <clipPath id={clipA}>
          <circle cx={cxA} cy={cy} r={r} />
        </clipPath>
      </defs>
      <rect x="16" y="16" width="288" height="168" rx="16" fill={P.warmPaper} stroke={INK} strokeWidth={5} />
      <text x="286" y="40" textAnchor="end" fontFamily="Anton, sans-serif" fontSize="18" fill={INK} opacity="0.65">
        U
      </text>
      {highlight === 'union' && (
        <>
          <circle cx={cxA} cy={cy} r={r} fill={P.gold} />
          <circle cx={cxB} cy={cy} r={r} fill={P.gold} />
        </>
      )}
      {highlight === 'intersection' && (
        <>
          <circle cx={cxA} cy={cy} r={r} fill={P.warmPaper} />
          <circle cx={cxB} cy={cy} r={r} fill={P.warmPaper} />
          <g clipPath={`url(#${clipA})`}>
            <circle cx={cxB} cy={cy} r={r} fill={P.gold} />
          </g>
        </>
      )}
      {highlight === 'onlyA' && (
        <>
          <circle cx={cxA} cy={cy} r={r} fill={P.gold} />
          <circle cx={cxB} cy={cy} r={r} fill={P.warmPaper} />
        </>
      )}
      {highlight === 'onlyB' && (
        <>
          <circle cx={cxB} cy={cy} r={r} fill={P.gold} />
          <circle cx={cxA} cy={cy} r={r} fill={P.warmPaper} />
        </>
      )}
      <circle cx={cxA} cy={cy} r={r} fill="none" stroke={INK} strokeWidth={5} />
      <circle cx={cxB} cy={cy} r={r} fill="none" stroke={INK} strokeWidth={5} />
      <text x="58" y="52" fontFamily="Anton, sans-serif" fontSize="26" fill={INK}>
        A
      </text>
      <text x="246" y="52" fontFamily="Anton, sans-serif" fontSize="26" fill={INK}>
        B
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Regular polygon
// ---------------------------------------------------------------------------
function PolygonSvg({ sides }: { sides: number }) {
  const n = Math.max(3, Math.min(12, sides));
  const cx = 160;
  const cy = 102;
  const r = 64;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < n; i += 1) {
    const a = -90 + (360 / n) * i;
    pts.push([cx + r * Math.cos(Deg(a)), cy + r * Math.sin(Deg(a))]);
  }
  const points = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 320 200" className="diagram-svg" role="img" aria-label={`Regular polygon with ${n} sides`}>
      <ellipse cx="160" cy="176" rx="78" ry="10" fill={INK} opacity="0.14" />
      <polygon points={points} fill={P.lightAqua} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={5.5} fill={P.warmPaper} stroke={INK} strokeWidth={3} />
      ))}
      <text x="160" y="106" textAnchor="middle" dominantBaseline="central" fontFamily="Anton, sans-serif" fontSize="22" fill={INK}>
        {n} sides
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// 3D solids
// ---------------------------------------------------------------------------
function SolidSvg({ solid }: { solid: 'cube' | 'cuboid' | 'cylinder' | 'cone' | 'sphere' | 'hemisphere' }) {
  let art: ReactNode = null;
  let label = solid;
  if (solid === 'cube') {
    art = (
      <>
        <polygon points="70,72 170,72 170,172 70,172" fill={P.gold} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <polygon points="70,72 118,36 218,36 170,72" fill={P.moonCream} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <polygon points="170,72 218,36 218,136 170,172" fill={P.burntOrange} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <line x1="70" y1="172" x2="118" y2="136" stroke={INK} strokeWidth={4} strokeDasharray="7 7" strokeLinecap="round" />
        <line x1="118" y1="136" x2="218" y2="136" stroke={INK} strokeWidth={4} strokeDasharray="7 7" strokeLinecap="round" />
        <line x1="118" y1="36" x2="118" y2="136" stroke={INK} strokeWidth={4} strokeDasharray="7 7" strokeLinecap="round" />
      </>
    );
  } else if (solid === 'cuboid') {
    art = (
      <>
        <polygon points="48,92 198,92 198,170 48,170" fill={P.gold} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <polygon points="48,92 88,54 238,54 198,92" fill={P.moonCream} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <polygon points="198,92 238,54 238,132 198,170" fill={P.burntOrange} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <line x1="48" y1="170" x2="88" y2="132" stroke={INK} strokeWidth={4} strokeDasharray="7 7" strokeLinecap="round" />
        <line x1="88" y1="132" x2="238" y2="132" stroke={INK} strokeWidth={4} strokeDasharray="7 7" strokeLinecap="round" />
        <line x1="88" y1="54" x2="88" y2="132" stroke={INK} strokeWidth={4} strokeDasharray="7 7" strokeLinecap="round" />
      </>
    );
  } else if (solid === 'cylinder') {
    art = (
      <>
        <path
          d="M 90 58 L 90 146 A 70 22 0 0 0 230 146 L 230 58 Z"
          fill={P.lightAqua}
          stroke={INK}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        <ellipse cx="160" cy="58" rx="70" ry="22" fill={P.moonCream} stroke={INK} strokeWidth={5} />
        <path d="M 90 146 A 70 22 0 0 1 230 146" fill="none" stroke={INK} strokeWidth={4} strokeDasharray="7 7" />
      </>
    );
  } else if (solid === 'cone') {
    art = (
      <>
        <ellipse cx="160" cy="152" rx="72" ry="20" fill={P.moonCream} stroke={INK} strokeWidth={5} />
        <path d="M 88 152 L 160 34 L 232 152 A 72 20 0 0 1 88 152 Z" fill={P.gold} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M 160 34 L 160 152" stroke={INK} strokeWidth={4} strokeDasharray="7 7" strokeLinecap="round" />
      </>
    );
  } else if (solid === 'sphere') {
    art = (
      <>
        <circle cx="160" cy="102" r="70" fill={P.lightAqua} stroke={INK} strokeWidth={5} />
        <ellipse cx="160" cy="102" rx="70" ry="24" fill="none" stroke={INK} strokeWidth={4} strokeDasharray="7 7" />
        <path d="M 118 70 Q 132 54 154 50" fill="none" stroke={P.warmPaper} strokeWidth={8} strokeLinecap="round" opacity="0.85" />
        <circle cx="196" cy="132" r="10" fill={P.gold} stroke={INK} strokeWidth={4} />
      </>
    );
  } else {
    art = (
      <>
        <path d="M 88 84 A 72 68 0 0 0 232 84 Z" fill={P.gold} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <ellipse cx="160" cy="84" rx="72" ry="20" fill={P.moonCream} stroke={INK} strokeWidth={5} />
        <path d="M 88 84 A 72 20 0 0 1 232 84" fill="none" stroke={INK} strokeWidth={4} strokeDasharray="7 7" />
      </>
    );
  }
  return (
    <svg viewBox="0 0 320 200" className="diagram-svg" role="img" aria-label={`3D ${label} diagram`}>
      <ellipse cx="160" cy="180" rx="92" ry="10" fill={INK} opacity="0.14" />
      {art}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Dice
// ---------------------------------------------------------------------------
const PIP_PATTERNS: Record<number, Array<[number, number]>> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

function DiceSvg({ values }: { values: number[] }) {
  const dice = values.length > 0 ? values.slice(0, 2) : [1];
  const size = 92;
  const gap = 26;
  const totalW = dice.length * size + (dice.length - 1) * gap;
  const startX = (320 - totalW) / 2;
  const y = 54;
  return (
    <svg viewBox="0 0 320 200" className="diagram-svg" role="img" aria-label={`Dice showing ${dice.join(' and ')}`}>
      {dice.map((v, idx) => {
        const x = startX + idx * (size + gap);
        const cx = x + size / 2;
        const cy = y + size / 2;
        const value = Math.max(1, Math.min(6, Math.round(v)));
        const pips = PIP_PATTERNS[value] ?? [];
        return (
          <g key={idx}>
            <rect x={x + 5} y={y + 6} width={size} height={size} rx={18} fill={INK} />
            <rect x={x} y={y} width={size} height={size} rx={18} fill={P.warmPaper} stroke={INK} strokeWidth={5} />
            {pips.map(([dx, dy], pi) => (
              <circle key={pi} cx={cx + dx * 25} cy={cy + dy * 25} r={8} fill={value === 1 ? P.badgeRed : INK} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Playing card
// ---------------------------------------------------------------------------
function SuitGlyph({ suit, x, y, scale, color }: { suit: 'hearts' | 'spades' | 'diamonds' | 'clubs'; x: number; y: number; scale: number; color: string }) {
  let shape: ReactNode;
  if (suit === 'hearts') {
    shape = (
      <path
        d="M0,14 C-12,2 -32,10 -24,26 C-18,38 -5,46 0,54 C5,46 18,38 24,26 C32,10 12,2 0,14 Z"
        fill={color}
        stroke={INK}
        strokeWidth={3.4 / scale}
        strokeLinejoin="round"
      />
    );
  } else if (suit === 'diamonds') {
    shape = (
      <path
        d="M0,-26 L22,0 L0,26 L-22,0 Z"
        fill={color}
        stroke={INK}
        strokeWidth={3.4 / scale}
        strokeLinejoin="round"
      />
    );
  } else if (suit === 'spades') {
    shape = (
      <path
        d="M0,-30 C10,-16 28,-6 22,8 C18,18 6,18 0,10 C-6,18 -18,18 -22,8 C-28,-6 -10,-16 0,-30 Z M0,4 C-5,14 -8,20 -12,28 L12,28 C8,20 5,14 0,4 Z"
        fill={color}
        stroke={INK}
        strokeWidth={3.4 / scale}
        strokeLinejoin="round"
      />
    );
  } else {
    shape = (
      <>
        <circle cx="0" cy="-16" r="11" fill={color} stroke={INK} strokeWidth={3.4 / scale} />
        <circle cx="-14" cy="4" r="11" fill={color} stroke={INK} strokeWidth={3.4 / scale} />
        <circle cx="14" cy="4" r="11" fill={color} stroke={INK} strokeWidth={3.4 / scale} />
        <path d="M0,4 C-5,14 -8,20 -12,28 L12,28 C8,20 5,14 0,4 Z" fill={color} stroke={INK} strokeWidth={3.4 / scale} strokeLinejoin="round" />
      </>
    );
  }
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>{shape}</g>;
}

function PlayingCardSvg({ rank, suit }: { rank: string; suit: 'hearts' | 'spades' | 'diamonds' | 'clubs' }) {
  const red = suit === 'hearts' || suit === 'diamonds';
  const suitColor = red ? P.badgeRed : P.deepInk;
  return (
    <svg viewBox="0 0 320 200" className="diagram-svg" role="img" aria-label={`${rank} of ${suit} playing card`}>
      <g transform="rotate(-3 160 100)">
        <rect x="109" y="22" width="112" height="162" rx="14" fill={INK} />
        <rect x="104" y="16" width="112" height="162" rx="14" fill={P.warmPaper} stroke={INK} strokeWidth={5} />
        <rect x="114" y="26" width="92" height="142" rx="8" fill="none" stroke={INK} strokeWidth={2} strokeDasharray="5 6" opacity="0.35" />
        <text x="122" y="54" fontFamily="Anton, sans-serif" fontSize="32" fill={suitColor} stroke={INK} strokeWidth="0.8">
          {rank}
        </text>
        <SuitGlyph suit={suit} x={132} y={70} scale={0.52} color={suitColor} />
        <SuitGlyph suit={suit} x={160} y={104} scale={1.15} color={suitColor} />
        <g transform="rotate(180 192 150)">
          <text x="192" y="156" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="22" fill={suitColor}>
            {rank}
          </text>
        </g>
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Coordinate quadrant
// ---------------------------------------------------------------------------
function QuadrantSvg({ x, y }: { x: number; y: number }) {
  const left = 26;
  const top = 20;
  const w = 268;
  const right = left + w;
  const bottom = 180;
  const ox = 160;
  const oy = 100;
  const px = Math.max(left + 24, Math.min(right - 24, ox + x * 18));
  const py = Math.max(top + 24, Math.min(bottom - 24, oy - y * 10));
  const gridLines: ReactNode[] = [];
  for (let gx = left + 30; gx < right; gx += 30) {
    if (gx !== ox) gridLines.push(<line key={`vx${gx}`} x1={gx} y1={top} x2={gx} y2={bottom} stroke={INK} strokeWidth="1.4" opacity="0.16" />);
  }
  for (let gy = top + 26; gy < bottom; gy += 26) {
    if (gy !== oy) gridLines.push(<line key={`hy${gy}`} x1={left} y1={gy} x2={right} y2={gy} stroke={INK} strokeWidth="1.4" opacity="0.16" />);
  }
  return (
    <svg viewBox="0 0 320 200" className="diagram-svg" role="img" aria-label={`Point (${x}, ${y}) plotted on a coordinate plane`}>
      <rect x={left} y={top} width={w} height={bottom - top} rx="12" fill={P.warmPaper} stroke={INK} strokeWidth={5} />
      {gridLines}
      <line x1={left + 8} y1={oy} x2={right - 8} y2={oy} stroke={INK} strokeWidth="3.4" />
      <line x1={ox} y1={bottom - 8} x2={ox} y2={top + 10} stroke={INK} strokeWidth="3.4" />
      <polygon points={`${right - 8},${oy} ${right - 20},${oy - 7} ${right - 20},${oy + 7}`} fill={INK} />
      <polygon points={`${ox},${top + 8} ${ox - 7},${top + 20} ${ox + 7},${top + 20}`} fill={INK} />
      <text x={right - 14} y={top + 24} textAnchor="end" fontFamily="Anton, sans-serif" fontSize="16" fill={INK} opacity="0.5">
        I
      </text>
      <text x={left + 14} y={top + 24} fontFamily="Anton, sans-serif" fontSize="16" fill={INK} opacity="0.5">
        II
      </text>
      <text x={left + 14} y={bottom - 12} fontFamily="Anton, sans-serif" fontSize="16" fill={INK} opacity="0.5">
        III
      </text>
      <text x={right - 14} y={bottom - 12} textAnchor="end" fontFamily="Anton, sans-serif" fontSize="16" fill={INK} opacity="0.5">
        IV
      </text>
      <circle cx={px} cy={py} r={9} fill={P.badgeRed} stroke={INK} strokeWidth={3.5} />
      <text
        x={px >= ox ? px - 14 : px + 14}
        y={Math.max(top + 18, Math.min(bottom - 14, py + (py <= oy ? -18 : 18)))}
        textAnchor={px >= ox ? 'end' : 'start'}
        fontFamily="Nunito, sans-serif"
        fontWeight="800"
        fontSize="16"
        fill={P.deepInk}
        stroke={P.warmPaper}
        strokeWidth="4"
        paintOrder="stroke"
      >
        ({x}, {y})
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Angle
// ---------------------------------------------------------------------------
function AngleSvg({ degrees }: { degrees: number }) {
  const vx = 88;
  const vy = 156;
  const deg = ((degrees % 360) + 360) % 360;
  const theta = deg === 0 ? 360 : deg;
  const rad = Deg(-theta);
  // Longest ray length that still ends inside the pale paper panel.
  const rayLength = (angleDeg: number): number => {
    const c = Math.cos(Deg(angleDeg));
    const sn = Math.sin(Deg(angleDeg));
    let t = 176;
    if (c < -1e-6) t = Math.min(t, (vx - 26) / -c);
    if (c > 1e-6) t = Math.min(t, (294 - vx) / c);
    if (sn < -1e-6) t = Math.min(t, (vy - 28) / -sn);
    return Math.max(34, t);
  };
  const baseR = rayLength(0);
  const R = rayLength(-theta);
  const ex = vx + R * Math.cos(rad);
  const ey = vy + R * Math.sin(rad);
  const arcR = 48;
  const ax = vx + arcR * Math.cos(rad);
  const ay = vy + arcR * Math.sin(rad);
  const large = theta > 180 ? 1 : 0;
  const arcPath =
    deg === 360
      ? `M ${vx + arcR} ${vy} A ${arcR} ${arcR} 0 1 0 ${vx - arcR} ${vy} A ${arcR} ${arcR} 0 1 0 ${vx + arcR} ${vy} Z`
      : `M ${vx + arcR} ${vy} L ${vx} ${vy} L ${ax} ${ay} A ${arcR} ${arcR} 0 ${large} 0 ${vx + arcR} ${vy} Z`;

  const labelAngle = theta === 360 ? 35 : theta / 2;
  const labelR = 86;
  const lxRaw = vx + labelR * Math.cos(Deg(-labelAngle));
  const lyRaw = vy + labelR * Math.sin(Deg(-labelAngle));
  const lx = Math.max(46, Math.min(276, lxRaw));
  const ly = Math.max(34, Math.min(176, lyRaw));

  return (
    <svg viewBox="0 0 320 200" className="diagram-svg" role="img" aria-label={`Angle of ${degrees} degrees`}>
      <rect x="10" y="12" width="300" height="176" rx="16" fill={P.moonCream} opacity="0.35" />
      {deg === 360 ? (
        <>
          <circle cx={vx} cy={vy} r={38} fill={P.gold} stroke={INK} strokeWidth={4} />
          <circle cx={vx} cy={vy} r={7} fill={P.deepInk} />
        </>
      ) : (
        <>
          <circle cx={vx} cy={vy} r={7} fill={P.deepInk} />
          <line x1={vx} y1={vy} x2={vx + baseR} y2={vy} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <line x1={vx} y1={vy} x2={ex} y2={ey} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <path d={arcPath} fill={P.gold} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </>
      )}
      <g>
        <rect x={lx - 32} y={ly - 16} width="64" height="32" rx="9" fill={P.warmPaper} stroke={INK} strokeWidth={3.5} />
        <text x={lx} y={ly + 1} textAnchor="middle" dominantBaseline="central" fontFamily="Anton, sans-serif" fontSize="20" fill={INK}>
          {degrees}°
        </text>
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------
export function Diagram({ spec }: { spec: DiagramSpec }) {
  switch (spec.kind) {
    case 'transversal':
      return <TransversalSvg shape={spec.shape} />;
    case 'venn2':
      return <Venn2Svg highlight={spec.highlight} />;
    case 'polygon':
      return <PolygonSvg sides={spec.sides} />;
    case 'solid':
      return <SolidSvg solid={spec.solid} />;
    case 'rightTriangle':
      return (
        <svg viewBox="0 0 320 200" className="diagram-svg" role="img" aria-label="Right triangle">
          <polygon points="70,160 240,160 70,50" fill={P.lightAqua} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <polyline points="70,142 88,142 88,160" fill="none" stroke={INK} strokeWidth={4} />
          <text x="155" y="182" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="18" fill={INK}>{spec.legs[0]}</text>
          <text x="46" y="108" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="18" fill={INK}>{spec.legs[1]}</text>
          <text x="178" y="92" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="18" fill={INK}>{spec.hypotenuse}</text>
        </svg>
      );
    case 'dice':
      return <DiceSvg values={spec.values} />;
    case 'playingCard':
      return <PlayingCardSvg rank={spec.rank} suit={spec.suit} />;
    case 'quadrant':
      return <QuadrantSvg x={spec.x} y={spec.y} />;
    case 'angle':
      return <AngleSvg degrees={spec.degrees} />;
    default:
      return null;
  }
}
