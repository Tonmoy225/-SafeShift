// Checkpoint storage: a local JSON file. Replace with a real database next.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Hazard } from "./domain";

const file = path.join(process.cwd(), "data", "hazards.json");

export async function readHazards(): Promise<Hazard[]> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function writeHazards(hazards: Hazard[]) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(hazards, null, 2));
}
