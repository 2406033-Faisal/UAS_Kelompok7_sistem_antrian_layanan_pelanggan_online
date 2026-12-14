import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { pool } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import { ResultSetHeader } from "mysql2";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const user = token ? await verifyToken(token) : null;

  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const { action } = await req.json();

    let sql = "";
    if (action === "recall") {
      sql = "UPDATE queues SET called_at = NOW() WHERE id = ? AND status = 'called'";
    } else if (action === "complete") {
      sql = "UPDATE queues SET status = 'completed', completed_at = NOW() WHERE id = ?";
    } else if (action === "skip") {
      sql = "UPDATE queues SET status = 'skipped' WHERE id = ?";
    } else {
      return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
    }

    const [result] = await pool.query<ResultSetHeader>(sql, [id]);
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Antrian tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ message: "Status antrian berhasil diperbarui." });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal memperbarui status antrian." }, { status: 500 });
  }
}