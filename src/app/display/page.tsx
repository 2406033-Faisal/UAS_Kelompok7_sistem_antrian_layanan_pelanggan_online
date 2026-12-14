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

      // Cek apakah ada panggilan baru atau panggil ulang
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
    fetchDisplayData();
    const interval = setInterval(fetchDisplayData, 3000);
    return () => clearInterval(interval);
  }, [soundEnabled]);

  return (
    <div className="relative min-h-screen text-white p-4 md:p-8 flex flex-col">
      <ParticleBackground />

      <div className="relative z-10 max-w-6xl w-full mx-auto space-y-6 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Monitor Antrian Layanan</h1>
            <p className="text-sm text-slate-300">Pembaruan otomatis setiap 3 detik</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled((prev) => !prev)}
              className={`px-4 py-2 text-sm font-medium rounded-xl border transition cursor-pointer ${
                soundEnabled
                  ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                  : "bg-amber-500/20 border-amber-400/40 text-amber-200"
              }`}
            >
              {soundEnabled ? "Suara Panggilan: AKTIF" : "Aktifkan Suara Panggilan"}
            </button>
            <Link
              href="/"
              className="px-4 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              Ambil Antrian
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {counters.map((c) => {
            const activeQueue = queues.find(
              (q) => q.counter_id === c.id && q.status === "called"
            );
            return (
              <div
                key={c.id}
                className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 text-center shadow-2xl"
              >
                <p className="text-sm uppercase tracking-widest text-sky-300 font-semibold">
                  {c.name}
                </p>
                <p className="text-xs text-slate-300 mt-1">{c.service_name}</p>
                <div className="text-6xl font-extrabold my-6 text-white">
                  {activeQueue ? activeQueue.ticket_code : "---"}
                </div>
                <span
                  className={`inline-block px-3 py-1 text-xs rounded-full ${
                    activeQueue
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                      : "bg-slate-500/20 text-slate-300"
                  }`}
                >
                  {activeQueue ? "Sedang Dilayani" : "Menunggu Antrian"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}