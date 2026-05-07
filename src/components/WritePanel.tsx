import { useState } from "react";
import { FIELD_META, writeFeed, type FieldKey } from "@/lib/thingspeak";
import { Send, Dices } from "lucide-react";
import { toast } from "sonner";

interface Props { onSent: () => void; }

export function WritePanel({ onSent }: Props) {
  const [vals, setVals] = useState<Record<FieldKey, string>>({
    field1: "", field2: "", field3: "", field4: "", field5: "",
  });
  const [busy, setBusy] = useState(false);

  const setVal = (k: FieldKey, v: string) => setVals((s) => ({ ...s, [k]: v }));

  const randomize = () => {
    const next = {} as Record<FieldKey, string>;
    FIELD_META.forEach((f) => {
      const v = f.min + Math.random() * (f.max - f.min);
      next[f.key] = v.toFixed(1);
    });
    setVals(next);
  };

  const submit = async () => {
    const payload: Partial<Record<FieldKey, number>> = {};
    (Object.keys(vals) as FieldKey[]).forEach((k) => {
      const n = parseFloat(vals[k]);
      if (!Number.isNaN(n)) payload[k] = n;
    });
    if (Object.keys(payload).length === 0) { toast.error("Introduce al menos un valor"); return; }
    setBusy(true);
    try {
      const id = await writeFeed(payload);
      toast.success(`Entrada #${id} enviada al canal`);
      onSent();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass-strong rounded-2xl p-6 glow-magenta">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold neon-text">Inyectar lectura</h2>
          <p className="text-xs text-muted-foreground">Envía un nuevo registro al canal ThingSpeak</p>
        </div>
        <button
          onClick={randomize}
          className="flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent/20"
        >
          <Dices className="h-3.5 w-3.5" /> Generar datos aleatorios
        </button>
      </div>

      <div className="space-y-2">
        {FIELD_META.map((f) => (
          <label key={f.key} className="flex items-center gap-3">
            <span className="flex-1 text-[11px] uppercase tracking-wider text-muted-foreground">
              {f.label} <span className="text-foreground/40">({f.min}–{f.max} {f.unit})</span>
            </span>
            <input
              type="number"
              step="0.1"
              value={vals[f.key]}
              onChange={(e) => setVal(f.key, e.target.value)}
              placeholder="—"
              className="w-28 rounded-lg border border-border bg-input/60 px-3 py-2 text-right font-mono text-sm tabular-nums text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30"
            />
          </label>
        ))}
      </div>

      <button
        onClick={submit}
        disabled={busy}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition-all hover:shadow-[0_0_30px_var(--cyan)] disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {busy ? "Enviando…" : "Transmitir al canal"}
      </button>
      <p className="mt-2 text-center text-[10px] text-muted-foreground">
        ThingSpeak limita a 1 escritura cada ~15s en cuentas gratuitas
      </p>
    </div>
  );
}
