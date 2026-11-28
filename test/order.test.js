import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeDesign, quote, checkShipping, DEFAULT_DESIGN, describe } from "../src/order.js";

test("design: unknown values fall back, print is cleaned", () => {
  const d = normalizeDesign({ color: "#ABCDEF", size: "XXXL", pack: "gold", name: "  amira  b!  ", number: "120" });
  assert.equal(d.color, "#abcdef");
  assert.equal(d.size, DEFAULT_DESIGN.size);
  assert.equal(d.pack, DEFAULT_DESIGN.pack);
  assert.equal(d.name, "AMIRA B");
  assert.equal(d.number, null);
  assert.equal(normalizeDesign({ number: "7" }).number, 7);
  assert.equal(normalizeDesign({ number: "" }).number, null);
});

test("quote: options, quantity limits and free delivery", () => {
  const base = { ...DEFAULT_DESIGN, pack: "essential", sleeves: "short", name: "", number: null };
  assert.deepEqual(
    (({ unit, subtotal, shipping, total }) => ({ unit, subtotal, shipping, total }))(quote(base, 1)),
    { unit: 590, subtotal: 590, shipping: 30, total: 620 });
  const full = quote({ ...base, pack: "pro", sleeves: "long", name: "SAMI", number: 9 }, 1);
  assert.equal(full.unit, 590 + 390 + 40 + 30 + 20);
  assert.equal(full.shipping, 0); // 1070 >= 1000
  assert.equal(quote(base, 9).quantity, 5);
  assert.equal(quote(base, 0).quantity, 1);
  assert.equal(quote(base, 2).total, 1180);
});

test("delivery form: required fields and phone", () => {
  assert.equal(checkShipping({}).ok, false);
  const ok = checkShipping({ fullName: "Amira B", phone: "+212 6 12 34 56 78", address: "12 Rue Atlas", city: "Rabat" });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.postalCode, "");
  assert.ok(checkShipping({ fullName: "A B", phone: "12", address: "12 Rue Atlas", city: "Rabat" }).errors.phone);
});

test("describe: readable summary", () => {
  assert.match(describe(normalizeDesign({ ...DEFAULT_DESIGN, name: "OMAR", number: 10 })), /Sport pack · Graphite · M .*print "OMAR 10"/);
});

test("on-shirt AI: off by default, adds its price", () => {
  assert.equal(normalizeDesign({}).edgeAi, false);
  assert.equal(normalizeDesign({ edgeAi: "yes" }).edgeAi, false);
  const base = { ...DEFAULT_DESIGN, pack: "essential", sleeves: "short" };
  assert.equal(quote({ ...base, edgeAi: true }, 1).unit - quote(base, 1).unit, 450);
  assert.match(describe(normalizeDesign({ ...base, edgeAi: true })), /Essential pack · on-shirt AI ·/);
});
