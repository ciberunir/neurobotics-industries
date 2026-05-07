import { useEffect, useState } from "react";
import { FIELD_META, type FieldKey } from "@/lib/thingspeak";
import { Brain, Activity, Heart, Zap, BatteryCharging } from "lucide-react";

const ICONS = { Brain, Activity, Heart, Zap, BatteryCharging };

interface Props {
  fieldKey: FieldKey;
  value: number | null;
  history: number[];
}

export function MetricCard({ fieldKey, value, history }: Props) {
  const meta = FIELD_META.find((f) => f.key === fieldKey)!;
  const Icon = ICONS[meta.icon as keyof typeof ICONS];
  const pct = value == null ? 0 : Math.max(0, Math.min(100, ((value - meta.min) / (meta.max - meta.min)) * 100));
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    if (value == null) return;
    const start = displayed;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 600);
      setDisplayed(start + (value - start) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // sparkline
  const w = 200, h = 44;
  const pts = history.length > 1 ? history : [0, 0];
  const min = Math.min(...pts), max = Math.max(...pts);
  const range = max - min || 1;
  const path = pts.map((v, i) => {
    const x = (i / (pts.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");

  return (
    <div className="glass relative overflow-hidden rounded-2xl p-5 transition-all hover:scale-[1.02] scanline group">
      <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-20 blur-2xl"
           style={{ background: meta.color }} />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl"
               style={{ background: `color-mix(in oklab, ${meta.color} 20%, transparent)`, color: meta.color }}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{meta.label}</p>
          </div>
        </div>
        <span className="h-2 w-2 rounded-full pulse-ring" style={{ background: meta.color }} />
      </div>

      <div className="mt-4 flex items-stretch justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold tabular-nums neon-text leading-none" style={{ color: meta.color }}>
            {value == null ? "—" : displayed.toFixed(1)}
          </span>
          <span className="text-sm text-muted-foreground">{meta.unit}</span>
        </div>
        {history.length > 0 && (
          <div className="flex flex-col justify-between text-right text-[10px] font-mono tabular-nums">
            <div>
              <span className="mr-1 uppercase tracking-widest text-muted-foreground">máx</span>
              <span style={{ color: meta.color }}>{Math.max(...history).toFixed(1)}</span>
            </div>
            <div>
              <span className="mr-1 uppercase tracking-widest text-muted-foreground">med</span>
              <span style={{ color: meta.color }}>
                {(history.reduce((a, b) => a + b, 0) / history.length).toFixed(1)}
              </span>
            </div>
            <div>
              <span className="mr-1 uppercase tracking-widest text-muted-foreground">mín</span>
              <span style={{ color: meta.color }}>{Math.min(...history).toFixed(1)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted/40">
        <div className="h-full rounded-full transition-all duration-700 shimmer"
             style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${meta.color}, color-mix(in oklab, ${meta.color} 60%, white))` }} />
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-12 w-full">
        <defs>
          <linearGradient id={`g-${fieldKey}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={meta.color} stopOpacity="0.5" />
            <stop offset="100%" stopColor={meta.color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {pts.length > 1 && (
          <>
            <path d={`${path} L${w},${h} L0,${h} Z`} fill={`url(#g-${fieldKey})`} />
            <path d={path} fill="none" stroke={meta.color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
}
