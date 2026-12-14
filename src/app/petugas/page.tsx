"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ParticleBackground from "@/components/ParticleBackground";

interface Counter {
  id: number;
  name: string;
  service_id: number;
  service_name: string;
  code_prefix: string;
  is_active: number | boolean;
}

interface QueueItem {
  id: number;
  service_id: number;
  counter_id: number | null;
  ticket_code: string;
  status: "waiting" | "called" | "completed" | "skipped";
  called_at: string | null;
}

export default function PetugasPage() {
  const router = useRouter();
  const [counters, setCounters] = useState<Counter[]>([]);
  const [selectedCounterId, setSelectedCounterId] = useState<string>("");
  const [queues, setQueues] = useState<QueueItem[]>([]);
  const [notice, setNotice] = useState("");

  async function loadInitial() {
    const res = await fetch("/api/counters");
    if (res.ok) {
      const data: Counter[] = await res.json();
      const active = data.filter((c) => Boolean(c.is_active));
      setCounters(active);
      if (active.length > 0) {
        setSelectedCounterId(String(active[0].id));
      }
    }
  }

  async function loadQueues() {
    const res = await fetch("/api/queues");
    if (res.ok) {
      setQueues(await res.json());
    }
  }

  useEffect(() => {
    loadInitial();
    loadQueues();
    const interval = setInterval(loadQueues, 4000);
    return () => clearInterval(interval);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const activeCounter = counters.find((c) => String(c.id) === selectedCounterId);
  const currentCalled = queues.find(
    (q) => q.counter_id === Number(selectedCounterId) && q.status === "called"
  );
  const waitingList = activeCounter
    ? queues.filter((q) => q.service_id === activeCounter.service_id && q.status === "waiting")
    : [];

  async function handleCallNext() {
    if (!selectedCounterId) return;
    setNotice("");
    const res = await fetch("/api/queues/call", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ counter_id: Number(selectedCounterId) }),
    });
    const data = await res.json();
    setNotice(data.message || data.error);
    loadQueues();
  }

  async function handleAction(queueId: number, action: "recall" | "complete" | "skip") {
    setNotice("");
    const res = await fetch(`/api/queues/${queueId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    setNotice(data.message || data.error);
    loadQueues();
  }

  return (
    <div className="relative min-h-screen text-white p-4 md:p-8">
      <ParticleBackground />

      <div className="relative z-10 max-w-5xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5">
          <div>
            <h1 className="text-2xl font-bold">Panel Petugas Loket</h1>
            <p className="text-sm text-slate-300">Kendali pemanggilan antrian hari ini</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/display"
              className="px-4 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              Layar Monitor
            </Link>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/30 transition cursor-pointer"
            >
              Logout
            </button>
          </div>
        </header>

        {notice && (
          <div className="p-3.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-200 text-sm">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Panel Kontrol */}
          <section className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 space-y-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-slate-300 mb-2">
                Pilih Loket yang Dijaga
              </label>
              <select
                value={selectedCounterId}
                onChange={(e) => setSelectedCounterId(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900/90 border border-white/20 rounded-xl text-white"
              >
                {counters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — [{c.code_prefix}] {c.service_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center">
              <p className="text-xs uppercase tracking-wider text-slate-300">
                Sedang Dilayani
              </p>
              <div className="text-5xl font-extrabold text-sky-300 my-3">
                {currentCalled ? currentCalled.ticket_code : "---"}
              </div>

              {currentCalled && (
                <div className="flex flex-wrap gap-2 justify-center mt-4">
                  <button
                    onClick={() => handleAction(currentCalled.id, "recall")}
                    className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/30 text-sm font-medium cursor-pointer"
                  >
                    Panggil Ulang
                  </button>
                  <button
                    onClick={() => handleAction(currentCalled.id, "complete")}
                    className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 text-sm font-medium cursor-pointer"
                  >
                    Selesai
                  </button>
                  <button
                    onClick={() => handleAction(currentCalled.id, "skip")}
                    className="px-4 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/30 text-sm font-medium cursor-pointer"
                  >
                    Lewati
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={handleCallNext}
              disabled={!selectedCounterId || waitingList.length === 0}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 font-bold shadow-lg shadow-sky-500/20 transition disabled:opacity-40 cursor-pointer"
            >
              Panggil Antrian Berikutnya ({waitingList.length} menunggu)
            </button>
          </section>

          {/* Daftar Antrian Menunggu */}
          <section className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6">
            <h2 className="text-lg font-semibold mb-4">
              Daftar Menunggu {activeCounter ? `(${activeCounter.service_name})` : ""}
            </h2>
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {waitingList.map((q, idx) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/5 border border-white/10"
                >
                  <span className="font-bold text-lg text-sky-300">{q.ticket_code}</span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-slate-300">
                    {idx === 0 ? "Selanjutnya" : `Urutan #${idx + 1}`}
                  </span>
                </div>
              ))}
              {waitingList.length === 0 && (
                <p className="text-slate-400 text-sm text-center py-8">
                  Belum ada antrian menunggu.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}