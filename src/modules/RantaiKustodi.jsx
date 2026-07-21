import { useMemo, useState } from "react";
import { useStore } from "../state/store.jsx";
import { Tile, Tag, Meter, Metric, KV } from "../components/ui.jsx";
import { massBalance, CUSTODY_STEPS, fmtInt } from "../lib/calc.js";

export default function RantaiKustodi() {
  const { collectors, batches, addBatch, advanceBatch } = useStore();
  const sources = collectors.filter((c) => c.contracted);
  const [srcId, setSrcId] = useState(sources[0]?.id || "");
  const [kg, setKg] = useState(50000);

  const src = collectors.find((c) => c.id === srcId) || sources[0];
  const mb = useMemo(() => massBalance(kg), [kg]);

  const create = () => {
    if (!src || mb.uco <= 0) return;
    addBatch({
      srcId: src.id, srcName: src.name, ucoKg: mb.uco,
      saf: mb.saf, naphtha: mb.naphtha, rd: mb.rd, loss: mb.lossAndLpg, balanced: mb.balanced,
    });
  };

  const totalSaf = batches.reduce((s, b) => s + b.saf, 0);
  const totalUco = batches.reduce((s, b) => s + b.ucoKg, 0);
  const certified = batches.filter((b) => b.stepIdx >= CUSTODY_STEPS.length - 1).length;

  return (
    <div className="col g16">
      <div className="tile row" style={{ flexDirection: "row", flexWrap: "wrap" }}>
        <Metric label="Batch tercatat" value={batches.length} sub="sejak sesi dimulai" />
        <Metric label="UCO diproses" value={fmtInt(totalUco / 1000)} unit="t" />
        <Metric label="SAF dihasilkan" value={fmtInt(totalSaf / 1000)} unit="t" kind="ok" />
        <Metric label="Batch tersertifikasi" value={certified} unit={`/ ${batches.length || 0}`}
          kind={certified > 0 ? "ok" : undefined} sub="rantai kustodi lengkap" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "340px minmax(0,1fr)", gap: 16, alignItems: "start" }}>
        {/* input + neraca */}
        <div className="col g16">
          <Tile title="Registrasi batch">
            <div className="col g16">
              <div className="col g4">
                <label className="label-up" htmlFor="src">Sumber</label>
                <select id="src" value={srcId} onChange={(e) => setSrcId(e.target.value)}>
                  {sources.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  {sources.length === 0 && <option>— belum ada kontrak aktif —</option>}
                </select>
              </div>
              <div className="col g4">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <label className="label-up" htmlFor="kg">Massa UCO masuk</label>
                  <span className="num" style={{ fontSize: 13 }}>{fmtInt(kg)} kg</span>
                </div>
                <input id="kg" type="range" min={5000} max={200000} step={1000}
                  value={kg} onChange={(e) => setKg(+e.target.value)} />
              </div>
              <button onClick={create} disabled={!src}>Catat batch</button>
            </div>
          </Tile>

          <Tile title="Neraca massa"
            action={<Tag kind={mb.balanced ? "ok" : "err"}>{mb.balanced ? "seimbang" : "selisih"}</Tag>}>
            <div className="col g12">
              <Split label="SAF (jet)" kg={mb.saf} share={mb.saf / mb.uco} kind="ok" />
              <Split label="Bio-nafta" kg={mb.naphtha} share={mb.naphtha / mb.uco} kind="warn" />
              <Split label="Renewable diesel" kg={mb.rd} share={mb.rd / mb.uco} />
              <Split label="Susut & LPG" kg={mb.lossAndLpg} share={mb.lossAndLpg / mb.uco} />
              <div style={{ borderTop: "1px solid var(--border-strong)", paddingTop: 8 }}>
                <KV k="Σ keluar / masuk" v={`${fmtInt(mb.out)} / ${fmtInt(mb.uco)} kg`} kind={mb.balanced ? "ok" : "err"} />
                <KV k="Rendemen SAF" v={`${(mb.safShare * 100).toFixed(1)}%`} />
              </div>
              <p className="label" style={{ lineHeight: 1.5 }}>
                Yield 0,58 t SAF per t UCO (ICAO Config A). Neraca basis-input untuk chain-of-custody ISCC.
              </p>
            </div>
          </Tile>
        </div>

        {/* buku besar */}
        <Tile title="Buku besar rantai kustodi" flush
          action={<span className="label">mass-balance ISCC</span>}>
          {batches.length === 0 ? (
            <div className="col g8" style={{ padding: 40, alignItems: "center", textAlign: "center" }}>
              <span className="h-sm" style={{ color: "var(--text-2)" }}>Belum ada batch</span>
              <span className="label">Registrasikan batch di panel kiri untuk memulai rantai kustodi.</span>
            </div>
          ) : (
            <div>
              {batches.map((b) => (
                <article key={b.id} style={{ padding: 16, borderBottom: "1px solid var(--border)" }}>
                  <div className="row g12" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
                    <div className="row g8">
                      <span className="num" style={{ fontWeight: 600 }}>{b.id}</span>
                      <span className="label">{b.srcName}</span>
                    </div>
                    <span className="num label">{fmtInt(b.ucoKg)} kg UCO → {fmtInt(b.saf)} kg SAF</span>
                  </div>
                  <Pipeline stepIdx={b.stepIdx} onAdvance={() => advanceBatch(b.id)} />
                </article>
              ))}
            </div>
          )}
        </Tile>
      </div>
    </div>
  );
}

function Split({ label, kg, share, kind }) {
  return (
    <div className="col g4">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className="label">{label}</span>
        <span className="num" style={{ fontSize: 12 }}>{fmtInt(kg)} kg</span>
      </div>
      <Meter ratio={share} kind={kind} />
    </div>
  );
}

function Pipeline({ stepIdx, onAdvance }) {
  const last = CUSTODY_STEPS.length - 1;
  const done = stepIdx >= last;
  return (
    <div className="col g8" style={{ marginTop: 14 }}>
      <div className="row" style={{ gap: 0, flexWrap: "nowrap" }}>
        {CUSTODY_STEPS.map((s, i) => {
          const active = i <= stepIdx;
          return (
            <div key={s.key} className="row grow" style={{ minWidth: 0 }}>
              <div className="col g4" style={{ alignItems: "center", minWidth: 0, flex: "0 0 auto", width: 84 }}>
                <span style={{
                  width: 20, height: 20, display: "grid", placeItems: "center",
                  background: active ? "var(--success)" : "var(--panel)",
                  border: `1px solid ${active ? "var(--success)" : "var(--border-hard)"}`,
                  color: active ? "#fff" : "var(--text-3)",
                  fontFamily: "var(--mono)", fontSize: 10, borderRadius: 2,
                }}>{active ? "✓" : i + 1}</span>
                <span className="label" style={{ fontSize: 10, textAlign: "center", color: active ? "var(--text)" : "var(--text-3)" }}>{s.label}</span>
              </div>
              {i < last && (
                <span className="grow" style={{
                  height: 1, marginTop: -18,
                  background: i < stepIdx ? "var(--success)" : "var(--border-strong)",
                }} />
              )}
            </div>
          );
        })}
      </div>
      <div className="row" style={{ justifyContent: "space-between", marginTop: 4 }}>
        <span className="label" style={{ color: done ? "var(--success)" : "var(--text-2)" }}>
          {done ? "Tersertifikasi ISCC — mass-balance terverifikasi" : CUSTODY_STEPS[stepIdx].note}
        </span>
        <button className="ghost sm" onClick={onAdvance} disabled={done}>
          {done ? "Selesai" : "Tahap berikutnya"}
        </button>
      </div>
    </div>
  );
}
