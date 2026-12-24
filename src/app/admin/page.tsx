"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ParticleBackground from "@/components/ParticleBackground";
import QueueCharts from "@/components/QueueCharts";

interface Service {
  id: number;
  code_prefix: string;
  name: string;
  description: string | null;
  is_active: number | boolean;
}

interface Counter {
  id: number;
  name: string;
  service_id: number;
  service_name: string;
  code_prefix: string;
  is_active: number | boolean;
}

interface UserItem {
  id: number;
  name: string;
  email: string;
  role: "admin" | "petugas";
  created_at: string;
}

interface QueueItem {
  id: number;
  service_id: number;
  status: "waiting" | "called" | "completed" | "skipped";
  created_at: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<{ name: string; role: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"layanan" | "users">("layanan");

  const [services, setServices] = useState<Service[]>([]);
  const [counters, setCounters] = useState<Counter[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [queues, setQueues] = useState<QueueItem[]>([]);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // State Form Layanan
  const [editServiceId, setEditServiceId] = useState<number | null>(null);
  const [codePrefix, setCodePrefix] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [serviceDesc, setServiceDesc] = useState("");
  const [serviceActive, setServiceActive] = useState(true);

  // State Form Loket
  const [editCounterId, setEditCounterId] = useState<number | null>(null);
  const [counterName, setCounterName] = useState("");
  const [counterServiceId, setCounterServiceId] = useState<string>("");
  const [counterActive, setCounterActive] = useState(true);

  // State Form Pengguna
  const [editUserId, setEditUserId] = useState<number | null>(null);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userRole, setUserRole] = useState<"admin" | "petugas">("petugas");

  async function fetchData() {
    const [sRes, cRes, uRes, qRes] = await Promise.all([
      fetch("/api/services"),
      fetch("/api/counters"),
      fetch("/api/users"),
      fetch("/api/queues"),
    ]);

    if (sRes.ok) {
      const sData: Service[] = await sRes.json();
      setServices(sData);
      if (sData.length > 0 && !counterServiceId) {
        setCounterServiceId(String(sData[0].id));
      }
    }
    if (cRes.ok) setCounters(await cRes.json());
    if (uRes.ok) setUsers(await uRes.json());
    if (qRes.ok) setQueues(await qRes.json());
  }

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setCurrentUser(data.user);
      });
    fetchData();
    const timer = setInterval(() => {
      fetch("/api/queues")
        .then((r) => (r.ok ? r.json() : []))
        .then((q) => Array.isArray(q) && setQueues(q));
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  // Submit Layanan (Tambah / Edit)
  async function handleServiceSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    const url = editServiceId ? `/api/services/${editServiceId}` : "/api/services";
    const method = editServiceId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code_prefix: codePrefix,
        name: serviceName,
        description: serviceDesc,
        is_active: serviceActive,
      }),
    });
    const data = await res.json();

    if (!res.ok) {
      setMessage({ type: "err", text: data.error || "Gagal menyimpan layanan." });
      return;
    }

    setMessage({ type: "ok", text: data.message });
    resetServiceForm();
    fetchData();
  }

  function resetServiceForm() {
    setEditServiceId(null);
    setCodePrefix("");
    setServiceName("");
    setServiceDesc("");
    setServiceActive(true);
  }

  function startEditService(s: Service) {
    setEditServiceId(s.id);
    setCodePrefix(s.code_prefix);
    setServiceName(s.name);
    setServiceDesc(s.description || "");
    setServiceActive(Boolean(s.is_active));
  }

  async function handleDeleteService(id: number) {
    if (!confirm("Hapus layanan ini? Loket & antrian terkait juga akan terhapus.")) return;
    const res = await fetch(`/api/services/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setMessage({ type: "err", text: data.error });
      return;
    }
    setMessage({ type: "ok", text: data.message });
    fetchData();
  }

  // Submit Loket (Tambah / Edit)
  async function handleCounterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    const url = editCounterId ? `/api/counters/${editCounterId}` : "/api/counters";
    const method = editCounterId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: counterName,
        service_id: Number(counterServiceId),
        is_active: counterActive,
      }),
    });
    const data = await res.json();

    if (!res.ok) {
      setMessage({ type: "err", text: data.error || "Gagal menyimpan loket." });
      return;
    }

    setMessage({ type: "ok", text: data.message });
    resetCounterForm();
    fetchData();
  }

  function resetCounterForm() {
    setEditCounterId(null);
    setCounterName("");
    setCounterActive(true);
  }

  function startEditCounter(c: Counter) {
    setEditCounterId(c.id);
    setCounterName(c.name);
    setCounterServiceId(String(c.service_id));
    setCounterActive(Boolean(c.is_active));
  }

  async function handleDeleteCounter(id: number) {
    if (!confirm("Hapus loket ini?")) return;
    const res = await fetch(`/api/counters/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setMessage({ type: "err", text: data.error });
      return;
    }
    setMessage({ type: "ok", text: data.message });
    fetchData();
  }

  // Submit User (Tambah / Edit)
  async function handleUserSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    const url = editUserId ? `/api/users/${editUserId}` : "/api/users";
    const method = editUserId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: userName,
        email: userEmail,
        password: userPassword,
        role: userRole,
      }),
    });
    const data = await res.json();

    if (!res.ok) {
      setMessage({ type: "err", text: data.error || "Gagal menyimpan pengguna." });
      return;
    }

    setMessage({ type: "ok", text: data.message });
    resetUserForm();
    fetchData();
  }

  function resetUserForm() {
    setEditUserId(null);
    setUserName("");
    setUserEmail("");
    setUserPassword("");
    setUserRole("petugas");
  }

  function startEditUser(u: UserItem) {
    setEditUserId(u.id);
    setUserName(u.name);
    setUserEmail(u.email);
    setUserPassword("");
    setUserRole(u.role);
  }

  async function handleDeleteUser(id: number) {
    if (!confirm("Hapus pengguna ini?")) return;
    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setMessage({ type: "err", text: data.error });
      return;
    }
    setMessage({ type: "ok", text: data.message });
    fetchData();
  }

  const totalToday = queues.length;
  const waitingCount = queues.filter((q) => q.status === "waiting").length;
  const calledCount = queues.filter((q) => q.status === "called").length;
  const completedCount = queues.filter((q) => q.status === "completed").length;

  return (
    <div className="relative min-h-screen text-white p-4 md:p-6 lg:p-8 overflow-x-hidden">
      <ParticleBackground />

      <div className="relative z-10 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center font-extrabold text-lg">
              A
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold">Dashboard Admin</h1>
                {currentUser && (
                  <span className="px-2.5 py-0.5 text-xs rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30">
                    {currentUser.name} ({currentUser.role})
                  </span>
                )}
              </div>
              <p className="text-xs md:text-sm text-slate-300">
                Pusat kendali layanan, loket, pengguna, dan statistik antrian
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="px-3.5 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              Ambil Antrian
            </Link>
            <Link
              href="/petugas"
              className="px-3.5 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              Panel Petugas
            </Link>
            <Link
              href="/display"
              className="px-3.5 py-2 text-sm rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              Layar Monitor
            </Link>
            <Link
              href="/laporan"
              className="px-3.5 py-2 text-sm rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/30 transition"
            >
              Laporan Harian
            </Link>
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 text-sm font-medium rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/30 transition cursor-pointer"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Live KPI + Beban Layanan */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5">
              <p className="text-xs text-slate-300">Total Hari Ini</p>
              <p className="text-3xl font-extrabold mt-1">{totalToday}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-xl border border-amber-400/30 rounded-2xl p-5">
              <p className="text-xs text-amber-300">Menunggu</p>
              <p className="text-3xl font-extrabold text-amber-300 mt-1">{waitingCount}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-xl border border-sky-400/30 rounded-2xl p-5">
              <p className="text-xs text-sky-300">Sedang Dilayani</p>
              <p className="text-3xl font-extrabold text-sky-300 mt-1">{calledCount}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-xl border border-emerald-400/30 rounded-2xl p-5">
              <p className="text-xs text-emerald-300">Selesai</p>
              <p className="text-3xl font-extrabold text-emerald-300 mt-1">{completedCount}</p>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-sky-300 mb-3">
              Beban Antrian per Layanan (Hari Ini)
            </h2>
            <div className="space-y-2.5">
              {services.map((s) => {
                const count = queues.filter((q) => q.service_id === s.id).length;
                const pct = totalToday > 0 ? Math.round((count / totalToday) * 100) : 0;
                return (
                  <div key={s.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-200 font-medium">
                        [{s.code_prefix}] {s.name}
                      </span>
                      <span className="text-slate-300">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-900/70 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              {services.length === 0 && (
                <p className="text-xs text-slate-400">Belum ada data layanan.</p>
              )}
            </div>
          </div>
        </section>

        {/* Grafik Antrian */}
        <QueueCharts queues={queues} titleSuffix="Hari Ini" />

        {message && (
          <div
            className={`p-4 rounded-xl border text-sm ${
              message.type === "ok"
                ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                : "bg-red-500/20 border-red-400/40 text-red-200"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Tab Switcher */}
        <div className="flex gap-2 border-b border-white/15 pb-3">
          <button
            onClick={() => setActiveTab("layanan")}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeTab === "layanan"
                ? "bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-lg shadow-sky-500/20"
                : "bg-white/10 text-slate-300 hover:bg-white/20"
            }`}
          >
            Manajemen Layanan & Loket
          </button>
          <button
            onClick={() => setActiveTab("users")}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeTab === "users"
                ? "bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-lg shadow-sky-500/20"
                : "bg-white/10 text-slate-300 hover:bg-white/20"
            }`}
          >
            Manajemen Pengguna ({users.length})
          </button>
        </div>

        {activeTab === "layanan" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* BAGIAN 1: MANAJEMEN LAYANAN */}
            <section className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl space-y-5">
              <h2 className="text-lg font-semibold text-sky-300">
                {editServiceId ? "Edit Layanan" : "Tambah Jenis Layanan"}
              </h2>

              <form onSubmit={handleServiceSubmit} className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Kode Awalan</label>
                    <input
                      type="text"
                      required
                      maxLength={5}
                      value={codePrefix}
                      onChange={(e) => setCodePrefix(e.target.value.toUpperCase())}
                      placeholder="A"
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-slate-300 mb-1">Nama Layanan</label>
                    <input
                      type="text"
                      required
                      value={serviceName}
                      onChange={(e) => setServiceName(e.target.value)}
                      placeholder="Customer Service"
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Deskripsi (Opsional)</label>
                  <input
                    type="text"
                    value={serviceDesc}
                    onChange={(e) => setServiceDesc(e.target.value)}
                    placeholder="Layanan informasi & pengaduan"
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={serviceActive}
                    onChange={(e) => setServiceActive(e.target.checked)}
                    className="rounded"
                  />
                  Layanan Aktif
                </label>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 rounded-xl text-sm font-semibold transition cursor-pointer"
                  >
                    {editServiceId ? "Simpan Perubahan" : "Tambah Layanan"}
                  </button>
                  {editServiceId && (
                    <button
                      type="button"
                      onClick={resetServiceForm}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-sm transition cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>

              <div className="overflow-x-auto pt-2">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-300 border-b border-white/20">
                    <tr>
                      <th className="py-2 pr-3">Kode</th>
                      <th className="py-2 pr-3">Layanan</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {services.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-bold text-sky-300">{s.code_prefix}</td>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium">{s.name}</div>
                          {s.description && (
                            <div className="text-xs text-slate-400">{s.description}</div>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`px-2 py-0.5 text-xs rounded-full ${
                              s.is_active
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-slate-500/30 text-slate-300"
                            }`}
                          >
                            {s.is_active ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td className="py-2.5 text-right space-x-2">
                          <button
                            onClick={() => startEditService(s)}
                            className="text-xs text-sky-300 hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteService(s.id)}
                            className="text-xs text-red-300 hover:underline cursor-pointer"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                    {services.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-slate-400">
                          Belum ada layanan.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* BAGIAN 2: MANAJEMEN LOKET */}
            <section className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl space-y-5">
              <h2 className="text-lg font-semibold text-indigo-300">
                {editCounterId ? "Edit Loket" : "Tambah Loket"}
              </h2>

              <form onSubmit={handleCounterSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Nama Loket</label>
                  <input
                    type="text"
                    required
                    value={counterName}
                    onChange={(e) => setCounterName(e.target.value)}
                    placeholder="Loket 1"
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Layanan yang Ditangani</label>
                  <select
                    required
                    value={counterServiceId}
                    onChange={(e) => setCounterServiceId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900/90 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <option value="" disabled>
                      -- Pilih Layanan --
                    </option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.code_prefix}] {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={counterActive}
                    onChange={(e) => setCounterActive(e.target.checked)}
                    className="rounded"
                  />
                  Loket Aktif
                </label>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={services.length === 0}
                    className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 rounded-xl text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
                  >
                    {editCounterId ? "Simpan Perubahan" : "Tambah Loket"}
                  </button>
                  {editCounterId && (
                    <button
                      type="button"
                      onClick={resetCounterForm}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-sm transition cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>

              <div className="overflow-x-auto pt-2">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-300 border-b border-white/20">
                    <tr>
                      <th className="py-2 pr-3">Loket</th>
                      <th className="py-2 pr-3">Layanan</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {counters.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-3 font-medium">{c.name}</td>
                        <td className="py-2.5 pr-3 text-slate-200">
                          <span className="text-sky-300 font-semibold">[{c.code_prefix}]</span>{" "}
                          {c.service_name}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`px-2 py-0.5 text-xs rounded-full ${
                              c.is_active
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-slate-500/30 text-slate-300"
                            }`}
                          >
                            {c.is_active ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td className="py-2.5 text-right space-x-2">
                          <button
                            onClick={() => startEditCounter(c)}
                            className="text-xs text-sky-300 hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteCounter(c.id)}
                            className="text-xs text-red-300 hover:underline cursor-pointer"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                    {counters.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-slate-400">
                          Belum ada loket.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          /* TAB 2: MANAJEMEN PENGGUNA (CRUD USERS) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl space-y-4">
              <h2 className="text-lg font-semibold text-sky-300">
                {editUserId ? "Edit Pengguna" : "Tambah Admin / Petugas"}
              </h2>

              <form onSubmit={handleUserSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="Budi Santoso"
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    placeholder="budi@instansi.ac.id"
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    {editUserId ? "Password Baru (Kosongkan jika tidak diubah)" : "Password"}
                  </label>
                  <input
                    type="password"
                    required={!editUserId}
                    minLength={6}
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Peran</label>
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value as "admin" | "petugas")}
                    className="w-full px-3 py-2 bg-slate-900/90 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                  >
                    <option value="petugas">Petugas Loket</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 rounded-xl text-sm font-semibold transition cursor-pointer"
                  >
                    {editUserId ? "Simpan Perubahan" : "Tambah Pengguna"}
                  </button>
                  {editUserId && (
                    <button
                      type="button"
                      onClick={resetUserForm}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-sm transition cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="lg:col-span-7 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-6 shadow-xl overflow-x-auto">
              <h2 className="text-lg font-semibold text-indigo-300 mb-4">
                Daftar Akun Terdaftar
              </h2>
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-300 border-b border-white/20">
                  <tr>
                    <th className="py-2 pr-3">Nama</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Peran</th>
                    <th className="py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-3 font-medium">{u.name}</td>
                      <td className="py-3 pr-3 text-slate-300">{u.email}</td>
                      <td className="py-3 pr-3">
                        <span
                          className={`px-2.5 py-0.5 text-xs rounded-full capitalize ${
                            u.role === "admin"
                              ? "bg-purple-500/20 text-purple-300 border border-purple-400/30"
                              : "bg-sky-500/20 text-sky-300 border border-sky-400/30"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-2">
                        <button
                          onClick={() => startEditUser(u)}
                          className="text-xs text-sky-300 hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="text-xs text-red-300 hover:underline cursor-pointer"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        Belum ada data pengguna.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
