// Builds the plugins into a temp directory and checks SDK eval/info output.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { buildPlugin, evalPlugin, infoPlugin, lines } from "./sdk.mjs";

let work;
let shuntOpl;
let pressureOpl;

before(() => {
  work = mkdtempSync(join(tmpdir(), "zt703s-gate-"));
  shuntOpl = buildPlugin("plugins/shunt", join(work, "SHUNT.OPL")).out;
  pressureOpl = buildPlugin("vendor/OpenOSC/sdk/plugins/examples/pressure", join(work, "PRESSURE.OPL")).out;
});

after(() => {
  if (work) rmSync(work, { recursive: true, force: true });
});

test("shunt manifest: id, source, unit, defaults", () => {
  const info = infoPlugin(shuntOpl);
  assert.match(info, /mavkas\.shunt/);
  assert.match(info, /Shunt current/);
  assert.match(info, /100/);
});

test("shunt eval: 50 mV across 100 mohm -> 0.5 A", () => {
  const out = evalPlugin(shuntOpl, ["0.05"]);
  assert.deepEqual(lines(out), ["0.05: 0.500 A"]);
});

test("shunt eval: zero and negative readings", () => {
  const out = evalPlugin(shuntOpl, ["0", "0.025", "-0.05"]);
  assert.deepEqual(lines(out), ["0: 0.000 A", "0.025: 0.250 A", "-0.05: -0.500 A"]);
});

test("shunt eval: shunt setting 50 mohm -> 1 A at 50 mV", () => {
  const out = evalPlugin(shuntOpl, ["0.05"], { set: ["Shunt mohm=50"] });
  assert.deepEqual(lines(out), ["0.05: 1.000 A"]);
});

test("pressure example still builds and evaluates (SDK smoke test)", () => {
  const out = evalPlugin(pressureOpl, ["0.5", "2.5", "4.5"]);
  assert.deepEqual(lines(out), ["0.5: 0.00 bar", "2.5: 5.00 bar", "4.5: 10.00 bar"]);
});
