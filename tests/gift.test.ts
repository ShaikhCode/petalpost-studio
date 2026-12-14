import { bouquet } from "../components/geometry";
import assert from "node:assert/strict";
import test from "node:test";
import { zlibSync } from "fflate";
import {
  decode,
  encode,
  initial,
  isLegacy,
  occasions,
  species,
  validate,
} from "../lib/gift";

function fragment(json: string) {
  const packed = zlibSync(new TextEncoder().encode(json));
  return "#gift=4." + Buffer.from(packed).toString("base64url");
}

test("all occasions, long multilingual text and punctuation round-trip", () => {
  for (const occasion of occasions) {
    const gift = validate({
      ...initial,
      occasion,
      music: true,
      flowers: ["daisy", "tulip", "peony", "rose"],
      to: "花".repeat(40),
      from: "🌹".repeat(20),
      note: "हाय\n❤️".repeat(110),
    });
    const hash = encode(gift);
    assert.match(hash, /^#gift=4\.[A-Za-z0-9_-]+$/);
    assert.deepEqual(decode(hash), gift);
    assert.equal(isLegacy(hash), false);
  }
});

test("reject malformed, corrupted, oversized and unsupported links", () => {
  const hash = encode(initial);
  for (const invalid of [
    "",
    "#gift=",
    "#gift=4.not_valid",
    "#gift=4." + "A".repeat(7001),
    hash.replace("4.", "5."),
    hash.slice(0, -3),
    hash + "AA",
    fragment("null"),
    fragment("{"),
    fragment(" ".repeat(100_000) + JSON.stringify(initial)),
  ]) {
    assert.throws(() => decode(invalid));
    assert.equal(isLegacy(invalid), false);
  }
});

test("validate each field even with a valid checksum", () => {
  for (const change of [
    { flowers: [] },
    { flowers: ["fern"] },
    { flowers: Array(8).fill("rose") },
    { music: 1 },
    { paper: "<script>" },
    { ribbon: null },
    { wrap: [] },
    { occasion: "constructor" },
    { to: "x".repeat(41) },
    { from: false },
    { note: "x".repeat(661) },
  ]) {
    assert.throws(() =>
      decode(fragment(JSON.stringify({ ...initial, ...change }))),
    );
  }
});

test("drop unexpected keys and nonprinting control characters", () => {
  const note = "I <3 you\n& always";
  assert.deepEqual(
    validate({ ...initial, note: "\0" + note, href: "malicious" }),
    { ...initial, note },
  );
});

test("only route V1 and V3 gifts with recognized blooms to the old app", () => {
  const legacy = (v: number, f: string[]) =>
    "#gift=" +
    Buffer.from(JSON.stringify({ v, f, n: "For you 🌷" })).toString(
      "base64url",
    );
  assert.ok(isLegacy(legacy(1, ["lavender"])));
  assert.ok(isLegacy(legacy(3, ["mixed"])));
  assert.equal(isLegacy(legacy(3, ["unknown"])), false);
  assert.equal(isLegacy(legacy(4, ["rose"])), false);
});

test("expanded flower collection survives gift links and produces finite 3D meshes", () => {
  for (const kind of species) {
    for (const low of [true, false]) {
      const gift = { ...initial, flowers: [kind, kind, kind] };
      assert.deepEqual(decode(encode(gift)), gift);
      const mesh = bouquet(gift, low);
      for (const key of ["normal", "position", "color"])
        assert.ok(
          mesh.getAttribute(key).array.every(Number.isFinite),
          kind + " " + key,
        );
      mesh.dispose();
    }
  }
});
