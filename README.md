# Electrical Wire Gauge, Voltage Drop & Breaker Calculator (NBR 5410 / IEC 60364 & NEC)

[![CI](https://github.com/codeaustral-oss/electrical-load-calc/actions/workflows/ci.yml/badge.svg)](https://github.com/codeaustral-oss/electrical-load-calc/actions/workflows/ci.yml)

**Live Interactive Calculator (EN / ES / PT):** https://codeaustral-oss.github.io/electrical-load-calc/

Zero-dependency JavaScript ES module and browser engineering tool for sizing copper and aluminum electrical conductors, computing single-phase (`1Φ`) and three-phase (`3Φ`) voltage drop (`%ΔV`), and matching standard thermal-magnetic breakers (`10A–200A`).

## Supported Standards

- **IEC 60364 / ABNT NBR 5410 (`mm²`):** Copper and aluminum PVC 70°C ampacity tables (`1.5–95 mm²`), installation methods **B1, B2, and C**, and three-phase conductor derating.
- **NEC 310.16 (`AWG`):** 75°C copper and aluminum branch/feeder sizing (`14 AWG – 3/0 AWG`) with optional **125% continuous-load** margin.
- **Voltage Drop Equation:** Computes exact $\Delta V = \frac{k \cdot \rho \cdot L \cdot I \cdot \cos\varphi}{S}$ (`k = 2` for single-phase, `k = √3` for three-phase) and automatically upsizes the conductor when voltage drop governs over ampacity.

## JavaScript Library Usage

```js
import { calculateElectricalCircuit } from "./calc.mjs";

const spec = calculateElectricalCircuit({
  standard: "IEC",
  phase: 1,
  voltage: 220,
  loadPowerW: 5500,
  powerFactor: 1.0,
  length: 25,
  lengthUnit: "m",
  material: "copper",
  method: "B1",
  maxDropPct: 4,
});

console.log(spec.recommendation);
// { conductor: "4 mm²", breakerA: 25, voltageDropPct: 2.45, compliant: true, ... }
```

## Run Unit Tests

```bash
node --test
```

## Related

- Want to practice ABNT NBR 5410, IEC circuits, PLC controls, and solar PV wiring inside interactive 3D browser laboratories? Explore **[Cursalo](https://cursalo.com/)** (Español) and **[Cursalo Brasil](https://cursalo.com/br)** (Português).

## License

MIT © [CodeAustral](https://codeaustral.com/)
