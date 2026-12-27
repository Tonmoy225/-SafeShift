"use server";
import { randomUUID } from "node:crypto";
import { completeInspection, scheduleInspection } from "@/lib/safety";
import { findIndex, write } from "@/lib/session";

export async function newInspection(form: FormData) {
  await write("/inspections", (s, actor) => { s.inspections.unshift(scheduleInspection(actor, Object.fromEntries(form), randomUUID())); });
}
export async function finishInspection(form: FormData) {
  await write("/inspections", (s, actor) => {
    const i = findIndex(s.inspections, form.get("id"));
    s.inspections[i] = completeInspection(actor, s.inspections[i]);
  });
}
