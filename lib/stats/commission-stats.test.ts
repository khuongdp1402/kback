import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parsePeriod,
  periodRange,
  summarize,
  type StatsTx,
} from "./commission-stats";

function tx(iso: string, amount: number, status: StatsTx["status"] = "CONFIRMED", shopId = "s1", shopName = "Shop 1"): StatsTx {
  return { createdAt: new Date(iso), status, cashbackAmount: amount, shopId, shopName };
}

test("parsePeriod falls back to month", () => {
  assert.equal(parsePeriod("abc"), "month");
  assert.equal(parsePeriod("week"), "week");
});

test("summarize groups by VN day near midnight", () => {
  const now = new Date("2026-12-04T05:00:00Z");
  assert.equal(summarize([tx("2026-12-03T16:30:00Z", 100)], "day", now).total, 0);
  const s = summarize([tx("2026-12-03T17:30:00Z", 100)], "day", now);
  assert.equal(s.total, 100);
  assert.equal(s.buckets.find((b) => b.label === "0h")?.confirmed, 100);
  assert.equal(s.buckets.length, 6);
});

test("week starts Monday, Sunday belongs to same week", () => {
  const now = new Date("2026-12-06T03:00:00Z"); // CN 06/12 10:00 VN
  const s = summarize(
    [
      tx("2026-12-01T01:00:00Z", 10), // T2 30/11 08:00 VN? (Mon 30/11 08:00 VN = 01:00Z)
      tx("2026-12-06T02:00:00Z", 20), // CN 06/12 09:00 VN
      tx("2026-11-29T05:00:00Z", 99), // CN 29/11
    ].map((t, i) => (i === 0 ? tx("2026-11-30T01:00:00Z", 10) : t)),
    "week",
    now,
  );
  assert.equal(s.total, 30);
  assert.deepEqual(s.buckets.map((b) => b.label), ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]);
  assert.equal(s.buckets[6].confirmed, 20);
});

test("status grouping", () => {
  const now = new Date("2026-12-04T05:00:00Z");
  const s = summarize(
    [
      tx("2026-12-02T05:00:00Z", 10, "CONFIRMED"),
      tx("2026-12-02T05:00:00Z", 5, "PENDING"),
      tx("2026-12-02T05:00:00Z", 3, "REJECTED"),
      tx("2026-12-02T05:00:00Z", 2, "EXPIRED"),
    ],
    "month",
    now,
  );
  assert.equal(s.confirmed, 10);
  assert.equal(s.pending, 5);
  assert.equal(s.cancelled, 5);
  assert.equal(s.total, 15);
  assert.equal(s.orderCount, 4);
});

test("month buckets", () => {
  const feb = summarize([], "month", new Date("2027-02-10T05:00:00Z"));
  assert.equal(feb.buckets.length, 4);
  const dec = summarize([tx("2026-12-31T05:00:00Z", 7)], "month", new Date("2026-12-04T05:00:00Z"));
  assert.equal(dec.buckets.length, 5);
  assert.equal(dec.buckets.find((b) => b.label === "Tuần 5")?.confirmed, 7);
});

test("changePct", () => {
  const now = new Date("2026-12-04T05:00:00Z");
  const t = [tx("2026-12-02T05:00:00Z", 122)];
  assert.equal(summarize(t, "month", now, 100).changePct, 22);
  assert.equal(summarize(t, "month", now, 0).changePct, null);
  assert.equal(summarize(t, "all", now, 100).changePct, null);
});

test("periodRange computes VN calendar ranges", () => {
  const now = new Date("2026-12-04T05:00:00Z");
  const d = periodRange("day", now);
  assert.equal(d.from.toISOString(), "2026-12-03T17:00:00.000Z");
  assert.equal(d.to.toISOString(), "2026-12-04T17:00:00.000Z");
  assert.equal(d.prevFrom?.toISOString(), "2026-12-02T17:00:00.000Z");
  const w = periodRange("week", now);
  assert.equal(w.from.toISOString(), "2026-11-29T17:00:00.000Z");
  assert.equal(w.prevFrom?.toISOString(), "2026-11-22T17:00:00.000Z");
  const y = periodRange("year", now);
  assert.equal(y.from.toISOString(), "2025-12-31T17:00:00.000Z");
  const a = periodRange("all", now, new Date("2025-03-01T00:00:00Z"));
  assert.equal(a.from.toISOString(), "2024-12-31T17:00:00.000Z");
  assert.equal(a.prevFrom, undefined);
});

test("empty input returns zeros", () => {
  const s = summarize([], "all", new Date("2026-12-04T05:00:00Z"));
  assert.equal(s.total, 0);
  assert.deepEqual(s.buckets, []);
  assert.deepEqual(s.byShop, []);
});

test("byShop sorted desc and excludes cancelled amounts", () => {
  const now = new Date("2026-12-04T05:00:00Z");
  const s = summarize(
    [
      tx("2026-12-02T05:00:00Z", 10, "CONFIRMED", "a", "A"),
      tx("2026-12-02T05:00:00Z", 30, "PENDING", "b", "B"),
      tx("2026-12-02T05:00:00Z", 100, "REJECTED", "c", "C"),
      tx("2026-12-03T05:00:00Z", 5, "CONFIRMED", "a", "A"),
    ],
    "month",
    now,
  );
  assert.deepEqual(s.byShop, [
    { shopId: "b", name: "B", amount: 30 },
    { shopId: "a", name: "A", amount: 15 },
  ]);
});

test("previous range covers the same elapsed span as the current period", () => {
  // 5 Dec 2026 10:00 VN (Saturday) = 03:00Z
  const now = new Date("2026-12-05T03:00:00Z");
  const m = periodRange("month", now);
  assert.equal(m.prevFrom?.toISOString(), "2026-10-31T17:00:00.000Z"); // 1 Nov 00:00 VN
  assert.equal(m.prevTo?.toISOString(), "2026-11-05T03:00:00.000Z"); // 5 Nov 10:00 VN

  const d = periodRange("day", now);
  assert.equal(d.prevFrom?.toISOString(), "2026-12-03T17:00:00.000Z"); // 4 Dec 00:00 VN
  assert.equal(d.prevTo?.toISOString(), "2026-12-04T03:00:00.000Z"); // 4 Dec 10:00 VN

  const w = periodRange("week", now); // Mon 30 Nov .. now = 5d10h
  assert.equal(w.prevFrom?.toISOString(), "2026-11-22T17:00:00.000Z"); // Mon 23 Nov 00:00 VN
  assert.equal(w.prevTo?.toISOString(), "2026-11-28T03:00:00.000Z"); // Sat 28 Nov 10:00 VN

  const y = periodRange("year", now);
  assert.equal(y.prevFrom?.toISOString(), "2024-12-31T17:00:00.000Z");
  assert.equal(y.prevTo?.toISOString(), "2025-12-05T03:00:00.000Z"); // 5 Dec 2025 10:00 VN
});

test("previous range is clamped to the previous period end", () => {
  // 31 Mar 2027 10:00 VN: Feb has only 28 days
  const now = new Date("2027-03-31T03:00:00Z");
  const m = periodRange("month", now);
  assert.equal(m.prevFrom?.toISOString(), "2027-01-31T17:00:00.000Z"); // 1 Feb 00:00 VN
  assert.equal(m.prevTo?.toISOString(), "2027-02-28T17:00:00.000Z"); // 1 Mar 00:00 VN
});
