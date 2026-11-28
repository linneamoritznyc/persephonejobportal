"use server";
import { createClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth";

export async function setPassword(fd: FormData): Promise<{ ok: boolean; msg: string }> {
  await requireOwner();
  const password = String(fd.get("password") ?? "");
  if (password.length < 10) return { ok: false, msg: "Use at least 10 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false, msg: `Could not set the password: ${error.message}` };
  return { ok: true, msg: "Password saved. You can now sign in with it in any browser." };
}
