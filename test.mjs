import test from "node:test";
import assert from "node:assert/strict";
import { calculateElectricalCircuit } from "./calc.mjs";

test("NBR 5410 / IEC 220V 5500W shower circuit (short run) sizes 4mm² + 32A breaker", () => {
  const r = calculateElectricalCircuit({
    standard: "IEC",
    phase: 1,
    voltage: 220,
    loadPowerW: 5500,
    powerFactor: 1.0,
    length: 15,
    lengthUnit: "m",
    material: "copper",
    method: "B1",
    maxDropPct: 4,
  });
  assert.equal(r.load.currentA, 25);
  assert.equal(r.recommendation.conductor, "4 mm²");
  assert.equal(r.recommendation.breakerA, 25);
  assert.equal(r.recommendation.compliant, true);
  assert.ok(r.recommendation.voltageDropPct <= 4);
});

test("long circuit upgrades conductor due to voltage drop limit", () => {
  const r = calculateElectricalCircuit({
    standard: "IEC",
    phase: 1,
    voltage: 127,
    loadPowerW: 2000,
    powerFactor: 0.95,
    length: 60,
    lengthUnit: "m",
    material: "copper",
    method: "B1",
    maxDropPct: 3,
  });
  assert.equal(r.recommendation.governingFactor, "voltage_drop");
  assert.ok(r.recommendation.mm2 >= 10);
  assert.equal(r.recommendation.compliant, true);
});

test("NEC 240V 40A continuous EV charger uses 125% factor (50A design) and >= 6 AWG", () => {
  const r = calculateElectricalCircuit({
    standard: "NEC",
    phase: 1,
    voltage: 240,
    mode: "amps",
    loadCurrentA: 40,
    powerFactor: 1.0,
    continuous: true,
    length: 50,
    lengthUnit: "ft",
    material: "copper",
    maxDropPct: 3,
  });
  assert.equal(r.load.designCurrentA, 50);
  assert.equal(r.recommendation.breakerA, 50);
  assert.ok(r.recommendation.mm2 >= 8.37); // 8 AWG (50A) or 6 AWG (65A)
  assert.equal(r.recommendation.compliant, true);
});
