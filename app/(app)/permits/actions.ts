"use server";
import { randomUUID } from "node:crypto";
import { decidePermit, requestPermit } from "@/lib/safety";
import { findIndex, write } from "@/lib/session";

export async function newPermit(form: FormData) {
  await write("/permits", (s, actor) => { s.permits.unshift(requestPermit(actor, Object.fromEntries(form), randomUUID())); });
}
export async function decide(form: FormData) {
  await write("/permits", (s, actor) => {
    const i = findIndex(s.permits, form.get("id"));
    s.permits[i] = decidePermit(actor, s.permits[i], form.get("decision"));
  });
}
