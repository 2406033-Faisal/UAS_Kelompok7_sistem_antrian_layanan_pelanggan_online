import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { pool } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import { ResultSetHeader } from "mysql2";

async function checkAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) return null;
  const user = await verifyToken(token);
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak. Khusus Admin." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const { name, service_id, is_active } = await req.json();
    const counterName = String(name || "").trim();

    if (!counterName || !service_id) {
      return NextResponse.json(
        { error: "Nama loket dan jenis layanan wajib diisi." },
        { status: 400 }
      );
    }

    const [result] = await pool.query<ResultSetHeader>(
      "UPDATE counters SET name = ?, service_id = ?, is_active = ? WHERE id = ?",
      [counterName, Number(service_id), Boolean(is_active), id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Loket tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ message: "Loket berhasil diperbarui." });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal memperbarui loket." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak. Khusus Admin." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const [result] = await pool.query<ResultSetHeader>(
      "DELETE FROM counters WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Loket tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ message: "Loket berhasil dihapus." });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal menghapus loket." }, { status: 500 });
  }
}