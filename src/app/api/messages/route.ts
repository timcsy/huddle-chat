import { NextRequest, NextResponse } from "next/server";
import { ensureMessagesTable, getSql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const sql = getSql();
    await ensureMessagesTable(sql);
    const room = (request.nextUrl.searchParams.get("room") || "general").slice(0, 48);
    const after = Math.max(0, Number(request.nextUrl.searchParams.get("after") || 0));
    const rows = await sql`
      SELECT id, author, body, created_at AS "createdAt"
      FROM messages WHERE room = ${room} AND id > ${after}
      ORDER BY id ASC LIMIT 100
    `;
    return NextResponse.json({ messages: rows });
  } catch (error) {
    console.error("Unable to load messages", error);
    return NextResponse.json({ error: "目前無法載入訊息，請確認 Neon 資料庫設定。" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const sql = getSql();
    const payload = await request.json();
    const room = typeof payload.room === "string" ? payload.room.trim().slice(0, 48) : "general";
    const author = typeof payload.author === "string" ? payload.author.trim().slice(0, 32) : "";
    const body = typeof payload.body === "string" ? payload.body.trim().slice(0, 2000) : "";
    if (!author || !body) return NextResponse.json({ error: "名稱與訊息不可空白。" }, { status: 400 });
    await ensureMessagesTable(sql);
    const [message] = await sql`
      INSERT INTO messages (room, author, body)
      VALUES (${room || "general"}, ${author}, ${body})
      RETURNING id, author, body, created_at AS "createdAt"
    `;
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("Unable to send message", error);
    return NextResponse.json({ error: "訊息傳送失敗，請稍後再試。" }, { status: 500 });
  }
}
