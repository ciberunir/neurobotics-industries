import { FIELD_META, type Feed } from "@/lib/thingspeak";

interface Props {
  feeds: Feed[];
}

export function HistoryChart({ feeds }: Props) {
  if (feeds.length < 2) {
    return <div className="glass rounded-2xl p-8 text-center text-sm text-muted-foreground">Esperando datos…</div>;
  }
  const w = 800,
    h = 280,
    pad = 32;
  const xs = feeds.map((_, i) => pad + (i / (feeds.length - 1)) * (w - pad * 2));

  return (
    <div className="glass-strong relative overflow-hidden rounded-2xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold neon-text">Telemetría</h2>
          <p className="text-xs text-muted-foreground">Últimas {feeds.length} lecturas · Normalizado 0–100%</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {FIELD_META.map((f) => (
            <div key={f.key} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="h-2 w-3 rounded-sm" style={{ background: f.color }} />
              {f.label}
            </div>
          ))}
        </div>
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-72 w-full">
          {/* grid */}
          {[0, 25, 50, 75, 100].map((g) => {
            const y = pad + ((100 - g) / 100) * (h - pad * 2);
            return (
              <g key={g}>
                <line x1={pad} x2={w - pad} y1={y} y2={y} stroke="oklch(0.4 0.05 280 / 0.4)" strokeDasharray="2 4" />
                <text x={4} y={y + 3} fill="oklch(0.6 0.04 260)" fontSize="9">
                  {g}
                </text>
              </g>
            );
          })}
          {FIELD_META.map((f) => {
            const pts = feeds
              .map((feed, i) => {
                const raw = parseFloat((feed as never as Record<string, string>)[f.key] ?? "");
                if (Number.isNaN(raw)) return null;
                const norm = ((raw - f.min) / (f.max - f.min)) * 100;
                const y = pad + ((100 - Math.max(0, Math.min(100, norm))) / 100) * (h - pad * 2);
                return `${xs[i].toFixed(1)},${y.toFixed(1)}`;
              })
              .filter(Boolean);
            if (pts.length < 2) return null;
            return (
              <path
                key={f.key}
                d={`M${pts.join(" L")}`}
                fill="none"
                stroke={f.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                opacity="0.9"
                style={{ filter: `drop-shadow(0 0 6px ${f.color})` }}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
