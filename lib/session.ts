import { redirect } from "next/navigation";
import { currentUser } from "./auth";
import { updateState } from "./db";
import type { User } from "./domain";
import type { State } from "./safety";

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

// Shared write helper: signed-in user, one safe state update, then back to the page.
export async function write(page: string, change: (state: State, actor: User) => void): Promise<never> {
  const actor = await requireUser();
  let target = page;
  try {
    await updateState((state) => change(state, actor));
  } catch (error) {
    target += "?error=" + encodeURIComponent(error instanceof Error ? error.message : "Failed");
  }
  redirect(target);
}

export function findIndex<T extends { id: string }>(list: T[], id: unknown) {
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) throw new Error("Record not found");
  return i;
}
