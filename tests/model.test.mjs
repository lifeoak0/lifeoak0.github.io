import { test } from "node:test";
import assert from "node:assert/strict";
import { defaults, simulate, dt } from "../lib/model.ts";
test("load step, initial slope and frequency support", () => {
  const a = simulate(defaults),
    b = simulate({ ...defaults, on: false });
  assert.equal(a[199].values[0], 50);
  assert.equal(a[200].values[3], -0.5);
  assert.ok(a.at(-1).values[4] > b.at(-1).values[4]);
  assert.ok(b.every((p) => p.values[1] === 0 && p.values[2] === 65));
  assert.ok(
    simulate({ ...defaults, load: 0 }).every((p) => p.values[0] === 50),
  );
});
test("energy conservation, charge, discharge and saturation", () => {
  for (const load of [-160, 0, 160])
    for (const soc of [0, 1, 60, 100])
      for (const H of [1, 10]) {
        const c = { ...defaults, load, soc, H, gain: 500, capacity: 0.1 };
        let E = (soc / 100) * c.capacity;
        for (const { values: v } of simulate(c)) {
          assert.ok(
            v.every(Number.isFinite) &&
              v[2] >= 0 &&
              v[2] <= 100 &&
              Math.abs(v[1]) <= c.power,
          );
          assert.ok(Math.abs(E - (v[2] / 100) * c.capacity) < 1e-10);
          E -= (v[1] * dt) / 3600;
        }
      }
});
