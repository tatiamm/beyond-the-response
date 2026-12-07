import { useId } from 'react';
import { reveal } from '../../lib/presence';

/**
 * The architecture layer over the portrait, driven only by the Beneath amount `b` (0 to 1).
 * A threshold line separates appearance from mechanism; below it the lower frame darkens and one
 * numbered leader per architecture domain rises. Everything stays clear of the face.
 */
export function PresencePlate({ b, count }: { b: number; count: number }) {
  const clip = useId().replace(/:/g, '');
  const line = reveal.threshold(b);
  const numbers = reveal.numbers(b);
  const spacing = count > 1 ? 678 / (count - 1) : 0;
  return (
    <svg className="presence-plate" viewBox="0 0 1000 1250" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${clip}-line`}>
          <rect x="90" y="840" width={820 * line} height="80" />
        </clipPath>
        <linearGradient id={`${clip}-depth`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#02090b" stopOpacity="0" />
          <stop offset="0.18" stopColor="#02090b" stopOpacity="0.55" />
          <stop offset="1" stopColor="#02090b" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      {/* Mechanism field: the region below the threshold settles into shadow. */}
      <rect x="0" y="860" width="1000" height="390" fill={`url(#${clip}-depth)`} style={{ opacity: 0.85 * line }} />
      <g style={{ opacity: 0.65 * line }} clipPath={`url(#${clip}-line)`}>
        <line x1="90" x2="910" y1="880" y2="880" className="plate-threshold" />
      </g>
      <g style={{ opacity: 0.65 * line }}>
        <text x="90" y="864" className="plate-word">
          APPEARANCE
        </text>
        <text x="90" y="912" className="plate-word">
          MECHANISM
        </text>
      </g>
      {Array.from({ length: count }, (_v, i) => {
        const x = 160 + i * spacing;
        const g = reveal.leader(b, i);
        return (
          <g key={i} style={{ opacity: g }}>
            <line x1={x} x2={x} y1={1130} y2={1130 - 245 * g} className="plate-leader" />
            <circle cx={x} cy={1130} r={15} className="plate-node" />
            <text x={x} y={1136} className="plate-num" style={{ opacity: numbers }}>
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
