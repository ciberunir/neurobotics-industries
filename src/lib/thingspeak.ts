export const THINGSPEAK = {
  channelId: "3370263",
  writeKey: "2I9MVTMBMZG3JRF4",
  readKey: "NLTXUZOUBYL3HEQJ",
};

export const FIELD_META = [
  { key: "field1", label: "Carga Cognitiva", unit: "%", min: 0, max: 100, color: "var(--cyan)", icon: "Brain" },
  { key: "field2", label: "Nivel de Coherencia", unit: "", min: 0, max: 100, color: "var(--lime)", icon: "Activity" },
  { key: "field3", label: "Intensidad Emocional", unit: "", min: 0, max: 100, color: "var(--magenta)", icon: "Heart" },
  { key: "field4", label: "Latencia Inferencia", unit: "ms", min: 0, max: 500, color: "var(--violet)", icon: "Zap" },
  { key: "field5", label: "Consumo Energético", unit: "W", min: 0, max: 100, color: "var(--amber)", icon: "BatteryCharging" },
] as const;

export type FieldKey = typeof FIELD_META[number]["key"];

export interface Feed {
  created_at: string;
  entry_id: number;
  field1: string | null;
  field2: string | null;
  field3: string | null;
  field4: string | null;
  field5: string | null;
}

export interface ChannelResponse {
  channel: {
    id: number; name: string;
    field1?: string; field2?: string; field3?: string; field4?: string; field5?: string;
    last_entry_id: number; updated_at: string;
  };
  feeds: Feed[];
}

export async function readFeeds(results = 30): Promise<ChannelResponse> {
  const url = `https://api.thingspeak.com/channels/${THINGSPEAK.channelId}/feeds.json?api_key=${THINGSPEAK.readKey}&results=${results}`;
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error("Error al leer ThingSpeak");
  return r.json();
}

export async function writeFeed(values: Partial<Record<FieldKey, number>>): Promise<number> {
  const params = new URLSearchParams({ api_key: THINGSPEAK.writeKey });
  Object.entries(values).forEach(([k, v]) => {
    if (v !== undefined && !Number.isNaN(v)) params.append(k, String(v));
  });
  const r = await fetch(`https://api.thingspeak.com/update?${params.toString()}`);
  const text = await r.text();
  const id = parseInt(text, 10);
  if (!id || id === 0) throw new Error("ThingSpeak rechazó la escritura (espera ~15s entre envíos)");
  return id;
}
