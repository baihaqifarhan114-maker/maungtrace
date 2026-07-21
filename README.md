# MaungTrace — MRV Terminal (prototype)

Prototipe fully-functional untuk pitch Maung Asia × SAF (strategi PIJAK).
Tiga modul saling terhubung lewat state bersama:

1. **Peta Kolektor** — jaringan UCO (three.js), kontrak & audit ISCC interaktif; coverage vs kebutuhan pilot & pool MY dihitung live.
2. **Rantai Kustodi** — mass-balance: input UCO → sistem hitung SAF/nafta/RD + validasi neraca massa; batch mengalir 5 tahap custody.
3. **Dashboard Gerbang** — 3 pengungkit (Pasokan/Izin/Jaminan) disuapi state modul lain → keputusan GO/HOLD/NO-GO FID + estimasi IRR vs pita WACC.

Angka model dari basis P50 Maung SAF (yield 0,58; kebutuhan pilot 62 kt; CAPEX pilot $34,3jt; premi butuh $305/t utk WACC 9%).

## Menjalankan
```
cd maungtrace
npm install
npm run dev      # buka http://localhost:5173
```
Build statis untuk demo offline: `npm run build` → folder `dist/` (serve via `npm run preview`).

Stack: Vite + React + three.js + GSAP. Font: Chakra Petch / Chivo / IBM Plex Mono.
