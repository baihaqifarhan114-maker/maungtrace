import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { StoreProvider, useStore } from "./state/store.jsx";
import PetaKolektor from "./modules/PetaKolektor.jsx";
import RantaiKustodi from "./modules/RantaiKustodi.jsx";
import DashboardGerbang from "./modules/DashboardGerbang.jsx";
import { MODEL } from "./lib/calc.js";

const MODULES = [
  { id: "peta", label: "Peta Kolektor", desc: "Jaringan feedstock", Icon: IconNetwork, Comp: PetaKolektor },
  { id: "rantai", label: "Rantai Kustodi", desc: "Mass-balance ISCC", Icon: IconChain, Comp: RantaiKustodi },
  { id: "gerbang", label: "Gerbang FID", desc: "Keputusan investasi", Icon: IconGate, Comp: DashboardGerbang },
];

function Shell() {
  const [active, setActive] = useState("peta");
  const mainRef = useRef(null);
  const mod = MODULES.find((m) => m.id === active);
  const { gate, stats } = useStore();

  useEffect(() => {
    if (mainRef.current) {
      gsap.fromTo(mainRef.current, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.28, ease: "power2.out" });
    }
    mainRef.current?.parentElement?.scrollTo?.({ top: 0 });
  }, [active]);

  const tone = gate.decision === "GO" ? "var(--success)" : gate.decision === "HOLD" ? "var(--warning)" : "var(--error)";

  return (
    <div style={{ display: "grid", gridTemplateRows: "48px 1fr", height: "100%", minHeight: 0 }}>
      {/* header produk */}
      <header style={{
        background: "var(--brand)", color: "#fff", display: "flex", alignItems: "center",
        gap: 16, padding: "0 16px", borderBottom: "1px solid #06202b",
      }}>
        <div className="row g8">
          <Mark />
          <span style={{ fontWeight: 600, fontSize: 14, letterSpacing: "-0.01em" }}>
            MaungTrace
          </span>
          <span style={{ fontSize: 12, opacity: 0.6 }}>MRV Console</span>
        </div>
        <span style={{ width: 1, height: 20, background: "rgba(255,255,255,.2)" }} />
        <nav aria-label="Breadcrumb" style={{ fontSize: 12, opacity: 0.75 }}>
          Maung Asia <span style={{ opacity: 0.5 }}>/</span> Pilot co-processing 2% <span style={{ opacity: 0.5 }}>/</span>{" "}
          <span style={{ opacity: 1 }}>{mod.label}</span>
        </nav>
        <div className="grow" />
        <div className="row g8" style={{ fontSize: 12 }}>
          <span style={{ opacity: 0.65 }}>Gerbang FID</span>
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: "rgba(255,255,255,.1)", padding: "3px 10px", borderRadius: 2,
          }}>
            <i style={{ width: 7, height: 7, background: tone, borderRadius: "50%", display: "block" }} />
            <b style={{ fontWeight: 600 }}>{gate.decision}</b>
            <span style={{ opacity: 0.7 }}>{gate.passed}/3</span>
          </span>
        </div>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "232px minmax(0,1fr)", minHeight: 0 }}>
        {/* rail navigasi */}
        <nav style={{
          background: "var(--panel)", borderRight: "1px solid var(--border)",
          display: "flex", flexDirection: "column", overflowY: "auto", minHeight: 0,
        }}>
          <div style={{ padding: "16px 16px 8px" }}><span className="label-up">Modul</span></div>
          {MODULES.map((m) => {
            const on = active === m.id;
            return (
              <button key={m.id} onClick={() => setActive(m.id)} aria-current={on ? "page" : undefined}
                style={{
                  display: "flex", alignItems: "center", gap: 12, textAlign: "left",
                  padding: "12px 16px", background: on ? "var(--selected)" : "transparent",
                  color: "var(--text)", border: "none", borderRadius: 0,
                  boxShadow: on ? "inset 3px 0 0 var(--accent)" : "none", cursor: "pointer",
                }}>
                <m.Icon color={on ? "var(--accent)" : "var(--text-2)"} />
                <span className="col" style={{ gap: 2 }}>
                  <span style={{ fontSize: 13, fontWeight: on ? 600 : 500 }}>{m.label}</span>
                  <span className="label" style={{ fontSize: 11 }}>{m.desc}</span>
                </span>
              </button>
            );
          })}

          <div style={{ padding: "20px 16px 8px" }}><span className="label-up">Basis pilot</span></div>
          <div style={{ padding: "0 16px 16px" }}>
            <Row k="Kebutuhan UCO" v={`${MODEL.PILOT_UCO_NEED_KT} kt`} />
            <Row k="Output SAF" v={`${MODEL.PILOT_SAF_KT} kt`} />
            <Row k="CAPEX pilot" v={`$${MODEL.PILOT_CAPEX_JT} jt`} />
            <Row k="Terkontrak" v={`${stats.contractedKt.toFixed(0)} kt`} hi />
          </div>

          <div className="grow" />
          <p className="label" style={{ fontSize: 10, lineHeight: 1.5, padding: 16, borderTop: "1px solid var(--border)" }}>
            Prototipe MRV. Data kolektor ilustratif; parameter model dari basis P50 Maung SAF.
          </p>
        </nav>

        {/* konten — SCROLLABLE */}
        <main style={{ overflowY: "auto", minHeight: 0, background: "var(--bg)" }}>
          <div ref={mainRef} style={{ padding: 16 }}>
            <div className="col g4" style={{ marginBottom: 16 }}>
              <h1 className="h-lg">{mod.label}</h1>
              <p className="label">{mod.desc}</p>
            </div>
            <mod.Comp />
          </div>
        </main>
      </div>
    </div>
  );
}

function Row({ k, v, hi }) {
  return (
    <div className="row" style={{ justifyContent: "space-between", padding: "4px 0" }}>
      <span className="label" style={{ fontSize: 11 }}>{k}</span>
      <span className="num" style={{ fontSize: 12, color: hi ? "var(--success)" : "var(--text)" }}>{v}</span>
    </div>
  );
}

function Mark() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <rect width="20" height="20" fill="#ffffff" fillOpacity="0.12" rx="2" />
      <path d="M4 14 L7.5 6 L10 11 L12.5 6 L16 14" fill="none" stroke="#ffffff" strokeWidth="1.6"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconNetwork({ color }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" aria-hidden="true">
    <circle cx="5" cy="6" r="2" /><circle cx="5" cy="18" r="2" /><circle cx="19" cy="12" r="2.5" />
    <path d="M7 6.8 L16.6 11 M7 17.2 L16.6 13" /></svg>;
}
function IconChain({ color }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" aria-hidden="true">
    <rect x="3" y="9.5" width="7" height="5" rx="2.5" /><rect x="14" y="9.5" width="7" height="5" rx="2.5" />
    <path d="M10 12h4" /></svg>;
}
function IconGate({ color }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" aria-hidden="true">
    <path d="M4 19V7l8-3 8 3v12" /><path d="M4 19h16M12 4v15" /></svg>;
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
