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

interface Ticket {
  id: number;
  ticket_code: string;
  service_name: string;
  waiting_ahead: number;
}

export default function HomePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/services")
      .then((res) => res.json())
      .then((data: Service[]) => {
        if (Array.isArray(data)) {
          setServices(data.filter((s) => Boolean(s.is_active)));
        }
      })
      .catch(() => setError("Gagal memuat daftar layanan."));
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
      setTicket(data);
    } catch {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="relative min-h-screen text-white p-4 md:p-8 flex flex-col">
      <ParticleBackground />

      <nav className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl px-5 py-3.5 mb-8">
        <div className="font-bold text-lg tracking-tight">
          Sistem Antrian <span className="text-sky-400">Online</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Link
            href="/display"
            className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
          >
            Layar Monitor
          </Link>
          <Link
            href="/login"
            className="px-3.5 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-400/30 transition"
          >
            Login Petugas
          </Link>
        </div>
      </nav>

      <main className="relative z-10 max-w-5xl w-full mx-auto flex-1 flex flex-col justify-center">
        {ticket ? (
          <div className="max-w-md w-full mx-auto bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 text-center shadow-2xl">
            <span className="inline-block px-3 py-1 text-xs uppercase tracking-wider rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-3">
              Nomor Antrian Anda
            </span>
            <div className="text-6xl font-extrabold tracking-tight text-sky-300 my-4">
              {ticket.ticket_code}
            </div>
            <p className="text-lg font-semibold">{ticket.service_name}</p>
            <p className="text-sm text-slate-300 mt-2">
              Sisa antrian di depan Anda:{" "}
              <span className="font-bold text-white">{ticket.waiting_ahead}</span> orang
              {" "}(estimasi ~{ticket.waiting_ahead * 5} menit)
            </p>

            <div className="mt-6 flex gap-3 justify-center">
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
        ) : (
          <div>
            <div className="text-center mb-8">
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                Silakan Pilih Layanan
              </h1>
              <p className="text-slate-300 mt-2">
                Klik layanan yang Anda butuhkan untuk mendapatkan nomor antrian hari ini
              </p>
            </div>

            {error && (
              <div className="max-w-xl mx-auto mb-6 p-3 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-sm text-center">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {services.map((s) => (
                <div
                  key={s.id}
                  className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 flex flex-col justify-between shadow-xl hover:border-sky-400/50 transition"
                >
                  <div>
                    <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-400/30 font-bold text-xl mb-4">
                      {s.code_prefix}
                    </span>
                    <h2 className="text-xl font-bold">{s.name}</h2>
                    <p className="text-sm text-slate-300 mt-1.5">
                      {s.description || "Layanan pelanggan umum"}
                    </p>
                  </div>

                  <button
                    onClick={() => handleTakeQueue(s.id)}
                    disabled={loadingId === s.id}
                    className="mt-6 w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 font-semibold text-sm shadow-lg shadow-sky-500/20 transition disabled:opacity-50 cursor-pointer"
                  >
                    {loadingId === s.id ? "Memproses..." : "Ambil Nomor Antrian"}
                  </button>
                </div>
              ))}

              {services.length === 0 && (
                <div className="col-span-full text-center text-slate-400 py-10">
                  Belum ada layanan aktif. Silakan tambahkan melalui Dashboard Admin.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}