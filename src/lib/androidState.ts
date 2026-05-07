import type { Feed } from "./thingspeak";
import optimoImg from "@/assets/android-optimo.png";
import estableImg from "@/assets/android-estable.png";
import activadoImg from "@/assets/android-activado.png";
import fatigaImg from "@/assets/android-fatiga.png";
import sobrecargaImg from "@/assets/android-sobrecarga.png";
import criticoImg from "@/assets/android-critico.png";
import recuperacionImg from "@/assets/android-recuperacion.png";

export type AndroidState =
  | "Óptimo"
  | "Estable"
  | "Activado"
  | "Fatiga operativa"
  | "Sobrecarga cognitivo-emocional"
  | "Inestabilidad crítica"
  | "Recuperación operativa";

export type Trend =
  | "Mejora"
  | "Estable"
  | "Deterioro leve"
  | "Deterioro significativo"
  | "Deterioro crítico"
  | "Sin datos";

export interface AndroidDiagnosis {
  state: AndroidState;
  riskScore: number; // 0-10
  trend: Trend;
  lastUpdate: string | null;
  image: string;
  color: string;
  description: string;
  alerts: string[];
}

export const STATE_META: Record<AndroidState, { color: string; image: string; description: string }> = {
  "Óptimo": { color: "var(--cyan)", image: optimoImg, description: "Rendimiento excelente, baja presión y alta coherencia." },
  "Estable": { color: "var(--lime)", image: estableImg, description: "Funcionamiento correcto, sin degradación relevante." },
  "Activado": { color: "var(--amber)", image: activadoImg, description: "Sistema exigido manteniendo rendimiento aceptable." },
  "Fatiga operativa": { color: "var(--amber)", image: fatigaImg, description: "Aparece desgaste: mayor latencia y consumo, baja coherencia." },
  "Sobrecarga cognitivo-emocional": { color: "var(--magenta)", image: sobrecargaImg, description: "Presión elevada en varios indicadores, riesgo de respuestas poco fiables." },
  "Inestabilidad crítica": { color: "var(--destructive)", image: criticoImg, description: "Degradación severa simultánea. Requiere supervisión inmediata." },
  "Recuperación operativa": { color: "var(--lime)", image: recuperacionImg, description: "Mejora sostenida tras una fase de sobrecarga o inestabilidad." },
};

interface Metrics { cog: number; coh: number; emo: number; lat: number; en: number; }

function parseFeed(f: Feed): Metrics | null {
  const cog = parseFloat(f.field1 ?? "");
  const coh = parseFloat(f.field2 ?? "");
  const emo = parseFloat(f.field3 ?? "");
  const lat = parseFloat(f.field4 ?? "");
  const en = parseFloat(f.field5 ?? "");
  if ([cog, coh, emo, lat, en].some(Number.isNaN)) return null;
  return { cog, coh, emo, lat, en };
}

function scorePoints(m: Metrics): { total: number; alerts: string[] } {
  const alerts: string[] = [];
  let total = 0;
  // cog
  if (m.cog > 85) { total += 2; alerts.push("Carga cognitiva crítica"); }
  else if (m.cog > 70) { total += 1; alerts.push("Carga cognitiva elevada"); }
  // coh (inverse)
  if (m.coh < 70) { total += 2; alerts.push("Coherencia crítica"); }
  else if (m.coh < 85) { total += 1; alerts.push("Coherencia degradada"); }
  // emo
  if (m.emo > 85) { total += 2; alerts.push("Pico emocional crítico"); }
  else if (m.emo > 65) { total += 1; alerts.push("Intensidad emocional alta"); }
  // lat
  if (m.lat > 220) { total += 2; alerts.push("Latencia crítica"); }
  else if (m.lat > 150) { total += 1; alerts.push("Latencia elevada"); }
  // en
  if (m.en > 85) { total += 2; alerts.push("Consumo crítico"); }
  else if (m.en > 65) { total += 1; alerts.push("Consumo elevado"); }
  return { total, alerts };
}

function stateFromScore(score: number): AndroidState {
  if (score <= 1) return "Óptimo";
  if (score <= 3) return "Estable";
  if (score <= 5) return "Activado";
  if (score <= 7) return "Fatiga operativa";
  if (score <= 9) return "Sobrecarga cognitivo-emocional";
  return "Inestabilidad crítica";
}

export function diagnose(feeds: Feed[]): AndroidDiagnosis {
  const valid = feeds.map(parseFeed).filter((m): m is Metrics => m !== null);
  const latestFeed = feeds[feeds.length - 1] ?? null;
  if (valid.length === 0) {
    return {
      state: "Estable", riskScore: 0, trend: "Sin datos",
      lastUpdate: latestFeed?.created_at ?? null,
      image: STATE_META["Estable"].image, color: STATE_META["Estable"].color,
      description: "Sin lecturas disponibles.", alerts: [],
    };
  }
  const latest = valid[valid.length - 1];
  const { total, alerts } = scorePoints(latest);
  let state = stateFromScore(total);

  // trend: per-indicator comparison of recent vs older window.
  // Improvement direction: cog↓, coh↑, emo↓, lat↓, en↓.
  // "Mejora" / "Deterioro" requieren que al menos 3 de los 5 indicadores
  // se muevan de forma sostenida en la misma dirección.
  let trend: Trend = "Estable";
  let improvingCount = 0;
  if (valid.length >= 4) {
    const recent = valid.slice(-3);
    const older = valid.slice(-6, -3);
    if (older.length > 0) {
      const avg = (arr: Metrics[], k: keyof Metrics) =>
        arr.reduce((a, m) => a + m[k], 0) / arr.length;
      const eps = 0.5;
      const dirs: Array<{ k: keyof Metrics; better: "down" | "up" }> = [
        { k: "cog", better: "down" },
        { k: "coh", better: "up" },
        { k: "emo", better: "down" },
        { k: "lat", better: "down" },
        { k: "en",  better: "down" },
      ];
      let improving = 0, worsening = 0;
      let cohWorsening = false;
      for (const { k, better } of dirs) {
        const r = avg(recent, k), o = avg(older, k);
        const diff = r - o;
        let ind: "improve" | "worsen" | "flat" = "flat";
        if (better === "down") {
          if (diff < -eps) ind = "improve";
          else if (diff > eps) ind = "worsen";
        } else {
          if (diff > eps) ind = "improve";
          else if (diff < -eps) ind = "worsen";
        }
        if (ind === "improve") improving++;
        else if (ind === "worsen") {
          worsening++;
          if (k === "coh") cohWorsening = true;
        }
      }
      improvingCount = improving;
      if (improving >= 3 && improving > worsening) {
        trend = "Mejora";
      } else if (worsening === 5 || (cohWorsening && worsening >= 4)) {
        trend = "Deterioro crítico";
      } else if (worsening >= 3) {
        trend = "Deterioro significativo";
      } else if (worsening >= 1) {
        trend = "Deterioro leve";
      }
    }
  }

  // Recuperación operativa: mejora sostenida en ≥3 indicadores tras
  // un estado previo de Fatiga / Sobrecarga / Inestabilidad crítica.
  if (improvingCount >= 3 && valid.length >= 4) {
    const prev = valid[valid.length - 2];
    const prevState = stateFromScore(scorePoints(prev).total);
    if (
      prevState === "Fatiga operativa" ||
      prevState === "Sobrecarga cognitivo-emocional" ||
      prevState === "Inestabilidad crítica"
    ) {
      state = "Recuperación operativa";
    }
  }

  const meta = STATE_META[state];
  return {
    state, riskScore: total, trend,
    lastUpdate: latestFeed?.created_at ?? null,
    image: meta.image, color: meta.color, description: meta.description, alerts,
  };
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
