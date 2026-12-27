"use server";
import { randomUUID } from "node:crypto";
import { assignAction, createHazard } from "@/lib/domain";
import { findIndex, write } from "@/lib/session";
import { today } from "@/lib/today";

export async function report(form: FormData) {
  await write("/hazards", (s, actor) => { s.hazards.unshift(createHazard(actor, Object.fromEntries(form), randomUUID(), new Date())); });
}
export async function assign(form: FormData) {
  await write("/hazards", (s, actor) => {
    const i = findIndex(s.hazards, form.get("hazardId"));
    s.hazards[i] = assignAction(actor, s.hazards[i], Object.fromEntries(form), today());
  });
}
