import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { users, type User } from "./domain";

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(name + " is missing. Copy .env.example to .env.local");
  return v;
}
const sign = (v: string) => createHmac("sha256", env("SESSION_SECRET")).update(v).digest("hex");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function startSession(userId: string, password: string) {
  const user = users.find((u) => u.id === userId);
  if (!user || !same(sign(password), sign(env("DEMO_PASSWORD")))) return false;
  const body = user.id + "." + (Date.now() + 8 * 3600_000);
  (await cookies()).set("session", body + "." + sign(body), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  return true;
}
export async function endSession() {
  (await cookies()).delete("session");
}
export async function currentUser(): Promise<User | null> {
  const [id, expires, mac] = ((await cookies()).get("session")?.value ?? "").split(".");
  if (!mac || !same(mac, sign(id + "." + expires)) || Number(expires) < Date.now()) return null;
  return users.find((u) => u.id === id) ?? null;
}
