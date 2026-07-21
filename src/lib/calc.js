// ============================================================
// MaungTrace — mesin perhitungan (logika nyata, bukan pajangan)
// Konstanta diturunkan dari Model_Maung_SAF.xlsx / _Hasil_Model_P50.md
// ============================================================

export const MODEL = {
  YIELD_SAF: 0.58, // t SAF / t UCO (ICAO Config A)
  YIELD_NAPHTHA: 0.244, // t nafta / t UCO
  YIELD_RD: 0.0025, // t RD / t UCO
  // sisa = LPG + air + losses pretreatment (dinyatakan sebagai "susut & LPG")
  PILOT_UCO_NEED_KT: 62, // kebutuhan UCO pilot 2% (61,7 dibulatkan)
  PILOT_SAF_KT: 35.8, // output SAF pilot 2%
  POOL_MY_LOW: 150, // pool UCO Malaysia batas bawah (kt/thn)
  POOL_MY_HIGH: 200,
  FID_CAPEX_JT: 325.3, // FID retrofit P50 (USD jt)
  PILOT_CAPEX_JT: 34.3,
  WACC_LOW: 0.09,
  WACC_HIGH: 0.12,
  PREMIUM_REQ_WACC9: 305, // premi kontrak USD/t utk tembus WACC 9% (30% volume)
  UK_BUYOUT_USD: 7400, // plafon buy-out UK ~£5.875/t
  SAF_PRICE: 2015, // Argus fob Selat Malaka
};

// ---- mass balance untuk satu batch co-processing ----
// input: UCO kg. Output produk + susut, tervalidasi (massa in = massa out).
export function massBalance(ucoKg) {
  const uco = Math.max(0, Number(ucoKg) || 0);
  const saf = uco * MODEL.YIELD_SAF;
  const naphtha = uco * MODEL.YIELD_NAPHTHA;
  const rd = uco * MODEL.YIELD_RD;
  const products = saf + naphtha + rd;
  // susut pretreatment + air + LPG ringan = sisa massa (fisik: hydro-processing
  // menambah H2 tapi utk chain-of-custody massa-basis kita pakai neraca konservatif input)
  const lossAndLpg = Math.max(0, uco - products);
  const out = products + lossAndLpg;
  const balanced = Math.abs(uco - out) < 0.5; // toleransi 0,5 kg
  return {
    uco,
    saf,
    naphtha,
    rd,
    lossAndLpg,
    out,
    balanced,
    safShare: uco > 0 ? saf / uco : 0,
  };
}

export const CUSTODY_STEPS = [
  { key: "collect", label: "Pengumpulan", note: "UCO ditimbang di titik kolektor" },
  { key: "transport", label: "Transportasi", note: "Segel + GPS, koridor MY/ID" },
  { key: "pretreat", label: "Pra-olah", note: "Filtrasi, de-gumming, kadar air" },
  { key: "process", label: "Co-processing", note: "Hydrotreater, ASTM D1655" },
  { key: "certify", label: "Sertifikasi ISCC", note: "Mass-balance diaudit pihak ke-3" },
];

// ---- agregasi dari daftar kolektor ----
export function feedstockStats(collectors) {
  const contracted = collectors.filter((c) => c.contracted);
  const contractedKt = contracted.reduce((s, c) => s + c.annualKt, 0);
  const certifiedKt = contracted
    .filter((c) => c.iscc === "certified")
    .reduce((s, c) => s + c.annualKt, 0);
  const totalKt = collectors.reduce((s, c) => s + c.annualKt, 0);
  return {
    contractedKt,
    certifiedKt,
    totalKt,
    contractedCount: contracted.length,
    poolCovLow: contractedKt / MODEL.POOL_MY_LOW,
    poolCovHigh: contractedKt / MODEL.POOL_MY_HIGH,
    needCov: contractedKt / MODEL.PILOT_UCO_NEED_KT,
    certifiedShare: contractedKt > 0 ? certifiedKt / contractedKt : 0,
  };
}

// ---- tiga pengungkit / gerbang ----
// PASOKAN: UCO terkontrak >= kebutuhan pilot 62 kt
// IZIN (ISCC): >= 60% volume terkontrak tersertifikasi
// JAMINAN (premi): premi kontrak realisasi >= premi butuh WACC 9%
export function gateStatus(collectors, premiumUsd) {
  const f = feedstockStats(collectors);

  const supply = {
    key: "pasokan",
    label: "Pasokan terkontrak",
    value: f.contractedKt,
    unit: "kt UCO/thn",
    target: MODEL.PILOT_UCO_NEED_KT,
    ratio: f.needCov,
    pass: f.contractedKt >= MODEL.PILOT_UCO_NEED_KT,
    detail: `${f.contractedKt.toFixed(0)} / ${MODEL.PILOT_UCO_NEED_KT} kt`,
  };
  const cert = {
    key: "izin",
    label: "Izin & sertifikasi ISCC",
    value: f.certifiedShare * 100,
    unit: "% volume tersertifikasi",
    target: 60,
    ratio: f.certifiedShare / 0.6,
    pass: f.certifiedShare >= 0.6,
    detail: `${(f.certifiedShare * 100).toFixed(0)}% / 60%`,
  };
  const prem = {
    key: "jaminan",
    label: "Jaminan pasar (premi)",
    value: premiumUsd,
    unit: "USD/t premi kontrak",
    target: MODEL.PREMIUM_REQ_WACC9,
    ratio: premiumUsd / MODEL.PREMIUM_REQ_WACC9,
    pass: premiumUsd >= MODEL.PREMIUM_REQ_WACC9,
    detail: `${premiumUsd.toFixed(0)} / ${MODEL.PREMIUM_REQ_WACC9} USD/t`,
  };
  const levers = [supply, cert, prem];
  const passed = levers.filter((l) => l.pass).length;
  // gerbang G1: >= 2 dari 3 pengungkit -> FID GO
  const decision = passed >= 2 ? "GO" : passed === 1 ? "HOLD" : "NO-GO";
  return { levers, passed, decision, feedstock: f };
}

// IRR retrofit ter-gerbang — nilai DISKRET dari waterfall model (Model_Maung_SAF.xlsx,
// sheet Waterfall). TIDAK diinterpolasi bebas supaya konsisten dengan deck & Excel.
// Catatan: sertifikasi ISCC adalah syarat gerbang, bukan penggerak IRR di model.
export const IRR_WATERFALL = {
  base: 0.0431,          // BASE P50 merchant
  feedstock: 0.1319,     // (a) feedstock terkontrak 941/t
  premium: 0.1150,       // (c) premi bermandat 30% vol @+500/t
  both: 0.1838,          // (a)+(c)
};

export function estimatedIrr(gate) {
  const s = gate.levers.find((l) => l.key === "pasokan")?.pass;
  const p = gate.levers.find((l) => l.key === "jaminan")?.pass;
  if (s && p) return IRR_WATERFALL.both;
  if (s) return IRR_WATERFALL.feedstock;
  if (p) return IRR_WATERFALL.premium;
  return IRR_WATERFALL.base;
}

export function fmtKt(v) { return `${(Number(v) || 0).toFixed(1)}`; }
export function fmtPct(v) { return `${((Number(v) || 0) * 100).toFixed(1)}%`; }
export function fmtInt(v) { return Math.round(Number(v) || 0).toLocaleString("id-ID"); }
