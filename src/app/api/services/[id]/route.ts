import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { pool } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2";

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
    const { code_prefix, name, description, is_active } = await req.json();
    const prefix = String(code_prefix || "").trim().toUpperCase();
    const serviceName = String(name || "").trim();

    if (!prefix || !serviceName) {
      return NextResponse.json(
        { error: "Kode awalan dan nama layanan wajib diisi." },
        { status: 400 }
      );
    }

    const [dup] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM services WHERE code_prefix = ? AND id != ?",
      [prefix, id]
    );
    if (dup.length > 0) {
      return NextResponse.json(
        { error: `Kode awalan "${prefix}" sudah dipakai layanan lain.` },
        { status: 409 }
      );
    }

    const [result] = await pool.query<ResultSetHeader>(
      "UPDATE services SET code_prefix = ?, name = ?, description = ?, is_active = ? WHERE id = ?",
      [prefix, serviceName, description ? String(description).trim() : null, Boolean(is_active), id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Layanan tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ message: "Layanan berhasil diperbarui." });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal memperbarui layanan." }, { status: 500 });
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
      "DELETE FROM services WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Layanan tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ message: "Layanan berhasil dihapus." });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal menghapus layanan." }, { status: 500 });
  }
}