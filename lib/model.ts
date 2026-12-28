export const defaults = {
  H: 4,
  load: 80,
  power: 45,
  capacity: 1,
  soc: 65,
  gain: 140,
  on: true,
};
export type Settings = typeof defaults;
export const dt = 0.01;
export function simulate({
  H,
  load,
  power,
  capacity,
  soc,
  gain,
  on,
}: Settings) {
  let df = 0,
    governor = 0,
    energy = (capacity * soc) / 100,
    nadir = 50;
  const samples = [];
  for (let i = 0; i <= 3000; i++) {
    const demand = i < 200 ? 0 : load;
    const P = on
      ? Math.min(
          power,
          (energy * 3600) / dt,
          Math.max(-power, (-(capacity - energy) * 3600) / dt, -gain * df),
        )
      : 0;
    const rocof = (50 / (2 * H * 1000)) * (governor + P - demand - 20 * df);
    nadir = Math.min(nadir, 50 + df);
    samples.push({
      time: i * dt,
      values: [50 + df, P, (energy / capacity) * 100, rocof, nadir],
    });
    governor += (dt * (-300 * df - governor)) / 4;
    df += dt * rocof;
    energy = Math.min(capacity, Math.max(0, energy - (P * dt) / 3600));
  }
  return samples;
}
export type Series = ReturnType<typeof simulate>;
