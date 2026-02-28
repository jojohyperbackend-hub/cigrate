import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

// GET — ambil semua entries by uid, atau by username (public profile)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const uid = searchParams.get("uid");
  const username = searchParams.get("username");

  if (!uid && !username) {
    return NextResponse.json({ error: "uid or username required" }, { status: 400 });
  }

  const query = supabase
    .from("cigratelog")
    .select("id, uid, email, username, count, notes, smoked_at, created_at")
    .order("smoked_at", { ascending: false });

  const { data, error } = uid
    ? await query.eq("uid", uid)
    : await query.eq("username", username!);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data });
}

// POST — tambah entry baru
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { uid, email, username, count, notes, smoked_at } = body;

  if (!uid || !email || !username || count === undefined || !smoked_at) {
    return NextResponse.json({ error: "uid, email, username, count, smoked_at required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("cigratelog")
    .insert([{ uid, email, username, count, notes: notes || null, smoked_at }])
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data }, { status: 201 });
}

// PUT — update entry by id
export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, uid, count, notes, smoked_at } = body;

  if (!id || !uid) {
    return NextResponse.json({ error: "id and uid required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("cigratelog")
    .update({ count, notes: notes || null, smoked_at })
    .eq("id", id)
    .eq("uid", uid) // pastikan hanya bisa edit milik sendiri
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data });
}

// DELETE — hapus entry by id
export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const uid = searchParams.get("uid");

  if (!id || !uid) {
    return NextResponse.json({ error: "id and uid required" }, { status: 400 });
  }

  const { error } = await supabase
    .from("cigratelog")
    .delete()
    .eq("id", id)
    .eq("uid", uid); // pastikan hanya bisa hapus milik sendiri

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ message: "deleted" });
}