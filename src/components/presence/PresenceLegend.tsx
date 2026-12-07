import { components, domains, type ArchComponent } from '../../content/architecture';

/** Status groups for the legend, taken from the same component data as Inside Elyon. */
export type Bucket = 'core' | 'off' | 'isolated' | 'target' | 'finding';

export const bucketOf = (c: ArchComponent): Bucket =>
  c.status.deployment === 'core'
    ? 'core'
    : c.status.deployment === 'default-off'
      ? 'off'
      : c.status.deployment === 'isolated'
        ? 'isolated'
        : c.kind === 'proposal'
          ? 'target'
          : 'finding';

export const bucketLabel: Record<Bucket, string> = {
  core: 'in the core code path',
  off: 'off by default',
  isolated: 'isolated environment',
  target: 'design target',
  finding: 'research finding',
};

export interface LegendRow {
  id: string;
  name: string;
  counts: [Bucket, number][];
}

export const legendRows: LegendRow[] = domains.map((d) => {
  const counts = new Map<Bucket, number>();
  for (const c of components.filter((x) => x.domain === d.id)) counts.set(bucketOf(c), (counts.get(bucketOf(c)) ?? 0) + 1);
  return { id: d.id, name: d.name, counts: [...counts.entries()] };
});

function Glyph({ b }: { b: Bucket }) {
  return (
    <svg className="presence-glyph" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      {b === 'core' && <circle cx="6" cy="6" r="4" fill="#9ccaff" />}
      {(b === 'off' || b === 'isolated') && <circle cx="6" cy="6" r="3.6" fill="none" stroke="#ffb24a" strokeWidth="1.4" />}
      {b === 'target' && <path d="M6 1.5 10.5 6 6 10.5 1.5 6Z" fill="none" stroke="#8fdcff" strokeWidth="1.2" strokeDasharray="2 1.5" />}
      {b === 'finding' && <rect x="2.5" y="2.5" width="7" height="7" fill="#f2ede2" />}
    </svg>
  );
}

export function PresenceLegend({ rows }: { rows: LegendRow[] }) {
  return (
    <ol className="presence-legend-list">
      {rows.map((d, i) => (
        <li key={d.id}>
          <span className="presence-legend-num" aria-hidden="true">
            {i + 1}
          </span>
          <span className="presence-legend-name">{d.name}</span>
          <span className="presence-legend-counts">
            {d.counts.map(([b, n]) => (
              <span key={b}>
                <Glyph b={b} /> {n} {bucketLabel[b]}
              </span>
            ))}
          </span>
        </li>
      ))}
    </ol>
  );
}
