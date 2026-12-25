"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { currentUser, endSession, startSession } from "@/lib/auth";
import { readHazards, writeHazards } from "@/lib/db";
import { assignAction, createHazard } from "@/lib/domain";
import { today } from "@/lib/today";

const fail = (error: unknown) => "/?error=" + encodeURIComponent(error instanceof Error ? error.message : "Failed");

export async function login(form: FormData) {
  const ok = await startSession(String(form.get("userId")), String(form.get("password")));
  redirect(ok ? "/" : "/?error=Wrong%20password");
}
export async function logout() {
  await endSession();
  redirect("/");
}
export async function report(form: FormData) {
  const actor = await currentUser();
  if (!actor) redirect("/");
  let target = "/";
  try {
    const hazard = createHazard(actor, Object.fromEntries(form), randomUUID(), new Date());
    await writeHazards([hazard, ...(await readHazards())]);
  } catch (error) { target = fail(error); }
  redirect(target);
}
export async function assign(form: FormData) {
  const actor = await currentUser();
  if (!actor) redirect("/");
  let target = "/";
  try {
    const all = await readHazards();
    const hazard = all.find((h) => h.id === form.get("hazardId"));
    if (!hazard) throw new Error("Hazard not found");
    const updated = assignAction(actor, hazard, Object.fromEntries(form), today());
    await writeHazards(all.map((h) => (h.id === updated.id ? updated : h)));
  } catch (error) { target = fail(error); }
  redirect(target);
}
