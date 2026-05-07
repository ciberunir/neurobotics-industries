import { useState, useMemo } from "react";
import { FIELD_META, type Feed } from "@/lib/thingspeak";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  feeds: Feed[];
  pageSize?: number;
}

export function HistoryTable({ feeds, pageSize = 8 }: Props) {
  const [page, setPage] = useState(0);
  const ordered = useMemo(() => [...feeds].reverse(), [feeds]);
  const totalPages = Math.max(1, Math.ceil(ordered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const slice = ordered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <div className="glass flex h-full flex-col rounded-2xl p-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Histórico de registros
        </h2>
        <span className="text-[10px] font-mono text-muted-foreground">
          {ordered.length} registros
        </span>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-background/80 backdrop-blur text-[10px] uppercase tracking-wider text-muted-foreground">
            <tr className="border-b border-border/40">
              <th className="py-2 pr-4">#</th>
              <th className="py-2 pr-4">Timestamp</th>
              {FIELD_META.map((f) => (
                <th key={f.key} className="py-2 pr-4">{f.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {slice.map((feed) => (
              <tr key={feed.entry_id} className="border-b border-border/20 hover:bg-card/40">
                <td className="py-2 pr-4 text-primary">{feed.entry_id}</td>
                <td className="py-2 pr-4 text-muted-foreground whitespace-nowrap">
                  {new Date(feed.created_at).toLocaleString()}
                </td>
                {FIELD_META.map((f) => {
                  const v = (feed as never as Record<string, string>)[f.key];
                  return (
                    <td key={f.key} className="py-2 pr-4" style={{ color: f.color }}>
                      {v ?? "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
            {slice.length === 0 && (
              <tr><td colSpan={2 + FIELD_META.length} className="py-6 text-center text-muted-foreground">Sin registros</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-3">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs hover:border-primary disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Anterior
          </button>
          <span className="text-[11px] font-mono text-muted-foreground">
            Página {safePage + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs hover:border-primary disabled:opacity-40"
          >
            Siguiente <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
