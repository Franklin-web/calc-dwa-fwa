import React, { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";

const clamp = (min, max, v) => Math.max(min, Math.min(max, v));
const fmt = (v, d = 3) => (v == null || !Number.isFinite(v) ? "—" : Number(v).toFixed(d));

const VIEW_H = 220; // SVG viewBox height
const WL_Y = 110;   // SVG WL y (middle)
const WL_RATIO = WL_Y / VIEW_H; // 0.5

function useElementSize(ref) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!ref.current) return;

    const el = ref.current;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;
      setSize({ width: cr.width, height: cr.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  return size;
}

export default function ShipVisualResponsive({
  result,
  // ratio controls overall height relative to width (mobile friendly)
  aspect = 520 / 220, // original ~2.36
  minHeight = 190,
  maxHeight = 280,
}) {
  const wrapRef = useRef(null);
  const { width: wrapW } = useElementSize(wrapRef);

  const shipRef = useRef(null);
  const lcfLineRef = useRef(null);
  const vRectRef = useRef(null);

  // Breakpoints (simple)
  const isMobile = wrapW > 0 && wrapW < 520;
  const isTablet = wrapW >= 520 && wrapW < 900;

  const lcfRatio = useMemo(() => {
    if (!result) return 0.5;
    const r = result.lcfRatio;
    return Number.isFinite(r) ? clamp(0, 1, r) : 0.5;
  }, [result]);

  const labels = useMemo(() => {
    if (!result) return null;
    return {
      Df: result.inputs?.Df,
      Da: result.inputs?.Da,
      Df_to: result.corrected?.Df,
      Da_to: result.corrected?.Da,
      dT: result.draftChange,
      trim: result.trim,
    };
  }, [result]);

  // Stable ids
  const uid = useMemo(() => Math.random().toString(36).slice(2), []);
  const hullClipId = useMemo(() => `hullClip-${uid}`, [uid]);
  const belowWlClipId = useMemo(() => `belowWlClip-${uid}`, [uid]);
  const hatchId = useMemo(() => `hatch-${uid}`, [uid]);

  // Compute responsive height from container width
  const height = useMemo(() => {
    if (!wrapW) return minHeight;
    const h = wrapW / aspect;
    return clamp(minHeight, maxHeight, h);
  }, [wrapW, aspect, minHeight, maxHeight]);

  useEffect(() => {
    if (!result) return;

    const ship = shipRef.current;
    const lcfLine = lcfLineRef.current;
    const vRect = vRectRef.current;
    if (!ship || !lcfLine || !wrapW) return;

    const ctx = gsap.context(() => {
      // --- ship motion (rise/sink) ---
      const pxPerM = isMobile ? 38 : 45; // slightly softer on small screens
      const yPx = clamp(-28, 28, result.draftChange * pxPerM);

      // --- trim rotation (visual only) ---
      const degPerM = isMobile ? 3.2 : 4.0;
      const rot = clamp(-6, 6, result.trim * degPerM);

      ship.style.transformOrigin = `${lcfRatio * 100}% 50%`;

      gsap.to(ship, { y: yPx, rotation: rot, duration: 0.9, ease: "power3.out" });

      // LCF line shifts with container width, not a fixed prop
      gsap.to(lcfLine, {
        x: (lcfRatio - 0.5) * (wrapW * 0.70),
        duration: 0.9,
        ease: "power3.out",
      });

      // --- volume shading animation ---
      if (vRect) {
        const abs = Math.min(1, Math.abs(result.draftChange) / 0.6);
        const h = 10 + abs * (isMobile ? 58 : 70);
        const opacity =
          abs < 0.02 ? 0 : result.draftChange > 0 ? 0.22 : 0.10;

        gsap.to(vRect, {
          attr: { y: WL_Y, height: h },
          opacity,
          duration: 0.9,
          ease: "power3.out",
        });
      }
    }, wrapRef);

    return () => ctx.revert();
  }, [result, lcfRatio, wrapW, isMobile]);

  return (
    <div
      ref={wrapRef}
      style={{
        width: "100%",
        // keep it responsive and predictable
        height,
        borderRadius: 14,
        border: "1px solid rgba(255,255,255,0.10)",
        background: "rgba(255,255,255,0.02)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* WATERLINE */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: `${WL_RATIO * 100}%`,
          height: 2,
          background: "rgba(255,255,255,0.20)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 10,
          top: `${WL_RATIO * 100}%`,
          transform: "translateY(-50%)",
          fontSize: 12,
          opacity: 0.7,
        }}
      >
        WL
      </div>

      {/* LCF vertical line */}
      <div
        ref={lcfLineRef}
        style={{
          position: "absolute",
          left: "50%",
          top: 0,
          bottom: 0,
          width: 2,
          background: "rgba(255,255,255,0.10)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 8,
          transform: "translateX(-50%)",
          fontSize: 12,
          opacity: 0.75,
        }}
      >
        LCF
      </div>

      {/* SHIP GROUP */}
      <div
        ref={shipRef}
        style={{
          position: "absolute",
          left: "50%",
          top: `${WL_RATIO * 100}%`,
          transform: `translate(-50%, -${WL_RATIO * 100}%)`,
          width: isMobile ? "88%" : isTablet ? "82%" : "78%",
          height: isMobile ? "44%" : "40%",
        }}
      >
        <svg
          viewBox="0 0 1000 220"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            overflow: "visible",
            pointerEvents: "none",
          }}
        >
          <defs>
            <clipPath id={hullClipId}>
              <path d="M 70 150 Q 90 95 145 78 Q 220 50 330 48 L 820 48 Q 900 50 930 80 Q 955 105 960 140 Q 965 175 940 188 Q 915 200 850 204 L 200 204 Q 120 200 92 184 Q 60 166 70 150 Z" />
            </clipPath>

            <clipPath id={belowWlClipId}>
              <rect x="0" y={WL_Y} width="1000" height={VIEW_H - WL_Y} />
            </clipPath>

            <pattern
              id={hatchId}
              patternUnits="userSpaceOnUse"
              width="18"
              height="18"
              patternTransform="rotate(45)"
            >
              <rect width="18" height="18" fill="rgba(0,0,0,0)" />
              <rect x="0" y="0" width="6" height="18" fill="rgba(255,255,255,0.10)" />
            </pattern>
          </defs>

          {/* hatch shading */}
          <g clipPath={`url(#${hullClipId})`}>
            <rect
              ref={vRectRef}
              x="70"
              y={WL_Y}
              width="890"
              height="20"
              fill={`url(#${hatchId})`}
              clipPath={`url(#${belowWlClipId})`}
              opacity="0.10"
            />
          </g>

          {/* hull */}
          <path
            d="M 70 150
               Q 90 95 145 78
               Q 220 50 330 48
               L 820 48
               Q 900 50 930 80
               Q 955 105 960 140
               Q 965 175 940 188
               Q 915 200 850 204
               L 200 204
               Q 120 200 92 184
               Q 60 166 70 150
               Z"
            fill="rgba(255,255,255,0.05)"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="2"
          />

          <path d="M 170 70 L 835 70" fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="2" />
          <path d="M 120 92 Q 85 110 78 150" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
          <path d="M 930 82 Q 955 110 958 140" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
        </svg>

        {/* centerline dashed */}
        <div
          style={{
            position: "absolute",
            left: "6%",
            right: "6%",
            top: "50%",
            height: 1,
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.35) 40%, rgba(255,255,255,0) 0%)",
            backgroundSize: "10px 1px",
            backgroundRepeat: "repeat-x",
            opacity: 0.55,
          }}
        />

        {/* Draft markers */}
        <DraftMarker x="12%" wlYPercent={50} />
        <DraftMarker x="88%" wlYPercent={50} />
      </div>

      {/* Draft cards (responsive layout) */}
      {result && (
        <div
          style={{
            position: "absolute",
            left: 10,
            right: 10,
            bottom: isMobile ? 42 : 44,
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
            gap: 10,
            pointerEvents: "none",
          }}
        >
          <DraftCard compact={isMobile} title="FWD Draft" before={labels?.Df} after={labels?.Df_to} />
          <DraftCard compact={isMobile} title="AFT Draft" before={labels?.Da} after={labels?.Da_to} align="right" />
        </div>
      )}

      {/* Bottom status */}
      <div
        style={{
          position: "absolute",
          left: 10,
          right: 10,
          bottom: 10,
          fontSize: isMobile ? 11 : 12,
          opacity: 0.85,
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          alignItems: "center",
        }}
      >
        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {result
            ? `${labels?.dT < 0 ? "Rise" : labels?.dT > 0 ? "Sink" : "No change"} ${fmt(
                Math.abs(labels?.dT),
                3
              )} m`
            : "Press Calculate to animate"}
        </span>
        <span style={{ opacity: 0.7, whiteSpace: "nowrap" }}>
          {result ? `Trim ${labels?.trim >= 0 ? "+" : ""}${fmt(labels?.trim, 3)} m` : ""}
        </span>
      </div>
    </div>
  );
}

function DraftMarker({ x, wlYPercent }) {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: `${wlYPercent}%`,
        transform: "translate(-50%, -50%)",
        width: 2,
        height: "95%",
        background: "rgba(255,255,255,0.12)",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
          width: 14,
          height: 2,
          background: "rgba(255,255,255,0.28)",
        }}
      />
    </div>
  );
}

function DraftCard({ title, before, after, align = "left", compact = false }) {
  return (
    <div
      style={{
        padding: compact ? "6px 10px" : "8px 12px",
        borderRadius: 12,
        border: "1px solid rgba(255,255,255,0.10)",
        background: "rgba(0,0,0,0.25)",
        fontSize: compact ? 11 : 12,
        lineHeight: 1.25,
        textAlign: align,
      }}
    >
      <div style={{ fontWeight: 800, opacity: 0.9 }}>{title}</div>
      <div style={{ opacity: 0.8 }}>Before: {fmt(before, 3)} m</div>
      <div style={{ opacity: 0.95, fontWeight: 800 }}>After: {fmt(after, 3)} m</div>
    </div>
  );
}
