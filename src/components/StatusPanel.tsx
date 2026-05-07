import { useEffect, useMemo } from "react";
import { FIELD_META, type Feed } from "@/lib/thingspeak";
import { ShieldCheck, AlertTriangle, ShieldAlert } from "lucide-react";

interface Props { latest: Feed | null; }

export function StatusPanel({ latest }: Props) {
  const status = useMemo(() => {
    if (!latest) return { level: "idle", label: "Sin datos", color: "var(--muted-foreground)", Icon: ShieldCheck, alerts: [] as string[] };
    const alerts: string[] = [];
    const cog = parseFloat(latest.field1 ?? "");
    const coh = parseFloat(latest.field2 ?? "");
    const emo = parseFloat(latest.field3 ?? "");
    const lat = parseFloat(latest.field4 ?? "");
    const en = parseFloat(latest.field5 ?? "");
    if (cog > 85) alerts.push("Carga cognitiva crítica");
    if (coh < 50) alerts.push("Coherencia degradada");
    if (emo > 80) alerts.push("Pico emocional");
    if (lat > 300) alerts.push("Latencia elevada");
    if (en > 80) alerts.push("Consumo excesivo");
    if (alerts.length >= 2) return { level: "critical", label: "Inestabilidad", color: "var(--destructive)", Icon: ShieldAlert, alerts };
    if (alerts.length === 1) return { level: "warn", label: "Atención", color: "var(--amber)", Icon: AlertTriangle, alerts };
    return { level: "ok", label: "Estable", color: "var(--lime)", Icon: ShieldCheck, alerts };
  }, [latest]);

  const Icon = status.Icon;

  return (
    <div className="glass-strong relative overflow-hidden rounded-2xl p-6 glow-cyan">
      <div className="absolute inset-0 grid-bg opacity-30" />
      <div className="relative">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl"
                 style={{ background: `color-mix(in oklab, ${status.color} 20%, transparent)`, color: status.color }}>
              <Icon className="h-8 w-8" />
            </div>
            <span className="pulse-ring absolute inset-0 rounded-2xl" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">Estado del núcleo afectivo</p>
            <h2 className="text-2xl font-bold neon-text" style={{ color: status.color }}>{status.label}</h2>
            {latest && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                Última lectura · {new Date(latest.created_at).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        {status.alerts.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {status.alerts.map((a) => (
              <li key={a} className="flex items-center gap-2 text-sm text-foreground/90">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: status.color }} />
                {a}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function HeartbeatBadge({ ts }: { ts: number }) {
  // re-render every second
  useEffect(() => {
    const id = setInterval(() => {/* trigger via parent */}, 1000);
    return () => clearInterval(id);
  }, []);
  const sec = Math.floor((Date.now() - ts) / 1000);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
      Actualizado hace {sec}s
    </span>
  );
}
