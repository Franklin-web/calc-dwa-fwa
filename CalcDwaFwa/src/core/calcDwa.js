/**
 * DWA/FWA density correction calculator (MPV v1)
 *
 * Units:
 * - drafts, LBP, xLCF: meters
 * - densities: t/m^3
 * - TPC: t/cm
 * - disp: tonnes
 *
 * Sign handling:
 * - rhoTo > rhoFrom => denser => ship rises => drafts decrease (draftChange negative)
 * - rhoTo < rhoFrom => lighter => ship sinks => drafts increase (draftChange positive)
 */
export function calcDwa(input) {
  const warnings = [];

  const toNum = (v) => {
    if (v === "" || v == null) return null;
    const x = Number(String(v).replace(/,/g, "").trim());
    return Number.isFinite(x) ? x : null;
  };

  const req = (name, v) => {
    const n = toNum(v);
    if (n == null) throw new Error(`Missing/invalid ${name}`);
    return n;
  };

  // ---- required inputs ----
  const Df = req("Df (m)", input?.Df);
  const Da = req("Da (m)", input?.Da);
  const LBP = req("LBP (m)", input?.LBP);
  const xLCF = req("xLCF from AP (m)", input?.xLCF);
  const rhoFrom = req("rhoFrom (t/m^3)", input?.rhoFrom);
  const rhoTo = req("rhoTo (t/m^3)", input?.rhoTo);
  const TPC = req("TPC (t/cm)", input?.TPC);
  const disp = req("disp (t)", input?.disp);

  // ---- hard validation ----
  if (LBP <= 0) throw new Error("LBP must be > 0");
  if (TPC <= 0) throw new Error("TPC must be > 0");
  if (disp <= 0) throw new Error("disp must be > 0");
  if (rhoFrom <= 0 || rhoTo <= 0) throw new Error("densities must be > 0");

  // ---- soft warnings ----
  if (xLCF < 0 || xLCF > LBP) warnings.push("xLCF is outside 0..LBP (check reference/units).");
  if (Df < 0 || Da < 0) warnings.push("Drafts are negative (check units).");
  const trimAbs = Math.abs(Da - Df);
  if (trimAbs > 2.0) warnings.push("Trim exceeds 2.0 m (check readings).");

  // ---- step 1: trim ----
  // positive trim by stern if Da > Df
  const trim = Da - Df; // m

  // ---- step 2: mean draft ----
  const Tmean = (Da + Df) / 2; // m

  // ---- step 3: true mean at LCF ----
  const lcfRatio = xLCF / LBP; // unitless
  const trimCorr = trim * (lcfRatio - 0.5); // m
  const Ttrue = Tmean + trimCorr; // m

  // ---- step 4: density correction ----
  const dRho = rhoTo - rhoFrom; // t/m^3

  // magnitude (m) based on classic DWA relationship (TPC in t/cm)
  const magnitude = (disp * Math.abs(dRho)) / (TPC * 100); // m

  // signed change to ADD to drafts (m)
  // denser target => drafts decrease => negative
  const draftChange = dRho > 0 ? -magnitude : dRho < 0 ? +magnitude : 0;

  // ---- step 5: corrected drafts ----
  const Df_to = Df + draftChange;
  const Da_to = Da + draftChange;
  const Ttrue_to = Ttrue + draftChange;

  // human direction
  let direction = "no change";
  if (draftChange < 0) direction = `rise by ${Math.abs(draftChange).toFixed(3)} m (denser water)`;
  if (draftChange > 0) direction = `sink by ${Math.abs(draftChange).toFixed(3)} m (lighter water)`;

  return {
    inputs: { Df, Da, LBP, xLCF, rhoFrom, rhoTo, TPC, disp },
    warnings,

    // intermediates
    trim,
    Tmean,
    lcfRatio,
    trimCorr,
    Ttrue,

    // density correction
    dRho,
    magnitude,
    draftChange, // m (add to drafts)
    direction,

    corrected: {
      Df: Df_to,
      Da: Da_to,
      Ttrue: Ttrue_to,
      trim: Da_to - Df_to, // same as original (MPV assumption)
    },
  };
}
