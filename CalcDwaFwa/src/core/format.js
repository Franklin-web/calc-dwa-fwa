export const fmt = (v, d = 3) =>
  v == null || !Number.isFinite(v) ? "—" : Number(v).toFixed(d);

export const fmtSign = (v, d = 3) => {
  if (v == null || !Number.isFinite(v)) return "—";
  const n = Number(v);
  const s = n > 0 ? "+" : n < 0 ? "−" : "";
  return `${s}${Math.abs(n).toFixed(d)}`;
};
