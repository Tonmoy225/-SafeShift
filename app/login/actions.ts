"use server";
import { redirect } from "next/navigation";
import { endSession, startSession } from "@/lib/auth";

export async function login(form: FormData) {
  const ok = await startSession(String(form.get("userId")), String(form.get("password")));
  redirect(ok ? "/dashboard" : "/login?error=Wrong%20password");
}
export async function logout() {
  await endSession();
  redirect("/login");
}
