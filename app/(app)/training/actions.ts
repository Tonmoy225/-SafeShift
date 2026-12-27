"use server";
import { randomUUID } from "node:crypto";
import { addTraining } from "@/lib/safety";
import { write } from "@/lib/session";

export async function newTraining(form: FormData) {
  await write("/training", (s, actor) => { s.training.unshift(addTraining(actor, Object.fromEntries(form), randomUUID())); });
}
