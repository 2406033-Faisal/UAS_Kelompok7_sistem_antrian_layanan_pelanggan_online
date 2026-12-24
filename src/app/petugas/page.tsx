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
  completed_at: string | null;
}

export default function PetugasPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<{ name: string; role: string } | null>(null);
  const [counters, setCounters] = useState<Counter[]>([]);
  const [selectedCounterId, setSelectedCounterId] = useState<string>("");
  const [queues, setQueues] = useState<QueueItem[]>([]);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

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
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setCurrentUser(data.user);
      });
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
  const serviceQueues = activeCounter
    ? queues.filter((q) => q.service_id === activeCounter.service_id)
    : [];
  const waitingList = serviceQueues.filter((q) => q.status === "waiting");
  const completedToday = serviceQueues.filter((q) => q.status === "completed");
  const skippedToday = serviceQueues.filter((q) => q.status === "skipped");
  const recentHistory = serviceQueues
    .filter((q) => q.status === "completed" || q.status === "skipped")
    .slice(-8)
    .reverse();

  async function handleCallNext() {
    if (!selectedCounterId) return;
    setNotice(null);
    const res = await fetch("/api/queues/call", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ counter_id: Number(selectedCounterId) }),
    });
    const data = await res.json();
    setNotice({ type: res.ok ? "ok" : "err", text: data.message || data.error });
    loadQueues();
  }

  async function handleAction(queueId: number, action: "recall" | "complete" | "skip") {
    setNotice(null);
    const res = await fetch(`/api/queues/${queueId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    setNotice({ type: res.ok ? "ok" : "err", text: data.message || data.error });
    loadQueues();
  }

  return (
    <div className="relative min-h-screen text-white p-4 md:p-6 lg:p-8">
      <ParticleBackground />

      <div className="relative z-10 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center font-extrabold text-lg">
              P
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold">Panel Petugas Loket</h1>
                {currentUser && (
                  <span className="px-2.5 py-0.5 text-xs rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30">
                    {currentUser.name} ({currentUser.role})
                  </span>
                )}
              </div>
              <p className="text-xs md:text-sm text-slate-300">
                Kendali pemanggilan antrian & pemantauan loket hari ini
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {currentUser?.role === "admin" && (
              <Link
                href="/admin"
                className="px-3.5 py-2 text-sm rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-400/30 transition"
              >
                Dashboard Admin
              </Link>
            )}
            <Link
              href="/laporan"
              className="px-3.5 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              Laporan Harian
            </Link>
            <Link
              href="/display"
              className="px-3.5 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              Layar Monitor
            </Link>
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 text-sm rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/30 transition cursor-pointer"
            >
              Logout
            </button>
          </div>
        </header>

        {/* KPI Cards for Selected Service */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5">
            <p className="text-xs text-slate-300">Total Layanan Ini</p>
            <p className="text-3xl font-extrabold mt-1">{serviceQueues.length}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-xl border border-amber-400/30 rounded-2xl p-5">
            <p className="text-xs text-amber-300">Menunggu</p>
            <p className="text-3xl font-extrabold text-amber-300 mt-1">{waitingList.length}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-xl border border-emerald-400/30 rounded-2xl p-5">
            <p className="text-xs text-emerald-300">Selesai Dilayani</p>
            <p className="text-3xl font-extrabold text-emerald-300 mt-1">{completedToday.length}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-xl border border-red-400/30 rounded-2xl p-5">
            <p className="text-xs text-red-300">Dilewati</p>
            <p className="text-3xl font-extrabold text-red-300 mt-1">{skippedToday.length}</p>
          </div>
        </section>

        {notice && (
          <div
            className={`p-3.5 rounded-xl border text-sm ${
              notice.type === "ok"
                ? "bg-sky-500/20 border-sky-400/40 text-sky-200"
                : "bg-red-500/20 border-red-400/40 text-red-200"
            }`}
          >
            {notice.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Panel Kontrol */}
          <section className="lg:col-span-5 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 space-y-5 shadow-xl">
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

            <div className="bg-slate-950/50 border border-white/15 rounded-2xl p-6 text-center">
              <p className="text-xs uppercase tracking-widest text-slate-400">
                Sedang Dilayani
              </p>
              <div className="text-6xl font-black text-sky-300 my-4 tracking-tight">
                {currentCalled ? currentCalled.ticket_code : "---"}
              </div>

              {currentCalled ? (
                <div className="flex flex-wrap gap-2 justify-center mt-4">
                  <button
                    onClick={() => handleAction(currentCalled.id, "recall")}
                    className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/30 text-sm font-medium cursor-pointer transition"
                  >
                    Panggil Ulang
                  </button>
                  <button
                    onClick={() => handleAction(currentCalled.id, "complete")}
                    className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 text-sm font-medium cursor-pointer transition"
                  >
                    Selesai
                  </button>
                  <button
                    onClick={() => handleAction(currentCalled.id, "skip")}
                    className="px-4 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/30 text-sm font-medium cursor-pointer transition"
                  >
                    Lewati
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Belum ada nomor aktif di loket ini.
                </p>
              )}
            </div>

            <button
              onClick={handleCallNext}
              disabled={!selectedCounterId || waitingList.length === 0}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 font-bold shadow-lg shadow-sky-500/25 transition disabled:opacity-40 cursor-pointer"
            >
              Panggil Antrian Berikutnya ({waitingList.length} menunggu)
            </button>
          </section>

          {/* Daftar Antrian Menunggu */}
          <section className="lg:col-span-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-sky-300">
                Antrian Menunggu
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300">
                {activeCounter ? activeCounter.service_name : "-"}
              </span>
            </div>
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1 flex-1">
              {waitingList.map((q, idx) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-900/55 border border-white/10"
                >
                  <span className="font-bold text-lg text-sky-300">{q.ticket_code}</span>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full ${
                      idx === 0
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                        : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {idx === 0 ? "Selanjutnya" : `Urutan #${idx + 1}`}
                  </span>
                </div>
              ))}
              {waitingList.length === 0 && (
                <p className="text-slate-400 text-sm text-center py-12">
                  Belum ada antrian menunggu.
                </p>
              )}
            </div>
          </section>

          {/* Riwayat Selesai / Dilewati */}
          <section className="lg:col-span-3 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl flex flex-col">
            <h2 className="text-base font-semibold text-indigo-300 mb-4">
              Riwayat Terakhir
            </h2>
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1 flex-1">
              {recentHistory.map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900/55 border border-white/10"
                >
                  <span className="font-semibold text-sm text-white">{q.ticket_code}</span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full ${
                      q.status === "completed"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-red-500/20 text-red-300"
                    }`}
                  >
                    {q.status === "completed" ? "Selesai" : "Dilewati"}
                  </span>
                </div>
              ))}
              {recentHistory.length === 0 && (
                <p className="text-slate-400 text-sm text-center py-12">
                  Belum ada riwayat hari ini.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
