import { createContext, useContext, useMemo, useState, useCallback } from "react";
import { SEED_COLLECTORS } from "../data/seed.js";
import { gateStatus, feedstockStats, estimatedIrr } from "../lib/calc.js";

const Ctx = createContext(null);

let batchSeq = 1;
function makeBatchId() {
  const n = String(batchSeq++).padStart(4, "0");
  return `MT-${n}`;
}

export function StoreProvider({ children }) {
  const [collectors, setCollectors] = useState(SEED_COLLECTORS);
  const [selectedId, setSelectedId] = useState(SEED_COLLECTORS[0].id);
  const [batches, setBatches] = useState([]);
  const [premiumUsd, setPremiumUsd] = useState(220); // premi kontrak realisasi (USD/t), sliderable

  const toggleContract = useCallback((id) => {
    setCollectors((cs) =>
      cs.map((c) => (c.id === id ? { ...c, contracted: !c.contracted } : c))
    );
  }, []);

  const certify = useCallback((id) => {
    setCollectors((cs) =>
      cs.map((c) => (c.id === id ? { ...c, iscc: "certified" } : c))
    );
  }, []);

  const addBatch = useCallback((batch) => {
    setBatches((b) => [{ id: makeBatchId(), ts: Date.now(), stepIdx: 0, ...batch }, ...b]);
  }, []);

  const advanceBatch = useCallback((id) => {
    setBatches((b) =>
      b.map((x) => (x.id === id ? { ...x, stepIdx: Math.min(4, x.stepIdx + 1) } : x))
    );
  }, []);

  const gate = useMemo(() => gateStatus(collectors, premiumUsd), [collectors, premiumUsd]);
  const stats = useMemo(() => feedstockStats(collectors), [collectors]);
  const irr = useMemo(() => estimatedIrr(gate), [gate]);

  const value = {
    collectors, selectedId, setSelectedId, toggleContract, certify,
    batches, addBatch, advanceBatch,
    premiumUsd, setPremiumUsd,
    gate, stats, irr,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore harus di dalam StoreProvider");
  return v;
}
