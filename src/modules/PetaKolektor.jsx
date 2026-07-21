import { useEffect, useRef } from "react";
import { useStore } from "../state/store.jsx";
import { REFINERY } from "../data/seed.js";
import { MapScene } from "../three/MapScene.js";
import { Tile, Tag, Meter, Metric, useCountUp } from "../components/ui.jsx";
import { MODEL } from "../lib/calc.js";

const isccTag = (s) =>
  s === "certified" ? <Tag kind="ok" square>ISCC aktif</Tag>
  : s === "pending" ? <Tag kind="warn" square>audit berjalan</Tag>
  : <Tag square>belum diaudit</Tag>;

export default function PetaKolektor() {
  const { collectors, selectedId, setSelectedId, toggleContract, certify, stats } = useStore();
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const scene = new MapScene(canvasRef.current);
    sceneRef.current = scene;
    scene.resize();
    scene.start();
    const ro = new ResizeObserver(() => scene.resize());
    if (wrapRef.current) ro.observe(wrapRef.current);
    const t = setTimeout(() => scene.resize(), 80);
    return () => { clearTimeout(t); ro.disconnect(); scene.dispose(); sceneRef.current = null; };
  }, []);

  useEffect(() => {
    sceneRef.current?.setData(collectors, REFINERY, selectedId);
  }, [collectors, selectedId]);

  const kt = useCountUp(stats.contractedKt);
  const needMet = stats.contractedKt >= MODEL.PILOT_UCO_NEED_KT;

  return (
    <div className="col g16">
      {/* strip metrik */}
      <div className="tile row" style={{ flexDirection: "row", flexWrap: "wrap" }}>
        <Metric label="UCO terkontrak" value={kt.toFixed(1)} unit="kt/thn"
          kind={needMet ? "ok" : "warn"} sub={`${stats.contractedCount} kolektor aktif`} />
        <Metric label="Cakupan kebutuhan pilot" value={(stats.needCov * 100).toFixed(0)} unit="%"
          kind={needMet ? "ok" : "warn"} sub={`target ${MODEL.PILOT_UCO_NEED_KT} kt`} />
        <Metric label="Porsi pool Malaysia" value={`${(stats.poolCovHigh * 100).toFixed(0)}–${(stats.poolCovLow * 100).toFixed(0)}`} unit="%"
          sub={`pool ${MODEL.POOL_MY_LOW}–${MODEL.POOL_MY_HIGH} kt`} />
        <Metric label="Volume tersertifikasi" value={(stats.certifiedShare * 100).toFixed(0)} unit="%"
          kind={stats.certifiedShare >= 0.6 ? "ok" : "warn"} sub="ambang gerbang 60%" />
      </div>

      {/* peta + ringkasan */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 300px", gap: 16 }}>
        <Tile title="Jaringan feedstock — Selat Malaka" flush
          action={<span className="label">{collectors.filter(c => c.contracted).length} arus aktif</span>}>
          <div ref={wrapRef} style={{ position: "relative", height: 380, background: "#fbf8f3" }}>
            <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
            <div style={{ position: "absolute", left: 16, bottom: 14, display: "flex", gap: 16 }}>
              <Legend c="var(--success)" t="Terkontrak + ISCC" />
              <Legend c="var(--warning)" t="Terkontrak, audit berjalan" />
              <Legend c="#a9a093" t="Belum terkontrak" />
              <Legend c="var(--brand)" t="Kilang Johor" square />
            </div>
          </div>
        </Tile>

        <Tile title="Neraca pasokan">
          <div className="col g16">
            <div className="col g8">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="label">Terhadap kebutuhan pilot</span>
                <span className="num" style={{ fontSize: 12, color: needMet ? "var(--success)" : "var(--warning)" }}>
                  {stats.contractedKt.toFixed(1)} / {MODEL.PILOT_UCO_NEED_KT} kt
                </span>
              </div>
              <Meter ratio={stats.needCov} kind={needMet ? "ok" : "warn"} />
            </div>
            <div className="col g8">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="label">Terhadap pool Malaysia</span>
                <span className="num" style={{ fontSize: 12, color: "var(--text-2)" }}>
                  {MODEL.POOL_MY_LOW}–{MODEL.POOL_MY_HIGH} kt
                </span>
              </div>
              <Meter ratio={stats.poolCovLow} />
            </div>
            <p className="label" style={{ lineHeight: 1.5, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
              Pilot 2% menyerap {MODEL.PILOT_UCO_NEED_KT} kt UCO — di bawah pool Malaysia.
              Skala penuh (~430 kt) memerlukan koridor impor Indonesia.
            </p>
          </div>
        </Tile>
      </div>

      {/* tabel kolektor */}
      <Tile title="Kolektor UCO" flush action={<span className="label">{collectors.length} entitas</span>}>
        <div style={{ overflowX: "auto" }}>
          <table className="dt">
            <thead>
              <tr>
                <th>Kolektor</th>
                <th>Wilayah</th>
                <th className="r">Pasokan</th>
                <th className="r">Titik</th>
                <th>Sertifikasi</th>
                <th>Kontrak</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {collectors.map((c) => (
                <tr key={c.id} className={selectedId === c.id ? "sel" : ""} onClick={() => setSelectedId(c.id)} style={{ cursor: "pointer" }}>
                  <td style={{ fontWeight: 500 }}>{c.name}</td>
                  <td><span className="label">{c.state} · {c.region}</span></td>
                  <td className="r num">{c.annualKt.toFixed(0)} kt</td>
                  <td className="r num" style={{ color: "var(--text-2)" }}>{c.sites}</td>
                  <td>{isccTag(c.iscc)}</td>
                  <td>{c.contracted ? <Tag kind="ok">aktif</Tag> : <Tag>tidak</Tag>}</td>
                  <td className="r">
                    <div className="row g8" style={{ justifyContent: "flex-end" }}>
                      <button className={c.contracted ? "ghost sm" : "sm"}
                        onClick={(e) => { e.stopPropagation(); toggleContract(c.id); }}>
                        {c.contracted ? "Akhiri" : "Kontrak"}
                      </button>
                      <button className="ghost sm" disabled={c.iscc === "certified"}
                        onClick={(e) => { e.stopPropagation(); certify(c.id); }}>
                        Audit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tile>
    </div>
  );
}

function Legend({ c, t, square }) {
  return (
    <span className="row g4">
      <i style={{ width: 8, height: 8, background: c, borderRadius: square ? 0 : "50%", display: "block" }} />
      <span className="label" style={{ fontSize: 11 }}>{t}</span>
    </span>
  );
}
