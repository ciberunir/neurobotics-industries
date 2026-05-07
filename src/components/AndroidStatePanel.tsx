import { type AndroidDiagnosis } from "@/lib/androidState";
import { formatDateTime } from "@/lib/androidState";
import { TrendingDown, TrendingUp, Minus, AlertTriangle, ShieldCheck, ShieldAlert } from "lucide-react";

interface Props { diag: AndroidDiagnosis; }

export function AndroidStatePanel({ diag }: Props) {
  const isDeterioro = diag.trend.startsWith("Deterioro");
  const TrendIcon = isDeterioro ? TrendingDown
                  : diag.trend === "Mejora" ? TrendingUp
                  : Minus;
  const trendColor = diag.trend === "Deterioro crítico" ? "var(--destructive)"
                  : diag.trend === "Deterioro significativo" ? "var(--magenta)"
                  : diag.trend === "Deterioro leve" ? "var(--amber)"
                  : diag.trend === "Mejora" ? "var(--lime)"
                  : "var(--foreground)";
  const StateIcon = diag.riskScore >= 8 ? ShieldAlert
                  : diag.riskScore >= 4 ? AlertTriangle
                  : ShieldCheck;

  const riskPct = (diag.riskScore / 10) * 100;

  return (
    <div className="glass-strong relative overflow-hidden rounded-2xl p-6 glow-cyan">
      <div className="absolute inset-0 grid-bg opacity-30" />
      <div
        className="absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-30 blur-3xl"
        style={{ background: diag.color }}
      />

      <div className="relative grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
        {/* Android image */}
        <div className="relative mx-auto sm:mx-0">
          <div
            className="absolute inset-0 rounded-full opacity-40 blur-2xl float"
            style={{ background: diag.color }}
          />
          <img
            src={diag.image}
            alt={`Androide en estado ${diag.state}`}
            width={220}
            height={330}
            className="relative h-56 w-auto sm:h-64 drop-shadow-2xl float"
            style={{ filter: `drop-shadow(0 0 24px ${diag.color})` }}
          />
        </div>

        {/* Info */}
        <div>
          <div className="flex items-center gap-2">
            <StateIcon className="h-4 w-4" style={{ color: diag.color }} />
            <p className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
              Estado global actual
            </p>
          </div>
          <h2 className="mt-1 text-3xl font-bold neon-text leading-tight" style={{ color: diag.color }}>
            {diag.state}
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{diag.description}</p>

          {/* Risk score */}
          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
                Puntuación de riesgo
              </span>
              <span className="font-mono text-sm tabular-nums" style={{ color: diag.color }}>
                <span className="text-2xl font-bold">{diag.riskScore}</span>
                <span className="text-muted-foreground">/10</span>
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted/40">
              <div
                className="h-full rounded-full shimmer transition-all duration-700"
                style={{
                  width: `${riskPct}%`,
                  background: `linear-gradient(90deg, var(--lime), var(--amber), var(--destructive))`,
                }}
              />
            </div>
          </div>

          {/* Meta grid */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border/50 bg-card/40 p-3">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Tendencia</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold"
                 style={{ color: trendColor }}>
                <TrendIcon className="h-4 w-4" />
                {diag.trend}
              </p>
            </div>
            <div className="rounded-xl border border-border/50 bg-card/40 p-3">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Última actualización</p>
              <p className="mt-1 font-mono text-xs tabular-nums text-foreground/90">
                {formatDateTime(diag.lastUpdate)}
              </p>
            </div>
          </div>

          {diag.alerts.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {diag.alerts.map((a) => (
                <li key={a}
                    className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                    style={{
                      borderColor: `color-mix(in oklab, ${diag.color} 50%, transparent)`,
                      color: diag.color,
                      background: `color-mix(in oklab, ${diag.color} 10%, transparent)`,
                    }}>
                  {a}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
