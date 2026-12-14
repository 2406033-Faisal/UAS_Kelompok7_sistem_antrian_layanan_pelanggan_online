"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ParticleBackground from "@/components/ParticleBackground";

interface Service {
  id: number;
  code_prefix: string;
  name: string;
}

interface QueueReport {
  id: number;
  ticket_code: string;
  service_name: string;
  counter_name: string | null;
  status: "waiting" | "called" | "completed" | "skipped";
  created_at: string;
  called_at: string | null;
  completed_at: string | null;
}

function getLocalToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTime(val: string | null) {
  if (!val) return "-";
  return new Date(val).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const statusLabel: Record<QueueReport["status"], { text: string; cls: string }> = {
  waiting: { text: "Menunggu", cls: "bg-slate-500/20 text-slate-200" },
  called: { text: "Dipanggil", cls: "bg-sky-500/20 text-sky-300" },
  completed: { text: "Selesai", cls: "bg-emerald-500/20 text-emerald-300" },
  skipped: { text: "Dilewati", cls: "bg-red-500/20 text-red-300" },
};

export default function LaporanPage() {
  const [date, setDate] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [services, setServices] = useState<Service[]>([]);
  const [rows, setRows] = useState<QueueReport[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDate(getLocalToday());
    fetch("/api/services")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setServices(data);
      });
  }, []);

  useEffect(() => {
    if (!date) return;
    async function loadReport() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ date });
        if (serviceId) params.set("service_id", serviceId);
        const res = await fetch(`/api/queues?${params.toString()}`);
        if (res.ok) {
          setRows(await res.json());
        }
      } finally {
        setLoading(false);
      }
    }
    loadReport();
  }, [date, serviceId]);

  const total = rows.length;
  const completed = rows.filter((r) => r.status === "completed").length;
  const skipped = rows.filter((r) => r.status === "skipped").length;
  const waiting = rows.filter((r) => r.status === "waiting" || r.status === "called").length;

  return (
    <div className="relative min-h-screen text-white p-4 md:p-8">
      <ParticleBackground />

      <div className="relative z-10 max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5">
          <div>
            <h1 className="text-2xl font-bold">Laporan Rekap Antrian Harian</h1>
            <p className="text-sm text-slate-300">Riwayat dan ringkasan pelayanan berdasarkan tanggal</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-2 text-sm rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/30 transition cursor-pointer"
            >
              Cetak Laporan
            </button>
            <Link
              href="/admin"
              className="px-4 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              Kembali ke Admin
            </Link>
          </div>
        </header>

        {/* Filter */}
        <section className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Tanggal</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3.5 py-2 bg-slate-900/90 border border-white/20 rounded-xl text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Filter Layanan</label>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="px-3.5 py-2 bg-slate-900/90 border border-white/20 rounded-xl text-white text-sm"
            >
              <option value="">Semua Layanan</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.code_prefix}] {s.name}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Kartu Ringkasan */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5">
            <p className="text-xs text-slate-300">Total Antrian</p>
            <p className="text-3xl font-bold mt-1">{total}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-xl border border-emerald-400/30 rounded-2xl p-5">
            <p className="text-xs text-emerald-300">Selesai Dilayani</p>
            <p className="text-3xl font-bold text-emerald-300 mt-1">{completed}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-xl border border-sky-400/30 rounded-2xl p-5">
            <p className="text-xs text-sky-300">Aktif / Menunggu</p>
            <p className="text-3xl font-bold text-sky-300 mt-1">{waiting}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-xl border border-red-400/30 rounded-2xl p-5">
            <p className="text-xs text-red-300">Dilewati</p>
            <p className="text-3xl font-bold text-red-300 mt-1">{skipped}</p>
          </div>
        </section>

        {/* Tabel Riwayat */}
        <section className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-300 border-b border-white/20">
              <tr>
                <th className="py-3 pr-4">Nomor</th>
                <th className="py-3 pr-4">Layanan</th>
                <th className="py-3 pr-4">Loket</th>
                <th className="py-3 pr-4">Ambil</th>
                <th className="py-3 pr-4">Dipanggil</th>
                <th className="py-3 pr-4">Selesai</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pr-4 font-bold text-sky-300">{r.ticket_code}</td>
                  <td className="py-3 pr-4">{r.service_name}</td>
                  <td className="py-3 pr-4">{r.counter_name || "-"}</td>
                  <td className="py-3 pr-4">{formatTime(r.created_at)}</td>
                  <td className="py-3 pr-4">{formatTime(r.called_at)}</td>
                  <td className="py-3 pr-4">{formatTime(r.completed_at)}</td>
                  <td className="py-3">
                    <span className={`px-2.5 py-0.5 text-xs rounded-full ${statusLabel[r.status].cls}`}>
                      {statusLabel[r.status].text}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Tidak ada data antrian pada tanggal ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}