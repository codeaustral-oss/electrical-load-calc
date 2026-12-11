// Zero-dependency IEC 60364 / ABNT NBR 5410 & NEC Wire Gauge, Voltage Drop & Breaker Calculator
// MIT License — CodeAustral OSS (https://github.com/codeaustral-oss/electrical-load-calc)

// Resistivity at 20°C (ohm·mm²/m) adjusted slightly for working conductor temp (~50-70°C safety factor)
export const RESISTIVITY = {
  copper: 0.01724,
  aluminum: 0.02826,
};

// Standard IEC / NBR 5410 PVC-insulated 70°C (2 loaded conductors, 30°C ambient, methods B1/B2/C)
export const IEC_SECTIONS = [
  { mm2: 1.5,  awgEq: "16 AWG", cu: { B1: 17.5, B2: 16.5, C: 19.5 }, al: { B1: 0,   B2: 0,   C: 0 } },
  { mm2: 2.5,  awgEq: "14 AWG", cu: { B1: 24,   B2: 23,   C: 27   }, al: { B1: 0,   B2: 0,   C: 0 } },
  { mm2: 4,    awgEq: "12 AWG", cu: { B1: 32,   B2: 30,   C: 36   }, al: { B1: 0,   B2: 0,   C: 0 } },
  { mm2: 6,    awgEq: "10 AWG", cu: { B1: 41,   B2: 38,   C: 46   }, al: { B1: 0,   B2: 0,   C: 0 } },
  { mm2: 10,   awgEq: "8 AWG",  cu: { B1: 57,   B2: 52,   C: 63   }, al: { B1: 44,  B2: 40,  C: 49 } },
  { mm2: 16,   awgEq: "6 AWG",  cu: { B1: 76,   B2: 69,   C: 85   }, al: { B1: 59,  B2: 53,  C: 66 } },
  { mm2: 25,   awgEq: "4 AWG",  cu: { B1: 101,  B2: 90,   C: 112  }, al: { B1: 78,  B2: 70,  C: 87 } },
  { mm2: 35,   awgEq: "2 AWG",  cu: { B1: 125,  B2: 111,  C: 138  }, al: { B1: 96,  B2: 86,  C: 108 } },
  { mm2: 50,   awgEq: "1 AWG",  cu: { B1: 151,  B2: 133,  C: 168  }, al: { B1: 117, B2: 103, C: 130 } },
  { mm2: 70,   awgEq: "2/0 AWG",cu: { B1: 192,  B2: 168,  C: 213  }, al: { B1: 149, B2: 130, C: 165 } },
  { mm2: 95,   awgEq: "3/0 AWG",cu: { B1: 232,  B2: 201,  C: 258  }, al: { B1: 180, B2: 157, C: 200 } },
];

// NEC 310.16 (75°C column, copper/aluminum, common branch & feeder gauges)
export const NEC_GAUGES = [
  { awg: "14 AWG", mm2: 2.08, cu: 20,  al: 0 },
  { awg: "12 AWG", mm2: 3.31, cu: 25,  al: 20 },
  { awg: "10 AWG", mm2: 5.26, cu: 35,  al: 30 },
  { awg: "8 AWG",  mm2: 8.37, cu: 50,  al: 40 },
  { awg: "6 AWG",  mm2: 13.3, cu: 65,  al: 50 },
  { awg: "4 AWG",  mm2: 21.2, cu: 85,  al: 65 },
  { awg: "2 AWG",  mm2: 33.6, cu: 115, al: 90 },
  { awg: "1/0 AWG",mm2: 53.5, cu: 150, al: 120 },
  { awg: "2/0 AWG",mm2: 67.4, cu: 175, al: 135 },
  { awg: "3/0 AWG",mm2: 85.0, cu: 200, al: 155 },
];

export const STANDARD_BREAKERS = [10, 15, 16, 20, 25, 30, 32, 40, 50, 60, 63, 70, 80, 100, 125, 150, 175, 200];

/**
 * Size conductor gauge, voltage drop, and breaker for a single-phase or three-phase circuit.
 */
export function calculateElectricalCircuit(input = {}) {
  const standard = input.standard === "NEC" ? "NEC" : "IEC";
  const phase = Number(input.phase) === 3 ? 3 : 1;
  const voltage = Math.max(12, Number(input.voltage) || (standard === "NEC" ? 120 : 220));
  const powerFactor = Math.min(1, Math.max(0.5, Number(input.powerFactor ?? 0.95)));
  const material = input.material === "aluminum" ? "aluminum" : "copper";
  const method = ["B1", "B2", "C"].includes(input.method) ? input.method : "B1";
  const maxDropPct = Math.max(0.5, Math.min(10, Number(input.maxDropPct ?? (standard === "NEC" ? 3 : 4))));
  const lengthUnit = input.lengthUnit === "ft" ? "ft" : "m";
  const rawLength = Math.max(1, Number(input.length) || (lengthUnit === "ft" ? 80 : 25));
  const lengthMeters = lengthUnit === "ft" ? rawLength * 0.3048 : rawLength;

  // Accept either loadPowerW (Watts) or loadCurrentA (Amps)
  const phaseFactor = phase === 3 ? Math.sqrt(3) : 1;
  let currentA;
  let powerW;
  if (input.mode === "amps" && Number(input.loadCurrentA) > 0) {
    currentA = Number(input.loadCurrentA);
    powerW = currentA * voltage * phaseFactor * powerFactor;
  } else {
    powerW = Math.max(10, Number(input.loadPowerW) || 3500);
    currentA = powerW / (voltage * phaseFactor * powerFactor);
  }

  // Design current (NEC 125% continuous load option; IEC/NBR 5410 Ib -> In)
  const continuousFactor = input.continuous ? 1.25 : 1.0;
  const designCurrentA = currentA * continuousFactor;
  const rho = RESISTIVITY[material];
  const kDrop = phase === 3 ? Math.sqrt(3) : 2; // 2 for 1-phase, sqrt(3) for 3-phase

  const dropForSection = (mm2) => {
    const dv = (kDrop * rho * lengthMeters * currentA * powerFactor) / mm2;
    const pct = (dv / voltage) * 100;
    return { dv, pct };
  };

  let candidates;
  if (standard === "NEC") {
    candidates = NEC_GAUGES.map((g) => {
      const ampacity = material === "copper" ? g.cu : g.al;
      const { dv, pct } = dropForSection(g.mm2);
      return {
        label: g.awg,
        secondary: `${g.mm2} mm²`,
        mm2: g.mm2,
        ampacity,
        voltageDropV: dv,
        voltageDropPct: pct,
        passAmpacity: ampacity >= designCurrentA && ampacity > 0,
        passDrop: pct <= maxDropPct,
      };
    }).filter((c) => c.ampacity > 0);
  } else {
    // 3-phase carries 3 loaded conductors (~0.88 derating vs 2-conductor table)
    const threePhaseDerate = phase === 3 ? 0.88 : 1.0;
    candidates = IEC_SECTIONS.map((s) => {
      const baseAmp = material === "copper" ? s.cu[method] : s.al[method];
      const ampacity = Math.round(baseAmp * threePhaseDerate * 10) / 10;
      const { dv, pct } = dropForSection(s.mm2);
      return {
        label: `${s.mm2} mm²`,
        secondary: s.awgEq,
        mm2: s.mm2,
        ampacity,
        voltageDropV: dv,
        voltageDropPct: pct,
        passAmpacity: ampacity >= designCurrentA && ampacity > 0,
        passDrop: pct <= maxDropPct,
      };
    }).filter((c) => c.ampacity > 0);
  }

  const recommended = candidates.find((c) => c.passAmpacity && c.passDrop) || candidates[candidates.length - 1];
  const minByAmpacity = candidates.find((c) => c.passAmpacity) || candidates[candidates.length - 1];
  const voltageDropLimited = recommended.mm2 > minByAmpacity.mm2;

  // Breaker selection: Ib <= In <= Iz
  const breakerPool = standard === "NEC"
    ? [15, 20, 25, 30, 40, 50, 60, 70, 80, 100, 125, 150, 175, 200]
    : [10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200];
  const recommendedBreakerA =
    breakerPool.find((b) => b >= Math.ceil(designCurrentA) && b <= recommended.ampacity) ||
    breakerPool.find((b) => b >= Math.ceil(designCurrentA)) ||
    breakerPool[breakerPool.length - 1];

  const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
  return {
    standard,
    phase,
    voltage,
    material,
    method: standard === "IEC" ? method : "NEC 310.16 (75°C)",
    lengthMeters: round(lengthMeters, 2),
    maxDropPct,
    load: {
      powerW: round(powerW, 1),
      currentA: round(currentA, 2),
      designCurrentA: round(designCurrentA, 2),
      powerFactor,
    },
    recommendation: {
      conductor: recommended.label,
      equivalent: recommended.secondary,
      mm2: recommended.mm2,
      ampacityA: recommended.ampacity,
      breakerA: recommendedBreakerA,
      voltageDropV: round(recommended.voltageDropV, 2),
      voltageDropPct: round(recommended.voltageDropPct, 2),
      voltageAtLoadV: round(voltage - recommended.voltageDropV, 2),
      compliant: recommended.passAmpacity && recommended.passDrop,
      governingFactor: voltageDropLimited ? "voltage_drop" : "ampacity",
    },
    table: candidates.map((c) => ({
      ...c,
      voltageDropV: round(c.voltageDropV, 2),
      voltageDropPct: round(c.voltageDropPct, 2),
    })),
  };
}
