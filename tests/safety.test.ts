import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { users } from "../lib/domain.ts";
import { decidePermit, emptyState, requestPermit, scheduleInspection } from "../lib/safety.ts";
import { briefFacts, draftFacts, draftInput, reserveQuota } from "../lib/ai/tools.ts";
import { runAgent } from "../lib/ai/agent.ts";
import { complete } from "../lib/ai/gateway.ts";
import { readState, updateState } from "../lib/db.ts";

const by = (role: string) => users.find((u) => u.role === role)!;
const permit = requestPermit(by("supervisor"), { type: "Hot work", details: "Demo welding" }, "p1");

test("permit: no self-approval, wrong role, other site or second decision", () => {
  assert.throws(() => decidePermit(by("supervisor"), permit, "approved"), /own request/);
  assert.throws(() => decidePermit(by("employee"), permit, "approved"));
  assert.throws(() => decidePermit({ ...by("officer"), siteId: "site-b" }, permit, "approved"), /another site/);
  const done = decidePermit(by("officer"), permit, "approved");
  assert.throws(() => decidePermit(by("officer"), done, "rejected"), /already/);
});
test("brief is site-scoped and marks overdue in code", () => {
  const state = emptyState();
  state.inspections = [scheduleInspection(by("officer"), { item: "Exit signs", dueDate: "2026-12-01" }, "i1")];
  assert.match(briefFacts(by("officer"), state, "2026-12-26")[0].text, /^OVERDUE/);
  assert.equal(briefFacts({ ...by("officer"), siteId: "site-b" }, state, "2026-12-26").length, 0);
  assert.throws(() => briefFacts(by("employee"), state, "2026-12-26"));
});
test("draft keeps unknown fields unknown and redacts contacts", () => {
  const facts = draftFacts(draftInput({ observation: "Wet floor, call 01700-000000 or a@b.com" }));
  assert.doesNotMatch(facts[0].text, /01700|a@b/);
  assert.match(facts[1].text, /unknown/);
});
test("quota limits per user and globally", () => {
  const s = emptyState();
  assert.equal(reserveQuota(s, "a", "d", 1, 2), true);
  assert.equal(reserveQuota(s, "a", "d", 1, 2), false);
  assert.equal(reserveQuota(s, "b", "d", 1, 2), true);
  assert.equal(reserveQuota(s, "c", "d", 1, 2), false);
});
test("provider failure, unknown evidence and AI off all fall back", async () => {
  const read = async () => [{ id: "E1", text: "fact" }];
  const bad = [
    async () => { throw new Error("down"); },
    async () => ({ provider: "openrouter" as const, model: "m", text: '{"summary":"x","suggestions":[{"text":"x","evidenceIds":["E9"]}]}' }),
    (s: string, d: string) => complete(s, d, { AI_AGENTS_ENABLED: "false" } as unknown as NodeJS.ProcessEnv),
  ];
  for (const fn of bad) assert.equal((await runAgent({ task: "t", read, complete: fn })).mode, "fallback");
});
test("concurrent file writes are not lost", async () => {
  delete process.env.MONGODB_URI;
  process.chdir(await mkdtemp(path.join(os.tmpdir(), "ss-")));
  await Promise.all(Array.from({ length: 10 }, (_, n) => updateState((s) => { s.quota["k" + n] = 1; })));
  assert.equal(Object.keys((await readState()).quota).length, 10);
});
test("permit readiness comes from training records", async () => {
  const { readiness } = await import("../lib/safety.ts");
  const rec = { id: "t", siteId: "site-a", userId: "supervisor", course: "Fire safety", expiresOn: "2026-12-30" };
  assert.equal(readiness(permit, [rec], "2026-12-27").ok, true);
  assert.match(readiness(permit, [rec], "2027-01-01").text, /expired/);
  assert.match(readiness(permit, [], "2026-12-27").text, /not recorded/);
});
