// MongoDB when MONGODB_URI is set, otherwise a local JSON file.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { MongoClient } from "mongodb";
import { emptyState, type State } from "./safety.ts";

const dir = () => path.join(process.cwd(), "data");
type Doc = State & { _id: string; version: number };
let client: Promise<MongoClient> | undefined;

async function collection() {
  client ??= new MongoClient(process.env.MONGODB_URI!).connect().catch((e) => { client = undefined; throw e; });
  return (await client).db("safeshift").collection<Doc>("state");
}
async function readJson(name: string) {
  try {
    return JSON.parse(await readFile(path.join(dir(), name), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}
async function readFileState(): Promise<State> {
  const saved = await readJson("state.json");
  if (saved) return { ...emptyState(), ...saved };
  return { ...emptyState(), hazards: (await readJson("hazards.json")) ?? [] };
}
export async function readState(): Promise<State> {
  if (!process.env.MONGODB_URI) return readFileState();
  const doc = await (await collection()).findOne({ _id: "main" });
  return { ...emptyState(), ...doc };
}

let queue: Promise<unknown> = Promise.resolve();

// All writes go through here so that two requests cannot overwrite each other.
export async function updateState<T>(change: (state: State) => T): Promise<T> {
  if (!process.env.MONGODB_URI) {
    const run = queue.then(async () => {
      const state = await readFileState();
      const result = change(state);
      await mkdir(dir(), { recursive: true });
      await writeFile(path.join(dir(), "state.tmp"), JSON.stringify(state, null, 2));
      await rename(path.join(dir(), "state.tmp"), path.join(dir(), "state.json"));
      return result;
    });
    queue = run.catch(() => {});
    return run;
  }
  const col = await collection();
  await col.updateOne({ _id: "main" }, { $setOnInsert: { ...emptyState(), version: 0 } }, { upsert: true });
  for (let attempt = 0; attempt < 20; attempt++) {
    const doc = await col.findOne({ _id: "main" });
    if (!doc) break;
    const { _id, version, ...rest } = doc;
    const state = { ...emptyState(), ...rest };
    const result = change(state);
    const saved = await col.replaceOne({ _id, version }, { ...state, version: version + 1 });
    if (saved.modifiedCount === 1) return result;
  }
  throw new Error("The server is busy, please try again");
}
