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
      `SELECT c.id, c.name, c.service_id, c.is_active,
              s.name AS service_name, s.code_prefix
       FROM counters c
       JOIN services s ON c.service_id = s.id
       ORDER BY c.id ASC`
    );
    return NextResponse.json(rows);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal memuat data loket." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const admin = await checkAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak. Khusus Admin." }, { status: 403 });
  }

  try {
    const { name, service_id, is_active } = await req.json();
    const counterName = String(name || "").trim();

    if (!counterName || !service_id) {
      return NextResponse.json(
        { error: "Nama loket dan jenis layanan wajib diisi." },
        { status: 400 }
      );
    }

    const [result] = await pool.query<ResultSetHeader>(
      "INSERT INTO counters (name, service_id, is_active) VALUES (?, ?, ?)",
      [counterName, Number(service_id), is_active !== false]
    );

    return NextResponse.json(
      { message: "Loket berhasil ditambahkan.", id: result.insertId },
      { status: 201 }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal menambah loket." }, { status: 500 });
  }
}