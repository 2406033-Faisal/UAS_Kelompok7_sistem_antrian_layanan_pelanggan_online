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

export async function GET() {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT id, code_prefix, name, description, is_active, created_at FROM services ORDER BY code_prefix ASC"
    );
    return NextResponse.json(rows);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal memuat data layanan." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak. Khusus Admin." }, { status: 403 });
  }

  try {
    const { code_prefix, name, description, is_active } = await req.json();
    const prefix = String(code_prefix || "").trim().toUpperCase();
    const serviceName = String(name || "").trim();

    if (!prefix || !serviceName) {
      return NextResponse.json(
        { error: "Kode awalan dan nama layanan wajib diisi." },
        { status: 400 }
      );
    }

    if (prefix.length > 5) {
      return NextResponse.json(
        { error: "Kode awalan maksimal 5 karakter." },
        { status: 400 }
      );
    }

    const [existing] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM services WHERE code_prefix = ?",
      [prefix]
    );
    if (existing.length > 0) {
      return NextResponse.json(
        { error: `Kode awalan "${prefix}" sudah dipakai.` },
        { status: 409 }
      );
    }

    const [result] = await pool.query<ResultSetHeader>(
      "INSERT INTO services (code_prefix, name, description, is_active) VALUES (?, ?, ?, ?)",
      [prefix, serviceName, description ? String(description).trim() : null, is_active !== false]
    );

    return NextResponse.json(
      { message: "Layanan berhasil ditambahkan.", id: result.insertId },
      { status: 201 }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal menambah layanan." }, { status: 500 });
  }
}