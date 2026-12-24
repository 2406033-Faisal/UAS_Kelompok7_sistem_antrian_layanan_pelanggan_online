"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ParticleBackground from "@/components/ParticleBackground";

interface Service {
  id: number;
  code_prefix: string;
  name: string;
  description: string | null;
  is_active: number | boolean;
}

interface QueueItem {
  id: number;
  service_id: number;
  ticket_code: string;
  status: "waiting" | "called" | "completed" | "skipped";
  counter_name: string | null;
  service_name: string;
  called_at: string | null;
}

interface Ticket {
  id: number;
  ticket_code: string;
  service_name: string;
  waiting_ahead: number;
  taken_at: string;
}

export default function HomePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [queues, setQueues] = useState<QueueItem[]>([]);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState<Date | null>(null);

  async function loadData() {
    try {
      const [sRes, qRes] = await Promise.all([
        fetch("/api/services"),
        fetch("/api/queues"),
      ]);
      if (sRes.ok) {
        const data: Service[] = await sRes.json();
        if (Array.isArray(data)) {
          setServices(data.filter((s) => Boolean(s.is_active)));
        }
      }
      if (qRes.ok) {
        const qData: QueueItem[] = await qRes.json();
        if (Array.isArray(qData)) {
          setQueues(qData);
        }
      }
    } catch {
      setError("Gagal memuat daftar layanan.");
    }
  }

  useEffect(() => {
    setNow(new Date());
    loadData();
    const clockTimer = setInterval(() => setNow(new Date()), 1000);
    const dataTimer = setInterval(loadData, 5000);
    return () => {
      clearInterval(clockTimer);
      clearInterval(dataTimer);
    };
  }, []);

  async function handleTakeQueue(serviceId: number) {
    setError("");
    setLoadingId(serviceId);
    try {
      const res = await fetch("/api/queues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_id: serviceId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengambil nomor.");
        return;
      }
      setTicket({
        ...data,
        taken_at: new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      });
      loadData();
    } catch {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setLoadingId(null);
    }
  }

  const totalToday = queues.length;
  const totalWaiting = queues.filter((q) => q.status === "waiting").length;
  const activeCalled = queues.filter((q) => q.status === "called");

  const formattedDate = now
    ? now.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  const formattedTime = now
    ? now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";

  return (
    <div className="relative min-h-screen text-white p-4 md:p-6 lg:p-8 flex flex-col">
      <ParticleBackground />

      {/* Top Navigation */}
      <nav className="no-print relative z-10 max-w-7xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl px-5 py-3.5 mb-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center font-extrabold text-lg shadow-lg shadow-sky-500/25">
            Q
          </div>
          <div>
            <div className="font-bold text-lg tracking-tight leading-tight">
              Sistem Antrian <span className="text-sky-400">Online</span>
            </div>
            <p className="text-xs text-slate-300">Layanan Pelanggan Terpadu</p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {now && (
            <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900/60 border border-white/10 text-xs text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{formattedDate}</span>
              <span className="text-sky-300 font-mono font-semibold">{formattedTime}</span>
            </div>
          )}
          <Link
            href="/display"
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-sm font-medium transition"
          >
            Layar Monitor
          </Link>
          <Link
            href="/login"
            className="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-400/30 text-sm font-medium transition"
          >
            Login Petugas
          </Link>
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl w-full mx-auto flex-1 flex flex-col justify-between gap-6">
        {ticket ? (
          <div className="flex-1 flex items-center justify-center py-6">
            <div className="print-area max-w-md w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl overflow-hidden shadow-2xl">
              <div className="bg-gradient-to-r from-sky-500/30 to-indigo-500/30 px-8 py-5 border-b border-white/15 text-center">
                <span className="inline-block px-3 py-1 text-xs uppercase tracking-wider rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-2">
                  Tiket Antrian Resmi
                </span>
                <h2 className="text-lg font-bold">{ticket.service_name}</h2>
              </div>

              <div className="p-8 text-center">
                <p className="text-xs uppercase tracking-widest text-slate-300">
                  Nomor Antrian Anda
                </p>
                <div className="text-7xl font-black tracking-tight text-sky-300 my-4">
                  {ticket.ticket_code}
                </div>

                <div className="border-t border-dashed border-white/25 my-5" />

                <div className="grid grid-cols-2 gap-3 text-left bg-slate-900/50 rounded-2xl p-4 border border-white/10 text-sm">
                  <div>
                    <p className="text-xs text-slate-400">Antrian di Depan</p>
                    <p className="font-bold text-white">{ticket.waiting_ahead} orang</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Estimasi Tunggu</p>
                    <p className="font-bold text-sky-300">~{ticket.waiting_ahead * 5} menit</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Waktu Ambil</p>
                    <p className="font-medium text-slate-200">{ticket.taken_at}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Tanggal</p>
                    <p className="font-medium text-slate-200">Hari Ini</p>
                  </div>
                </div>

                <p className="text-xs text-slate-300 mt-4">
                  Silakan menunggu dan perhatikan Layar Monitor atau suara panggilan petugas.
                </p>

                <div className="no-print mt-6 flex gap-3 justify-center">
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-sm font-medium transition cursor-pointer"
                  >
                    Cetak Tiket
                  </button>
                  <button
                    onClick={() => setTicket(null)}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-sm font-semibold transition cursor-pointer"
                  >
                    Ambil Antrian Lagi
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Hero Banner + Live Metrics */}
            <section className="bg-gradient-to-r from-sky-500/15 via-indigo-500/15 to-purple-500/15 backdrop-blur-xl border border-white/20 rounded-3xl p-6 md:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/20 text-sky-300 border border-sky-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
                  Kios Pengambilan Nomor Antrian
                </span>
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
                  Selamat Datang, Silakan Pilih Layanan
                </h1>
                <p className="text-slate-300 text-sm md:text-base">
                  Ambil nomor antrian secara mandiri sesuai kebutuhan layanan Anda. Nomor antrian di-reset otomatis setiap pergantian hari.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 shrink-0">
                <div className="bg-slate-950/50 border border-white/15 rounded-2xl px-4 py-3 text-center">
                  <p className="text-xs text-slate-400">Layanan Aktif</p>
                  <p className="text-2xl font-bold text-white mt-0.5">{services.length}</p>
                </div>
                <div className="bg-slate-950/50 border border-white/15 rounded-2xl px-4 py-3 text-center">
                  <p className="text-xs text-slate-400">Antrian Hari Ini</p>
                  <p className="text-2xl font-bold text-sky-300 mt-0.5">{totalToday}</p>
                </div>
                <div className="bg-slate-950/50 border border-white/15 rounded-2xl px-4 py-3 text-center">
                  <p className="text-xs text-slate-400">Menunggu</p>
                  <p className="text-2xl font-bold text-amber-300 mt-0.5">{totalWaiting}</p>
                </div>
              </div>
            </section>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-sm text-center">
                {error}
              </div>
            )}

            {/* Main Grid: Services + Live Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
              {/* Services Cards */}
              <div className="lg:col-span-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {services.map((s) => {
                    const serviceWaiting = queues.filter(
                      (q) => q.service_id === s.id && q.status === "waiting"
                    ).length;
                    const lastCalled = queues
                      .filter((q) => q.service_id === s.id && q.status === "called")
                      .slice(-1)[0];

                    return (
                      <div
                        key={s.id}
                        className="group relative bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 flex flex-col justify-between shadow-xl hover:border-sky-400/60 hover:bg-white/15 transition duration-300"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-4">
                            <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500/30 to-indigo-500/30 text-sky-300 border border-sky-400/40 font-extrabold text-xl">
                              {s.code_prefix}
                            </span>
                            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-900/60 border border-white/10 text-slate-200">
                              {serviceWaiting} menunggu
                            </span>
                          </div>

                          <h2 className="text-xl font-bold group-hover:text-sky-300 transition">
                            {s.name}
                          </h2>
                          <p className="text-sm text-slate-300 mt-1.5 min-h-[40px]">
                            {s.description || "Layanan pelanggan umum dan konsultasi."}
                          </p>

                          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                            <span>
                              Estimasi:{" "}
                              <strong className="text-white">~{serviceWaiting * 5} mnt</strong>
                            </span>
                            <span>
                              Dipanggil:{" "}
                              <strong className="text-emerald-300">
                                {lastCalled ? lastCalled.ticket_code : "-"}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleTakeQueue(s.id)}
                          disabled={loadingId === s.id}
                          className="mt-5 w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 font-semibold text-sm shadow-lg shadow-sky-500/20 transition disabled:opacity-50 cursor-pointer"
                        >
                          {loadingId === s.id ? "Memproses..." : "Ambil Nomor Antrian"}
                        </button>
                      </div>
                    );
                  })}

                  {services.length === 0 && (
                    <div className="col-span-full bg-white/5 border border-white/10 rounded-2xl text-center text-slate-400 py-14 px-6">
                      Belum ada layanan aktif. Silakan tambahkan jenis layanan melalui Dashboard Admin.
                    </div>
                  )}
                </div>
              </div>

              {/* Right Sidebar: Live Now Serving + 3-Step Guide */}
              <aside className="lg:col-span-4 space-y-5">
                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 shadow-xl">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-sm uppercase tracking-wider text-sky-300">
                      Sedang Dilayani
                    </h3>
                    <Link href="/display" className="text-xs text-slate-300 hover:text-white underline">
                      Lihat Penuh
                    </Link>
                  </div>

                  <div className="space-y-2.5">
                    {activeCalled.slice(0, 4).map((q) => (
                      <div
                        key={q.id}
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-emerald-400/25"
                      >
                        <div>
                          <p className="text-xs text-slate-400">{q.counter_name || "Loket"}</p>
                          <p className="text-xs text-slate-200">{q.service_name}</p>
                        </div>
                        <span className="text-lg font-extrabold text-emerald-300">
                          {q.ticket_code}
                        </span>
                      </div>
                    ))}
                    {activeCalled.length === 0 && (
                      <p className="text-xs text-slate-400 text-center py-4">
                        Belum ada nomor yang sedang dipanggil saat ini.
                      </p>
                    )}
                  </div>
                </div>

                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 shadow-xl">
                  <h3 className="font-semibold text-sm uppercase tracking-wider text-indigo-300 mb-3">
                    Alur Layanan
                  </h3>
                  <ol className="space-y-3 text-sm text-slate-300">
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 flex items-center justify-center text-xs font-bold shrink-0">
                        1
                      </span>
                      <span>Pilih jenis layanan yang sesuai dengan keperluan Anda.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 flex items-center justify-center text-xs font-bold shrink-0">
                        2
                      </span>
                      <span>Catat atau cetak nomor tiket beserta estimasi waktu tunggu.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 flex items-center justify-center text-xs font-bold shrink-0">
                        3
                      </span>
                      <span>Pantau Layar Monitor dan menuju loket saat nomor Anda dipanggil.</span>
                    </li>
                  </ol>
                </div>
              </aside>
            </div>
          </>
        )}

        <footer className="no-print relative z-10 text-center text-xs text-slate-400 pt-2">
          Sistem Antrian Layanan Pelanggan Online • Pembaruan otomatis & reset nomor harian
        </footer>
      </main>
    </div>
  );
}
