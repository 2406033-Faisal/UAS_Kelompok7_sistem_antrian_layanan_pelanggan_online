import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { pool } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const user = token ? await verifyToken(token) : null;

  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  try {
    const { counter_id } = await req.json();
    if (!counter_id) {
      return NextResponse.json({ error: "Loket wajib dipilih." }, { status: 400 });
    }

    const [counters] = await pool.query<RowDataPacket[]>(
      "SELECT id, name, service_id FROM counters WHERE id = ? AND is_active = TRUE",
      [Number(counter_id)]
    );

    if (counters.length === 0) {
      return NextResponse.json({ error: "Loket tidak ditemukan atau nonaktif." }, { status: 404 });
    }

    const counter = counters[0];

    // Selesaikan antrian yang sebelumnya masih berstatus 'called' di loket ini (jika ada)
    await pool.query(
      "UPDATE queues SET status = 'completed', completed_at = NOW() WHERE counter_id = ? AND queue_date = CURDATE() AND status = 'called'",
      [counter.id]
    );

    // Ambil antrian 'waiting' tertua hari ini untuk layanan loket ini
    const [nextQueues] = await pool.query<RowDataPacket[]>(
      "SELECT id, ticket_code FROM queues WHERE service_id = ? AND queue_date = CURDATE() AND status = 'waiting' ORDER BY queue_number ASC LIMIT 1",
      [counter.service_id]
    );

    if (nextQueues.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada antrian yang menunggu untuk layanan ini." },
        { status: 404 }
      );
    }

    const nextQueue = nextQueues[0];

    await pool.query<ResultSetHeader>(
      "UPDATE queues SET status = 'called', counter_id = ?, called_at = NOW() WHERE id = ?",
      [counter.id, nextQueue.id]
    );

    return NextResponse.json({
      message: `Memanggil nomor ${nextQueue.ticket_code} ke ${counter.name}`,
      ticket_code: nextQueue.ticket_code,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal memanggil antrian." }, { status: 500 });
  }
}