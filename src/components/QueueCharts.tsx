"use client";

import { useState } from "react";

export interface ChartQueueItem {
  id: number;
  status: "waiting" | "called" | "completed" | "skipped";
  created_at: string;
}

interface QueueChartsProps {
  queues: ChartQueueItem[];
  titleSuffix?: string;
}

export default function QueueCharts({ queues, titleSuffix }: QueueChartsProps) {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  // Hitung distribusi status
  const waiting = queues.filter((q) => q.status === "waiting").length;
  const called = queues.filter((q) => q.status === "called").length;
  const completed = queues.filter((q) => q.status === "completed").length;
  const skipped = queues.filter((q) => q.status === "skipped").length;
  const total = queues.length;

  // Hitung distribusi per jam (default 08:00 - 16:00, diperluas jika ada data di luar jam tersebut)
  const hourCounts: Record<number, number> = {};
  let minHour = 8;
  let maxHour = 16;

  for (const q of queues) {
    if (!q.created_at) continue;
    const h = new Date(q.created_at).getHours();
    if (!Number.isNaN(h)) {
      hourCounts[h] = (hourCounts[h] || 0) + 1;
      if (h < minHour) minHour = h;
      if (h > maxHour) maxHour = h;
    }
  }

  const hours: number[] = [];
  for (let h = minHour; h <= maxHour; h++) {
    hours.push(h);
  }

  const maxCount = Math.max(1, ...hours.map((h) => hourCounts[h] || 0));

  // Data Donut Chart
  const segments = [
    { label: "Selesai", value: completed, color: "#34d399", textCls: "text-emerald-300" },
    { label: "Menunggu", value: waiting, color: "#fbbf24", textCls: "text-amber-300" },
    { label: "Dipanggil", value: called, color: "#38bdf8", textCls: "text-sky-300" },
    { label: "Dilewati", value: skipped, color: "#f87171", textCls: "text-red-300" },
  ];

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Grafik Batang: Antrian per Jam */}
      <div className="print-area lg:col-span-7 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-sky-300">
              Grafik Kedatangan Antrian per Jam {titleSuffix ? `(${titleSuffix})` : ""}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Distribusi jumlah pengunjung yang mengambil nomor antrian berdasarkan jam
            </p>
          </div>
          {hoveredHour !== null && (
            <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/30 text-xs font-semibold text-sky-200">
              Jam {String(hoveredHour).padStart(2, "0")}:00 — {hourCounts[hoveredHour] || 0} antrian
            </span>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <div className="min-w-[420px] pt-4">
            <div className="h-48 flex items-end gap-2 border-b border-white/15 pb-2 px-1">
              {hours.map((h) => {
                const count = hourCounts[h] || 0;
                const heightPct = Math.round((count / maxCount) * 100);
                const isHovered = hoveredHour === h;

                return (
                  <div
                    key={h}
                    onMouseEnter={() => setHoveredHour(h)}
                    onMouseLeave={() => setHoveredHour(null)}
                    className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
                  >
                    <span
                      className={`text-[11px] font-semibold mb-1 transition ${
                        count > 0 ? "text-sky-200" : "text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                    <div className="w-full max-w-[34px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          count > 0
                            ? isHovered
                              ? "bg-gradient-to-t from-sky-400 to-cyan-300 shadow-lg shadow-sky-400/30"
                              : "bg-gradient-to-t from-indigo-500 to-sky-400"
                            : "bg-white/5"
                        }`}
                        style={{ height: count > 0 ? `${Math.max(10, heightPct)}%` : "6px" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2 px-1 pt-2">
              {hours.map((h) => (
                <div
                  key={h}
                  className="flex-1 text-center text-[11px] font-mono text-slate-300"
                >
                  {String(h).padStart(2, "0")}:00
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Grafik Donut: Proporsi Status Antrian */}
      <div className="print-area lg:col-span-5 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
            Grafik Status Antrian
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Perbandingan antrian selesai, menunggu, dipanggil, dan dilewati
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 my-4">
          <div className="relative w-36 h-36 shrink-0">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="transparent"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="16"
              />
              {total > 0 &&
                segments.map((seg) => {
                  const percent = seg.value / total;
                  const dashArray = `${percent * circumference} ${circumference}`;
                  const dashOffset = -cumulativePercent * circumference;
                  cumulativePercent += percent;

                  if (seg.value === 0) return null;
                  return (
                    <circle
                      key={seg.label}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="butt"
                      className="transition-all duration-500"
                    />
                  );
                })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-extrabold text-white">{total}</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-300">
                Total
              </span>
            </div>
          </div>

          <div className="w-full space-y-2.5">
            {segments.map((seg) => {
              const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
              return (
                <div
                  key={seg.label}
                  className="flex items-center justify-between text-xs bg-slate-900/50 border border-white/10 rounded-xl px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-slate-200 font-medium">{seg.label}</span>
                  </div>
                  <span className={`font-bold ${seg.textCls}`}>
                    {seg.value} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
