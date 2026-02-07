import React, { useMemo, useState } from "react";
import ShipVisual from "./components/ShipVisual";
import "./App.css";


import { calcDwa } from "./core/calcDwa";
import { exportDwaPdf } from "./core/pdfReport";
import { SAMPLE_CASES } from "./core/samples";
import { fmt, fmtSign } from "./core/format";

const Field = ({ label, unit, value, onChange, placeholder }) => (
  <label style={{ display: "grid", gap: 6 }}>
    <div style={{ display: "flex", justifyContent: "space-between", opacity: 0.9 }}>
      <span>{label}</span>
      <span style={{ opacity: 0.7 }}>{unit}</span>
    </div>
    <input
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.15)",
        background: "rgba(255,255,255,0.06)",
        color: "white",
        outline: "none",
      }}
    />
  </label>
);

export default function App() {
  // store as strings (so empty input works nicely)
  const [form, setForm] = useState({
    Df: "",
    Da: "",
    LBP: "",
    xLCF: "",
    rhoFrom: "1.000",
    rhoTo: "1.025",
    TPC: "",
    disp: "",
  });

  const [vessel, setVessel] = useState("MV Example");
  const [port, setPort] = useState("Manila");

  const [showSteps, setShowSteps] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const set = (k) => (v) => setForm((p) => ({ ...p, [k]: v }));

  const canExport = !!result;

  const onUseSample = () => {
    const s = SAMPLE_CASES[0]?.data;
    if (!s) return;
    setError("");
    setResult(null);
    setForm({
      Df: String(s.Df),
      Da: String(s.Da),
      LBP: String(s.LBP),
      xLCF: String(s.xLCF),
      rhoFrom: String(s.rhoFrom),
      rhoTo: String(s.rhoTo),
      TPC: String(s.TPC),
      disp: String(s.disp),
    });
  };

  const onCalc = () => {
    try {
      setError("");
      const r = calcDwa(form);
      setResult(r);
    } catch (e) {
      setResult(null);
      setError(e?.message || "Calculation error");
    }
  };

  const onExport = () => {
    if (!result) return;
    exportDwaPdf(result, { vessel, port, title: "Density Correction Report (DWA/FWA)" });
  };

  const warnings = result?.warnings || [];

  // A tiny “visual status” placeholder (we’ll replace with GSAP ship next)
  const visualText = useMemo(() => {
    if (!result) return "Enter inputs then click Calculate.";
    const dc = result.draftChange;
    if (dc === 0) return "No density correction.";
    return dc < 0 ? "Ship rises (draft decreases)" : "Ship sinks (draft increases)";
  }, [result]);

  return (
    <div style={{ minHeight: "100vh", background: "#0b0f17", color: "white" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: 20, display: "grid", gap: 16 }}>
        <header style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>Calc DWA / FWA</div>
            <div style={{ opacity: 0.7, marginTop: 4 }}>
              Density correction + corrected forward/aft drafts + PDF report
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button
              onClick={onUseSample}
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.15)",
                background: "rgba(255,255,255,0.06)",
                color: "white",
                cursor: "pointer",
              }}
            >
              Use sample
            </button>

            <button
              onClick={onCalc}
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                border: "0",
                background: "white",
                color: "#0b0f17",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Calculate
            </button>

            <button
              onClick={onExport}
              disabled={!canExport}
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.15)",
                background: canExport ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.04)",
                color: canExport ? "white" : "rgba(255,255,255,0.45)",
                cursor: canExport ? "pointer" : "not-allowed",
              }}
            >
              Export PDF
            </button>
          </div>
        </header>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {/* Inputs */}
          <section
            style={{
              padding: 16,
              borderRadius: 14,
              border: "1px solid rgba(255,255,255,0.10)",
              background: "rgba(255,255,255,0.04)",
              display: "grid",
              gap: 12,
            }}
          >
            <div style={{ fontWeight: 800, opacity: 0.9 }}>Inputs</div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Draft Forward (Df)" unit="m" value={form.Df} onChange={set("Df")} placeholder="e.g. 7.10" />
              <Field label="Draft Aft (Da)" unit="m" value={form.Da} onChange={set("Da")} placeholder="e.g. 7.50" />
              <Field label="LBP" unit="m" value={form.LBP} onChange={set("LBP")} placeholder="e.g. 180" />
              <Field label="LCF from AP (xLCF)" unit="m" value={form.xLCF} onChange={set("xLCF")} placeholder="e.g. 90" />
              <Field label="Density observed (ρ_from)" unit="t/m³" value={form.rhoFrom} onChange={set("rhoFrom")} placeholder="1.000" />
              <Field label="Density target (ρ_to)" unit="t/m³" value={form.rhoTo} onChange={set("rhoTo")} placeholder="1.025" />
              <Field label="TPC" unit="t/cm" value={form.TPC} onChange={set("TPC")} placeholder="e.g. 25" />
              <Field label="Displacement (Δ)" unit="t" value={form.disp} onChange={set("disp")} placeholder="e.g. 30000" />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Vessel (for PDF)" unit="" value={vessel} onChange={setVessel} placeholder="MV Example" />
              <Field label="Port/Location (for PDF)" unit="" value={port} onChange={setPort} placeholder="Manila" />
            </div>

            <label style={{ display: "flex", gap: 8, alignItems: "center", opacity: 0.85 }}>
              <input type="checkbox" checked={showSteps} onChange={(e) => setShowSteps(e.target.checked)} />
              Show steps
            </label>

            {error && (
              <div style={{ padding: 12, borderRadius: 12, background: "rgba(255,0,0,0.12)", border: "1px solid rgba(255,0,0,0.25)" }}>
                {error}
              </div>
            )}
          </section>

          {/* Results + Visual */}
          <section
            style={{
              padding: 16,
              borderRadius: 14,
              border: "1px solid rgba(255,255,255,0.10)",
              background: "rgba(255,255,255,0.04)",
              display: "grid",
              gap: 12,
            }}
          >
            <div style={{ fontWeight: 800, opacity: 0.9 }}>Results</div>

            {!result ? (
              <div style={{ opacity: 0.75 }}>{visualText}</div>
            ) : (
              <>
                {/* Primary results */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div style={{ opacity: 0.8 }}>Trim (Da − Df)</div>
                  <div style={{ textAlign: "right", fontWeight: 800 }}>{fmtSign(result.trim)} m</div>

                  <div style={{ opacity: 0.8 }}>Tmean</div>
                  <div style={{ textAlign: "right", fontWeight: 800 }}>{fmt(result.Tmean)} m</div>

                  <div style={{ opacity: 0.8 }}>Ttrue at LCF</div>
                  <div style={{ textAlign: "right", fontWeight: 800 }}>{fmt(result.Ttrue)} m</div>

                  <div style={{ opacity: 0.8 }}>Δρ (ρ_to − ρ_from)</div>
                  <div style={{ textAlign: "right", fontWeight: 800 }}>{fmtSign(result.dRho, 3)} t/m³</div>

                  <div style={{ opacity: 0.8 }}>Draft change (ΔT)</div>
                  <div style={{ textAlign: "right", fontWeight: 800 }}>{fmtSign(result.draftChange, 3)} m</div>

                  <div style={{ opacity: 0.8 }}>Corrected Df</div>
                  <div style={{ textAlign: "right", fontWeight: 800 }}>{fmt(result.corrected.Df)} m</div>

                  <div style={{ opacity: 0.8 }}>Corrected Da</div>
                  <div style={{ textAlign: "right", fontWeight: 800 }}>{fmt(result.corrected.Da)} m</div>
                </div>

                <div style={{ opacity: 0.8, paddingTop: 8 }}>
                  Interpretation: <span style={{ fontWeight: 800 }}>{result.direction}</span>
                </div>

                {/* Warnings */}
                {warnings.length > 0 && (
                  <div style={{ padding: 12, borderRadius: 12, background: "rgba(255,200,0,0.10)", border: "1px solid rgba(255,200,0,0.22)" }}>
                    <div style={{ fontWeight: 800, marginBottom: 6 }}>Warnings</div>
                    <ul style={{ margin: 0, paddingLeft: 18, opacity: 0.9 }}>
                      {warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Steps */}
                {showSteps && (
                  <details open style={{ marginTop: 6 }}>
                    <summary style={{ cursor: "pointer", opacity: 0.9, fontWeight: 800 }}>Steps</summary>
                    <div style={{ marginTop: 10, display: "grid", gap: 6, opacity: 0.9 }}>
                      <div>t = Da − Df</div>
                      <div>Tmean = (Da + Df)/2</div>
                      <div>Ttrue = Tmean + t·(xLCF/LBP − 0.5)</div>
                      <div>magnitude = Δ·|Δρ| / (TPC·100)</div>
                      <div>ΔT sign: denser → negative (rise), lighter → positive (sink)</div>
                      <div>Df_to = Df + ΔT; Da_to = Da + ΔT</div>
                    </div>
                  </details>
                )}

                {/* Visual placeholder box (we’ll upgrade to GSAP ship next) */}
              <div style={{ marginTop: 10, display: "flex", justifyContent: "center" }}>
                <ShipVisual result={result} />
              </div>

              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
