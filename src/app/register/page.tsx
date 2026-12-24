"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ParticleBackground from "@/components/ParticleBackground";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"petugas" | "admin">("petugas");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Registrasi gagal.");
        return;
      }

      router.push("/login");
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-between p-4 md:p-8 overflow-hidden text-white">
      <ParticleBackground />

      <nav className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl px-5 py-3">
        <Link href="/" className="font-bold text-base tracking-tight">
          Sistem Antrian <span className="text-sky-400">Online</span>
        </Link>
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <Link
            href="/"
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
          >
            Ambil Antrian
          </Link>
          <Link
            href="/display"
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
          >
            Layar Monitor
          </Link>
        </div>
      </nav>

      <div className="relative z-10 w-full max-w-md mx-auto my-8 bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl p-8">
        <div className="mb-6 text-center">
          <span className="inline-block px-3 py-1 text-xs font-semibold tracking-wider uppercase rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 mb-3">
            Portal Staff
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Buat Akun Baru</h1>
          <p className="text-sm text-slate-300 mt-1">
            Pendaftaran Admin & Petugas Loket
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-200 mb-1.5">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition"
              placeholder="Masukkan Nama Lengkap"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-200 mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition"
              placeholder="nama@instansi.ac.id"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-200 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 pr-16 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition"
                placeholder="Minimal 6 karakter"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-sky-300 hover:text-sky-200 cursor-pointer"
              >
                {showPassword ? "Tutup" : "Lihat"}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-200 mb-1.5">
              Peran
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "petugas" | "admin")}
              className="w-full px-4 py-2.5 bg-slate-900/90 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition"
            >
              <option value="petugas">Petugas Loket</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 mt-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-semibold rounded-xl shadow-lg shadow-sky-500/25 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Menyimpan..." : "Daftar"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-300">
          Sudah punya akun?{" "}
          <Link href="/login" className="text-sky-400 hover:text-sky-300 hover:underline font-medium">
            Masuk di sini
          </Link>
        </p>
      </div>

      <footer className="relative z-10 text-center text-xs text-slate-400">
        Sistem Antrian Layanan Pelanggan Online
      </footer>
    </div>
  );
}
