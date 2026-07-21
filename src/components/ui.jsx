import { useEffect, useRef, useState } from "react";

/** count-up halus untuk angka yang berubah (tanpa animasi berlebihan) */
export function useCountUp(value, dur = 500) {
  const [v, setV] = useState(value);
  const from = useRef(value);
  const raf = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const a = from.current, b = value;
    cancelAnimationFrame(raf.current);
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      setV(a + (b - a) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf.current = requestAnimationFrame(tick);
      else from.current = b;
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value, dur]);
  return v;
}

export function Tile({ title, action, children, flush, style, className = "" }) {
  return (
    <section className={`tile ${className}`} style={style}>
      {title && (
        <header className="tile-hd">
          <h3>{title}</h3>
          <div className="grow" />
          {action}
        </header>
      )}
      <div className={`tile-bd ${flush ? "flush" : ""} grow`}>{children}</div>
    </section>
  );
}

export function Tag({ kind = "", children, square }) {
  return <span className={`tag ${kind} ${square ? "sq" : ""}`}>{children}</span>;
}

/** meter linier; ratio boleh >1 (di-clamp visual) */
export function Meter({ ratio, kind = "" }) {
  const pct = Math.max(0, Math.min(1, ratio || 0)) * 100;
  return (
    <div className={`meter ${kind}`}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

export function KV({ k, v, mono = true, kind }) {
  const color = kind === "ok" ? "var(--success)" : kind === "err" ? "var(--error)" : kind === "warn" ? "var(--warning)" : "var(--text)";
  return (
    <div className="kv">
      <span>{k}</span>
      <span className={mono ? "num" : ""} style={{ fontSize: 13, color, fontWeight: 500 }}>{v}</span>
    </div>
  );
}

/** angka ringkas dengan label kecil di atasnya (dipakai di strip metrik) */
export function Metric({ label, value, unit, kind, sub }) {
  const color = kind === "ok" ? "var(--success)" : kind === "err" ? "var(--error)" : kind === "warn" ? "var(--warning)" : "var(--text)";
  return (
    <div style={{ padding: "12px 16px", borderRight: "1px solid var(--border)", flex: "1 1 0", minWidth: 0 }}>
      <div className="label-up" style={{ marginBottom: 6 }}>{label}</div>
      <div className="row g4" style={{ alignItems: "baseline" }}>
        <span className="num" style={{ fontSize: 22, fontWeight: 500, color, letterSpacing: "-0.02em" }}>{value}</span>
        {unit && <span className="label" style={{ fontSize: 11 }}>{unit}</span>}
      </div>
      {sub && <div className="label" style={{ fontSize: 11, marginTop: 3, color: "var(--text-3)" }}>{sub}</div>}
    </div>
  );
}

/** indikator gerbang: batang bertingkat, bukan gauge melingkar bergaya */
export function GateBar({ ratio, pass }) {
  const kind = pass ? "ok" : ratio >= 0.6 ? "warn" : "err";
  return (
    <div className="col g4" style={{ minWidth: 120 }}>
      <Meter ratio={ratio} kind={kind} />
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className="label" style={{ fontSize: 10 }}>0</span>
        <span className="label" style={{ fontSize: 10 }}>target</span>
      </div>
    </div>
  );
}
