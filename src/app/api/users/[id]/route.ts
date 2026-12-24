import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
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
    const { name, email, password, role } = await req.json();
    const userName = String(name || "").trim();
    const userEmail = String(email || "").trim();
    const userRole = role === "admin" ? "admin" : "petugas";

    if (!userName || !userEmail) {
      return NextResponse.json(
        { error: "Nama dan email wajib diisi." },
        { status: 400 }
      );
    }

    const [dup] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM users WHERE email = ? AND id != ?",
      [userEmail, id]
    );
    if (dup.length > 0) {
      return NextResponse.json(
        { error: "Email sudah digunakan pengguna lain." },
        { status: 409 }
      );
    }

    let sql = "UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?";
    const params: (string | number)[] = [userName, userEmail, userRole, id];

    if (password && String(password).trim().length > 0) {
      if (String(password).length < 6) {
        return NextResponse.json(
          { error: "Password baru minimal 6 karakter." },
          { status: 400 }
        );
      }
      const hashedPassword = await bcrypt.hash(String(password), 10);
      sql = "UPDATE users SET name = ?, email = ?, password = ?, role = ? WHERE id = ?";
      params.splice(2, 0, hashedPassword);
    }

    const [result] = await pool.query<ResultSetHeader>(sql, params);
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ message: "Data pengguna berhasil diperbarui." });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal memperbarui pengguna." }, { status: 500 });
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
    if (Number(id) === admin.id) {
      return NextResponse.json(
        { error: "Tidak dapat menghapus akun yang sedang digunakan." },
        { status: 400 }
      );
    }

    const [result] = await pool.query<ResultSetHeader>(
      "DELETE FROM users WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ message: "Pengguna berhasil dihapus." });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Gagal menghapus pengguna." }, { status: 500 });
  }
}
