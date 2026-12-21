import assert from "node:assert/strict";
import { test } from "node:test";
import { isFutureDay, mondayOf, todayInZone } from "../src/lib/dates.ts";
import { mapReplyToDay } from "../src/lib/reply.ts";

test("maps a friendly WhatsApp reply onto matching daily goals", () => {
  const items = [
    { id: "1", title: "Lire 10 pages", done: false },
    { id: "2", title: "Appeler maman", done: false },
    { id: "3", title: "Préparer le dessert", done: false },
  ];
  const mapped = mapReplyToDay(
    "J'ai lu 10 pages et j'ai appelé maman. Le dessert, pas encore. Journée un peu chargée.",
    items,
  );
  assert.deepEqual(mapped.checkedIds.sort(), ["1", "2"]);
  assert.deepEqual(mapped.uncheckedIds, ["3"]);
  assert.match(mapped.note, /chargée/i);
});

test("future days stay blocked relative to today", () => {
  assert.equal(isFutureDay("2026-12-22", "2026-12-21"), true);
  assert.equal(isFutureDay("2026-12-21", "2026-12-21"), false);
  assert.equal(mondayOf("2026-12-21"), "2026-12-21");
  assert.match(todayInZone("Africa/Douala"), /^\d{4}-\d{2}-\d{2}$/);
});
