import { useStore } from "../state/store.jsx";
import { Tile, Tag, Meter, Metric, KV, useCountUp } from "../components/ui.jsx";
import { MODEL, IRR_WATERFALL, fmtPct } from "../lib/calc.js";

const LEVER_NOTE = {
  pasokan: "Volume UCO terkontrak dari modul Peta Kolektor.",
  izin: "Porsi volume terkontrak yang sudah tersertifikasi ISCC.",
  jaminan: "Premi kontrak bermandat — atur pada panel skenario.",
};

export default function DashboardGerbang() {
  const { gate, premiumUsd, setPremiumUsd, irr } = useStore();
  const irrA = useCountUp(irr);
  const decision = gate.decision;
  const tone = decision === "GO" ? "ok" : decision === "HOLD" ? "warn" : "err";
  const toneColor = decision === "GO" ? "var(--success)" : decision === "HOLD" ? "var(--warning)" : "var(--error)";
  const irrPass = irr >= MODEL.WACC_LOW;

  return (
    <div className="col g16">
      <div className="tile row" style={{ flexDirection: "row", flexWrap: "wrap" }}>
        <Metric label="Keputusan gerbang FID" value={decision} kind={tone}
          sub={`${gate.passed} dari 3 pengungkit lolos`} />
        <Metric label="IRR retrofit ter-gerbang" value={fmtPct(irrA)} kind={irrPass ? "ok" : "err"}
          sub={`pita WACC ${fmtPct(MODEL.WACC_LOW)}–${fmtPct(MODEL.WACC_HIGH)}`} />
        <Metric label="Nilai FID" value={MODEL.FID_CAPEX_JT} unit="USD jt" sub="retrofit skala penuh (P50)" />
        <Metric label="Syarat lolos" value="≥ 2 / 3" sub="robust hingga CAPEX P90" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 320px", gap: 16, alignItems: "start" }}>
        {/* pengungkit */}
        <div className="col g16">
          <Tile title="Tiga pengungkit gerbang G1" flush>
            <table className="dt">
              <thead>
                <tr>
                  <th>Pengungkit</th>
                  <th style={{ width: 150 }}>Capaian</th>
                  <th className="r">Nilai / target</th>
                  <th className="r">Status</th>
                </tr>
              </thead>
              <tbody>
                {gate.levers.map((l) => (
                  <tr key={l.key}>
                    <td>
                      <div className="col g4">
                        <span style={{ fontWeight: 500 }}>{l.label}</span>
                        <span className="label" style={{ fontSize: 11 }}>{LEVER_NOTE[l.key]}</span>
                      </div>
                    </td>
                    <td><Meter ratio={l.ratio} kind={l.pass ? "ok" : l.ratio >= 0.6 ? "warn" : "err"} /></td>
                    <td className="r num" style={{ whiteSpace: "nowrap" }}>{l.detail}</td>
                    <td className="r">
                      <Tag kind={l.pass ? "ok" : l.ratio >= 0.6 ? "warn" : "err"}>
                        {l.pass ? "lolos" : l.ratio >= 0.6 ? "hampir" : "kurang"}
                      </Tag>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tile>

          <Tile title="Skenario premi kontrak">
            <div className="col g12">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="label">Premi realisasi terhadap jet fosil</span>
                <span className="num" style={{ fontSize: 14, fontWeight: 500,
                  color: premiumUsd >= MODEL.PREMIUM_REQ_WACC9 ? "var(--success)" : "var(--warning)" }}>
                  USD {premiumUsd}/t
                </span>
              </div>
              <input type="range" min={0} max={900} step={5} value={premiumUsd}
                onChange={(e) => setPremiumUsd(+e.target.value)} aria-label="Premi kontrak USD per ton" />
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="label" style={{ fontSize: 11 }}>0</span>
                <span className="label" style={{ fontSize: 11, color: "var(--success)" }}>
                  butuh {MODEL.PREMIUM_REQ_WACC9} → WACC 9%
                </span>
                <span className="label" style={{ fontSize: 11 }}>plafon UK ≈ {MODEL.UK_BUYOUT_USD}</span>
              </div>
              <p className="label" style={{ lineHeight: 1.5, borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                Buy-out Inggris adalah <strong>plafon</strong> kesediaan bayar, bukan harga jual.
                Premi yang dibutuhkan hanya ±4% dari plafon tersebut.
              </p>
            </div>
          </Tile>
        </div>

        {/* keputusan */}
        <div className="col g16">
          <Tile title="Keputusan">
            <div className="col g12">
              <div style={{ borderLeft: `3px solid ${toneColor}`, paddingLeft: 12 }}>
                <div className="h-lg" style={{ color: toneColor, fontSize: 28 }}>{decision}</div>
                <div className="label">FID retrofit USD {MODEL.FID_CAPEX_JT} jt</div>
              </div>
              <div>
                {gate.levers.map((l) => (
                  <KV key={l.key} k={l.label} v={l.pass ? "lolos" : "belum"} mono={false} kind={l.pass ? "ok" : undefined} />
                ))}
              </div>
              <p className="label" style={{ lineHeight: 1.55, background: "var(--bg)", padding: 10, borderLeft: `2px solid ${toneColor}` }}>
                {decision === "GO" && "Aturan pra-komit terpenuhi. Lanjut FID retrofit; syarat pencairan lender identik dengan kriteria gerbang ini."}
                {decision === "HOLD" && "Baru satu pengungkit lolos. Perkuat pasokan, sertifikasi, atau premi hingga minimal dua sebelum FID."}
                {decision === "NO-GO" && "Tidak ada pengungkit lolos. Modal tidak dilepas ke kilang; portofolio hijau minimum berjalan lewat biogas."}
              </p>
            </div>
          </Tile>

          <Tile title="IRR terhadap pita WACC">
            <div className="col g12">
              <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
                <span className="label">Estimasi IRR</span>
                <span className="num" style={{ fontSize: 22, fontWeight: 500, color: irrPass ? "var(--success)" : "var(--error)" }}>
                  {fmtPct(irrA)}
                </span>
              </div>
              <div style={{ position: "relative", height: 8 }}>
                <Meter ratio={irr / 0.30} kind={irrPass ? "ok" : "err"} />
                <span style={{
                  position: "absolute", top: -3, bottom: -3,
                  left: `${(MODEL.WACC_LOW / 0.30) * 100}%`,
                  width: `${((MODEL.WACC_HIGH - MODEL.WACC_LOW) / 0.30) * 100}%`,
                  border: "1px solid var(--warning)", background: "rgba(241,194,27,.16)",
                }} />
              </div>
              <div>
                <KV k="Base P50 (tanpa pengungkit)" v={fmtPct(IRR_WATERFALL.base)} kind="err" />
                <KV k="+ pasokan terkontrak" v={fmtPct(IRR_WATERFALL.feedstock)} />
                <KV k="+ premi bermandat" v={fmtPct(IRR_WATERFALL.premium)} />
                <KV k="keduanya" v={fmtPct(IRR_WATERFALL.both)} kind="ok" />
              </div>
              <p className="label" style={{ fontSize: 11, lineHeight: 1.5 }}>
                Nilai diskret dari waterfall model (Model_Maung_SAF.xlsx, sheet Waterfall) — bukan interpolasi.
              </p>
            </div>
          </Tile>
        </div>
      </div>
    </div>
  );
}
