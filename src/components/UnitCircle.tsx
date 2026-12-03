/** Interactive unit circle: drag the point (mouse or touch) or use the slider. */
import { useRef, useState } from 'preact/hooks';
import { lv } from '../i18n/lv';

const R = 100;

/** Exact sine of a reference angle in [0, 90]. */
const EXACT_SIN: Record<number, string> = { 0: '0', 30: '1/2', 45: '√2/2', 60: '√3/2', 90: '1' };

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** Reference angle (distance to the x axis) for deg in [0, 360]. */
export function referenceAngle(deg: number): number {
  const d = ((deg % 360) + 360) % 360;
  if (d <= 90) return d;
  if (d <= 180) return 180 - d;
  if (d <= 270) return d - 180;
  return 360 - d;
}

export function quadrant(deg: number): string {
  const d = ((deg % 360) + 360) % 360;
  if (d % 90 === 0) return lv.quadrant.axis;
  return ['I', 'II', 'III', 'IV'][Math.floor(d / 90)];
}

function formatDecimal(v: number): string {
  const s = (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3).replace('.', ',');
  return s.replace('-', '−');
}

/** Exact value string for special angles (multiples of 30° and 45°), else null. */
export function exactValue(fn: 'sin' | 'cos', deg: number): string | null {
  const d = ((deg % 360) + 360) % 360;
  if (d % 30 !== 0 && d % 45 !== 0) return null;
  const ref = referenceAngle(d);
  const abs = fn === 'sin' ? EXACT_SIN[ref] : EXACT_SIN[90 - ref];
  if (abs === undefined) return null;
  if (abs === '0') return '0';
  const rad = (d * Math.PI) / 180;
  const sign = (fn === 'sin' ? Math.sin(rad) : Math.cos(rad)) < 0 ? '−' : '';
  return sign + abs;
}

export function radians(deg: number): string {
  if (deg % 15 !== 0) return `${formatDecimal((deg * Math.PI) / 180)} rad`;
  if (deg === 0) return '0';
  const g = gcd(deg, 180);
  const num = deg / g;
  const den = 180 / g;
  const top = num === 1 ? 'π' : `${num}π`;
  return den === 1 ? top : `${top}/${den}`;
}

export default function UnitCircle() {
  const [deg, setDeg] = useState(30);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const px = R * cos;
  const py = -R * sin;

  const setFromPointer = (e: PointerEvent) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    if (Math.hypot(pt.x, pt.y) < 5) return;
    let a = (Math.atan2(-pt.y, pt.x) * 180) / Math.PI;
    if (a < 0) a += 360;
    let rounded = Math.round(a);
    const snap = Math.round(a / 15) * 15;
    if (Math.abs(a - snap) <= 3) rounded = snap;
    setDeg(rounded % 360);
  };

  const exactCos = exactValue('cos', deg);
  const exactSin = exactValue('sin', deg);
  const cosText = exactCos ?? formatDecimal(cos);
  const sinText = exactSin ?? formatDecimal(sin);
  const showApproxCos = exactCos !== null && /√/.test(exactCos);
  const showApproxSin = exactSin !== null && /√/.test(exactSin);

  const arcR = 24;
  const arcEnd = { x: arcR * cos, y: -arcR * sin };
  const largeArc = deg > 180 ? 1 : 0;

  return (
    <figure class="unit-circle">
      <svg
        ref={svgRef}
        viewBox="-135 -135 270 270"
        role="img"
        aria-label={lv.unitCircle.svgLabel(deg, cosText, sinText)}
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as Element).setPointerCapture(e.pointerId);
          setFromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && setFromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <line class="uc-axis" x1={-125} y1={0} x2={125} y2={0} />
        <line class="uc-axis" x1={0} y1={-125} x2={0} y2={125} />
        <text class="uc-label" x={118} y={-6} font-size="11">x</text>
        <text class="uc-label" x={6} y={-118} font-size="11">y</text>
        <text class="uc-label" x={R + 3} y={13} font-size="10">1</text>
        <text class="uc-label" x={4} y={-R - 4} font-size="10">1</text>
        <circle class="uc-circle" cx={0} cy={0} r={R} />
        {deg !== 0 && (
          <path
            d={`M ${arcR} 0 A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEnd.x} ${arcEnd.y}`}
            class="uc-arc"
          />
        )}
        <line class="uc-radius" x1={0} y1={0} x2={px} y2={py} />
        <line class="uc-cos" x1={0} y1={0} x2={px} y2={0} />
        <line class="uc-sin" x1={px} y1={0} x2={px} y2={py} />
        <text class="uc-cos-label" x={px / 2} y={sin >= 0 ? 14 : -6} font-size="10" text-anchor="middle">
          cos α
        </text>
        <text class="uc-sin-label" x={px + (cos >= 0 ? 4 : -4)} y={py / 2} font-size="10" text-anchor={cos >= 0 ? 'start' : 'end'}>
          sin α
        </text>
        <circle class="uc-hit" cx={px} cy={py} r={14} />
        <circle class="uc-point" cx={px} cy={py} r={7} />
      </svg>
      <figcaption>
        <label class="uc-slider">
          <span>{lv.unitCircle.slider}</span>
          <input
            type="range"
            min={0}
            max={360}
            step={15}
            value={deg}
            aria-valuetext={`${deg}°, cos ${cosText}, sin ${sinText}, ${lv.quadrant.label.toLowerCase()} ${quadrant(deg)}`}
            onInput={(e) => setDeg(Number((e.target as HTMLInputElement).value))}
          />
        </label>
        <dl class="uc-readout">
          <div>
            <dt>α</dt>
            <dd>
              {deg}° = {radians(deg)}
            </dd>
          </div>
          <div>
            <dt class="uc-cos-label">cos α (x)</dt>
            <dd>
              {cosText}
              {showApproxCos && <span class="muted"> ≈ {formatDecimal(cos)}</span>}
            </dd>
          </div>
          <div>
            <dt class="uc-sin-label">sin α (y)</dt>
            <dd>
              {sinText}
              {showApproxSin && <span class="muted"> ≈ {formatDecimal(sin)}</span>}
            </dd>
          </div>
          <div>
            <dt>{lv.quadrant.label}</dt>
            <dd>{quadrant(deg)}</dd>
          </div>
        </dl>
        <p class="muted small">{lv.unitCircle.help}</p>
      </figcaption>
    </figure>
  );
}
