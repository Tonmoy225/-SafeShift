import { test } from "node:test";
import assert from "node:assert/strict";
import { assignAction, createHazard, users, visibleHazards } from "../lib/domain.ts";

const by = (role: string) => users.find((u) => u.role === role)!;
const hazard = createHazard(by("employee"), { title: "Wet floor", location: "Walkway", description: "No sign recorded" }, "h1", new Date());
const input = { task: "Inspect walkway", assigneeId: "supervisor", dueDate: "2026-12-28" };

test("officer assigns once", () => {
  const done = assignAction(by("officer"), hazard, input, "2026-12-25");
  assert.equal(done.status, "assigned");
  assert.throws(() => assignAction(by("officer"), done, input, "2026-12-25"));
});
test("wrong role, other site, past date are rejected", () => {
  assert.throws(() => assignAction(by("employee"), hazard, input, "2026-12-25"));
  assert.throws(() => assignAction({ ...by("officer"), siteId: "site-b" }, hazard, input, "2026-12-25"));
  assert.throws(() => assignAction(by("officer"), hazard, { ...input, dueDate: "2026-12-01" }, "2026-12-25"));
});
test("other site sees nothing", () => {
  assert.equal(visibleHazards({ ...by("admin"), siteId: "site-b" }, [hazard]).length, 0);
});
