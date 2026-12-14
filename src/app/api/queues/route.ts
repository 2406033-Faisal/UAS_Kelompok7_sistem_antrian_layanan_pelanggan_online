import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date"); // Opsional: YYYY-MM-DD
    const serviceId = searchParams.get("service_id");

    let query = `
      SELECT q.id, q.service_id, q.counter_id, q.queue_number, q.ticket_code,
             q.queue_date, q.status, q.called_at, q.completed_at, q.created_at,
             s.name AS service_name, s.code_prefix,
             c.name AS counter_name
      FROM queues q
      JOIN services s ON q.service_id = s.id
      LEFT JOIN counters c ON q.counter_id = c.id
      WHERE q.queue_date = ${date ? "?" : "CURDATE()"}
    `;
    const params: (string | number)[] = [];
    if (date) params.push(date);

    if (serviceId) {
      query += " AND q.service_id = ?";
      params.push(Number(serviceId));
    }

    query += " ORDER BY q.id ASC";

    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return NextResponse.json(rows);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal memuat data antrian." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { service_id } = await req.json();
    if (!service_id) {
      return NextResponse.json({ error: "Layanan wajib dipilih." }, { status: 400 });
    }

    const [services] = await pool.query<RowDataPacket[]>(
      "SELECT id, code_prefix, name, is_active FROM services WHERE id = ?",
      [Number(service_id)]
    );

    if (services.length === 0 || !services[0].is_active) {
      return NextResponse.json(
        { error: "Layanan tidak ditemukan atau sedang nonaktif." },
        { status: 404 }
      );
    }

    const service = services[0];

    // Hitung nomor urut otomatis yang reset setiap pergantian hari
    const [maxRows] = await pool.query<RowDataPacket[]>(
      "SELECT COALESCE(MAX(queue_number), 0) + 1 AS next_number FROM queues WHERE service_id = ? AND queue_date = CURDATE()",
      [service.id]
    );
    const nextNumber: number = maxRows[0].next_number;
    const ticketCode = `${service.code_prefix}-${String(nextNumber).padStart(3, "0")}`;

    // Hitung jumlah antrian menunggu di depan
    const [waitRows] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS waiting_count FROM queues WHERE service_id = ? AND queue_date = CURDATE() AND status = 'waiting'",
      [service.id]
    );
    const waitingAhead: number = waitRows[0].waiting_count;

    const [result] = await pool.query<ResultSetHeader>(
      "INSERT INTO queues (service_id, queue_number, ticket_code, queue_date, status) VALUES (?, ?, ?, CURDATE(), 'waiting')",
      [service.id, nextNumber, ticketCode]
    );

    return NextResponse.json(
      {
        id: result.insertId,
        ticket_code: ticketCode,
        queue_number: nextNumber,
        service_name: service.name,
        waiting_ahead: waitingAhead,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal mengambil nomor antrian." }, { status: 500 });
  }
}