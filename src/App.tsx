import { useCallback, useEffect, useMemo, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { readFeeds, FIELD_META, type Feed } from "@/lib/thingspeak";
import { MetricCard } from "@/components/MetricCard";
import { WritePanel } from "@/components/WritePanel";
import { HistoryChart } from "@/components/HistoryChart";
import { HistoryTable } from "@/components/HistoryTable";
import { AndroidStatePanel } from "@/components/AndroidStatePanel";
import { diagnose } from "@/lib/androidState";
import { RefreshCw, Radio } from "lucide-react";
import logoNeurobotics from "@/assets/logo-neurobotics.png";

export default function App() {
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [channelName, setChannelName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [lastFetch, setLastFetch] = useState(Date.now());
  const [auto, setAuto] = useState(true);
  const [tick, setTick] = useState(0);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const r = await readFeeds(40);
      setFeeds(r.feeds);
      setChannelName(r.channel.name);
      setLastFetch(Date.now());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(fetchData, 15000);
    return () => clearInterval(id);
  }, [auto, fetchData]);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const latest = feeds[feeds.length - 1] ?? null;
  const histories = useMemo(() => {
    const map: Record<string, number[]> = {};
    FIELD_META.forEach((f) => {
      map[f.key] = feeds
        .map((x) => parseFloat((x as never as Record<string, string>)[f.key] ?? ""))
        .filter((n) => !Number.isNaN(n));
    });
    return map;
  }, [feeds]);

  const secondsAgo = Math.floor((Date.now() - lastFetch) / 1000) + tick * 0;

  return (
    <div className="min-h-screen">
      <Toaster theme="dark" position="top-right" />

      {/* Header */}
      <header
        className="sticky top-0 z-20 border-b border-border/40 backdrop-blur-xl"
        style={{ background: "color-mix(in oklab, var(--background) 70%, transparent)" }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src={logoNeurobotics}
              alt="NeuroBotics Industries"
              className="h-12 w-auto object-contain drop-shadow-[0_0_12px_color-mix(in_oklab,var(--primary)_50%,transparent)]"
            />
            <span className="sr-only">NeuroBotics Industries · Canal {channelName || "—"} · ThingSpeak #3370263</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary sm:inline-flex">
              <Radio className={`h-3 w-3 ${auto ? "animate-pulse" : ""}`} />
              {auto ? `LIVE · hace ${secondsAgo}s` : "Pausado"}
            </span>
            <button
              onClick={() => setAuto((a) => !a)}
              className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs hover:border-primary"
            >
              {auto ? "Pausar" : "Reanudar"}
            </button>
            <button
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs text-primary hover:bg-primary/20"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refrescar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Hero: android state */}
        <section>
          <AndroidStatePanel diag={diagnose(feeds)} />
        </section>

        {/* Metric cards */}
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {FIELD_META.map((f) => {
            const v = latest ? parseFloat((latest as never as Record<string, string>)[f.key] ?? "") : NaN;
            return (
              <MetricCard key={f.key} fieldKey={f.key} value={Number.isNaN(v) ? null : v} history={histories[f.key]} />
            );
          })}
        </section>

        {/* Telemetría histórica */}
        <section className="mt-6">
          <HistoryChart feeds={feeds} />
        </section>

        {/* Inyectar lectura + Histórico */}
        <section className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <WritePanel onSent={fetchData} />
          </div>
          <div className="lg:col-span-2">
            <HistoryTable feeds={feeds} pageSize={8} />
          </div>
        </section>

        <footer className="mt-10 text-center text-[11px] text-muted-foreground">
          NeuroBotics Industries · Monitor de IA afectiva · Datos vía ThingSpeak API
        </footer>
      </main>
    </div>
  );
}
