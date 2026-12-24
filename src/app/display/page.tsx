"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ParticleBackground from "@/components/ParticleBackground";

interface Counter {
  id: number;
  name: string;
  service_name: string;
  code_prefix: string;
  is_active: number | boolean;
}

interface QueueItem {
  id: number;
  counter_id: number | null;
  ticket_code: string;
  status: "waiting" | "called" | "completed" | "skipped";
  called_at: string | null;
  counter_name: string | null;
  service_name: string;
}

export default function DisplayPage() {
  const [counters, setCounters] = useState<Counter[]>([]);
  const [queues, setQueues] = useState<QueueItem[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const lastSpokenRef = useRef<Record<number, string>>({});

  function speak(ticketCode: string, counterName: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const spokenCode = ticketCode.replace("-", " ").split("").join(" ");
    const utterance = new SpeechSynthesisUtterance(
      `Nomor antrian ${spokenCode}, silakan menuju ${counterName}`
    );
    utterance.lang = "id-ID";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  async function fetchDisplayData() {
    const [cRes, qRes] = await Promise.all([
      fetch("/api/counters"),
      fetch("/api/queues"),
    ]);

    if (cRes.ok) {
      const cData: Counter[] = await cRes.json();
      setCounters(cData.filter((c) => Boolean(c.is_active)));
    }

    if (qRes.ok) {
      const qData: QueueItem[] = await qRes.json();
      setQueues(qData);

      if (soundEnabled) {
        const called = qData.filter((q) => q.status === "called" && q.counter_id);
        for (const item of called) {
          const signature = `${item.ticket_code}-${item.called_at}`;
          if (lastSpokenRef.current[item.id] !== signature) {
            lastSpokenRef.current[item.id] = signature;
            speak(item.ticket_code, item.counter_name || "Loket");
          }
        }
      }
    }
  }

  useEffect(() => {
    setNow(new Date());
    const clock = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(clock);
  }, []);

  useEffect(() => {
    fetchDisplayData();
    const interval = setInterval(fetchDisplayData, 3000);
    return () => clearInterval(interval);
  }, [soundEnabled]);

  const calledQueues = queues
    .filter((q) => q.status === "called" && q.counter_id)
    .sort((a, b) => {
      const ta = a.called_at ? new Date(a.called_at).getTime() : 0;
      const tb = b.called_at ? new Date(b.called_at).getTime() : 0;
      return tb - ta;
    });

  const latestCalled = calledQueues[0] || null;
  const waitingQueues = queues.filter((q) => q.status === "waiting");
  const completedCount = queues.filter((q) => q.status === "completed").length;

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
    <div className="relative min-h-screen text-white p-4 md:p-6 flex flex-col gap-5">
      <ParticleBackground />

      <div className="relative z-10 max-w-7xl w-full mx-auto flex-1 flex flex-col gap-5">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl px-6 py-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center font-extrabold text-lg">
              M
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                  Monitor Antrian Layanan
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Pembaruan otomatis setiap 3 detik • {formattedDate}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-slate-900/70 border border-white/15 font-mono text-lg font-bold text-sky-300">
              {formattedTime}
            </div>
            <button
              onClick={() => setSoundEnabled((prev) => !prev)}
              className={`px-4 py-2 text-sm font-medium rounded-xl border transition cursor-pointer ${
                soundEnabled
                  ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                  : "bg-amber-500/20 border-amber-400/40 text-amber-200"
              }`}
            >
              {soundEnabled ? "Suara Panggilan: AKTIF" : "Aktifkan Suara"}
            </button>
            <Link
              href="/"
              className="px-4 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              Ambil Antrian
            </Link>
          </div>
        </header>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1">
          {/* Left 8 Cols: Spotlight + Counter Grid */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            {/* Hero Spotlight */}
            <section className="bg-gradient-to-br from-sky-500/20 via-indigo-500/15 to-slate-900/60 backdrop-blur-xl border border-sky-400/40 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-sky-500/25 text-sky-200 border border-sky-400/40 mb-3">
                  Panggilan Terkini
                </span>
                {latestCalled ? (
                  <>
                    <div className="text-6xl md:text-7xl font-black tracking-tight text-white">
                      {latestCalled.ticket_code}
                    </div>
                    <p className="text-slate-200 mt-2 text-base">
                      {latestCalled.service_name}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-5xl md:text-6xl font-black text-slate-400">
                      ---
                    </div>
                    <p className="text-slate-300 mt-2 text-sm">
                      Menunggu panggilan dari petugas loket
                    </p>
                  </>
                )}
              </div>

              <div className="w-full md:w-auto min-w-[220px] bg-slate-950/60 border border-white/15 rounded-2xl p-5 text-center">
                <p className="text-xs uppercase tracking-widest text-slate-400">
                  Menuju Loket
                </p>
                <p className="text-2xl md:text-3xl font-extrabold text-emerald-300 mt-1">
                  {latestCalled ? latestCalled.counter_name || "Loket" : "-"}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {latestCalled ? "Silakan segera menuju loket" : "Belum ada panggilan"}
                </p>
              </div>
            </section>

            {/* All Active Counters */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 flex-1">
              {counters.map((c) => {
                const activeQueue = queues.find(
                  (q) => q.counter_id === c.id && q.status === "called"
                );
                return (
                  <div
                    key={c.id}
                    className={`backdrop-blur-xl rounded-2xl p-6 text-center shadow-xl border transition flex flex-col justify-between ${
                      activeQueue
                        ? "bg-white/15 border-emerald-400/40"
                        : "bg-white/10 border-white/20"
                    }`}
                  >
                    <div>
                      <p className="text-sm uppercase tracking-widest text-sky-300 font-bold">
                        {c.name}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">{c.service_name}</p>
                    </div>
                    <div className="text-5xl font-black my-5 text-white tracking-tight">
                      {activeQueue ? activeQueue.ticket_code : "---"}
                    </div>
                    <div>
                      <span
                        className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${
                          activeQueue
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                            : "bg-slate-500/20 text-slate-300 border border-white/10"
                        }`}
                      >
                        {activeQueue ? "Sedang Dilayani" : "Menunggu Antrian"}
                      </span>
                    </div>
                  </div>
                );
              })}

              {counters.length === 0 && (
                <div className="col-span-full bg-white/10 border border-white/20 rounded-2xl p-10 text-center text-slate-300">
                  Belum ada loket aktif yang terdaftar.
                </div>
              )}
            </section>
          </div>

          {/* Right 4 Cols: Stats & Upcoming Queue */}
          <aside className="lg:col-span-4 flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-4 text-center">
                <p className="text-[11px] text-slate-300 uppercase">Total</p>
                <p className="text-2xl font-bold mt-1">{queues.length}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-xl border border-amber-400/30 rounded-2xl p-4 text-center">
                <p className="text-[11px] text-amber-300 uppercase">Menunggu</p>
                <p className="text-2xl font-bold text-amber-300 mt-1">{waitingQueues.length}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-xl border border-emerald-400/30 rounded-2xl p-4 text-center">
                <p className="text-[11px] text-emerald-300 uppercase">Selesai</p>
                <p className="text-2xl font-bold text-emerald-300 mt-1">{completedCount}</p>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 shadow-xl flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-sm uppercase tracking-wider text-sky-300">
                  Antrian Menunggu Berikutnya
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                  {waitingQueues.length} antrian
                </span>
              </div>

              <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1 flex-1">
                {waitingQueues.slice(0, 10).map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-900/55 border border-white/10"
                  >
                    <div>
                      <p className="font-bold text-lg text-sky-300">{q.ticket_code}</p>
                      <p className="text-xs text-slate-400">{q.service_name}</p>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-slate-200">
                      {idx === 0 ? "Berikutnya" : `#${idx + 1}`}
                    </span>
                  </div>
                ))}

                {waitingQueues.length === 0 && (
                  <div className="text-center text-slate-400 text-sm py-12">
                    Tidak ada antrian menunggu saat ini.
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Bottom Info Ticker */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl px-4 py-2.5 overflow-hidden">
          <div className="animate-marquee text-xs md:text-sm text-slate-200 font-medium">
            Selamat datang di Layanan Pelanggan Online • Harap memperhatikan nomor antrian Anda pada layar monitor dan suara panggilan petugas • Aktifkan tombol suara di kanan atas untuk mendengar panggilan otomatis • Terima kasih atas kesabaran Anda.
          </div>
        </div>
      </div>
    </div>
  );
}
