// ============================================================
// Data dummy realistis — jaringan kolektor UCO (fiktif, ilustratif)
// x/y = koordinat skematik peta (0..1). status ISCC: certified|pending|none
// annualKt = pasokan UCO tahunan (kt/thn). region: MY | ID (koridor)
// ============================================================

export const REFINERY = { x: 0.52, y: 0.44, name: "Kilang Maung — Johor (host pilot)" };

export const SEED_COLLECTORS = [
  { id: "c1", name: "Klang Valley F&B Grease Co-op", region: "MY", state: "Selangor", x: 0.46, y: 0.30, annualKt: 22, iscc: "certified", contracted: true, sites: 320 },
  { id: "c2", name: "Penang Hawker Oil Network", region: "MY", state: "Pulau Pinang", x: 0.34, y: 0.16, annualKt: 15, iscc: "certified", contracted: true, sites: 210 },
  { id: "c3", name: "Johor Hotel & Resort UCO", region: "MY", state: "Johor", x: 0.55, y: 0.52, annualKt: 12, iscc: "pending", contracted: true, sites: 90 },
  { id: "c4", name: "FELDA Estate Kitchen Waste", region: "MY", state: "Pahang", x: 0.62, y: 0.30, annualKt: 18, iscc: "pending", contracted: false, sites: 145 },
  { id: "c5", name: "KL Central Mall Collectors", region: "MY", state: "W. Persekutuan", x: 0.48, y: 0.34, annualKt: 9, iscc: "certified", contracted: true, sites: 64 },
  { id: "c6", name: "Melaka Coastal Fryers", region: "MY", state: "Melaka", x: 0.50, y: 0.46, annualKt: 7, iscc: "none", contracted: false, sites: 51 },
  { id: "c7", name: "Sabah Port UCO Aggregator", region: "MY", state: "Sabah", x: 0.86, y: 0.24, annualKt: 11, iscc: "none", contracted: false, sites: 78 },
  // koridor impor Indonesia (jaringan grup Maung — 35% jalur eksis)
  { id: "c8", name: "Batam Cross-Border UCO Hub", region: "ID", state: "Kepri", x: 0.58, y: 0.60, annualKt: 20, iscc: "pending", contracted: true, sites: 240 },
  { id: "c9", name: "Medan Culinary Grease Line", region: "ID", state: "Sumut", x: 0.30, y: 0.62, annualKt: 16, iscc: "none", contracted: false, sites: 190 },
  { id: "c10", name: "Jakarta Restaurant Collective", region: "ID", state: "DKI Jakarta", x: 0.44, y: 0.82, annualKt: 24, iscc: "none", contracted: false, sites: 410 },
  { id: "c11", name: "Surabaya East-Java Fryers", region: "ID", state: "Jawa Timur", x: 0.64, y: 0.86, annualKt: 14, iscc: "none", contracted: false, sites: 175 },
];
