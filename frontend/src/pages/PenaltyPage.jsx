import { useState } from "react";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import PageHeader from "../components/layout/PageHeader";
import CalculationModal from "../components/penalty/CalculationModal";
import MemberSummary from "../components/penalty/MemberSummary";
import PenaltyStats from "../components/penalty/PenaltyStats";
import PenaltyUnavailable from "../components/penalty/PenaltyUnavailable";
import TraderChargeModal from "../components/penalty/TraderChargeModal";
import TraderCharges from "../components/penalty/TraderCharges";
import { exchangeParam } from "../constants/exchanges";
import { rulesOf } from "../utils/penaltyFormat";
import { useExchange } from "../context/ExchangeContext";
import { useApiData } from "../hooks/useApiData";

export default function PenaltyPage() {
  const { exchange, param, isAll } = useExchange();
  const { data, error, loading, refresh, lastLoadedAt } = useApiData(() => api.penalty(param), { interval: 30000 });
  const [showCalc, setShowCalc] = useState(false);
  const [trader, setTrader] = useState(null);
  const supported = data?.supported !== false;

  return (
    <>
      <PageHeader title={isAll ? "Penalty estimate" : `${exchange} penalty estimate`} lastLoadedAt={lastLoadedAt} onRefresh={refresh}>
        {supported && <button type="button" className="button primary" disabled={!data} onClick={() => setShowCalc(true)}>Show calculation</button>}
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      {loading && !data && <p className="muted">Loading…</p>}
      {data && !supported && <PenaltyUnavailable exchange={exchange} />}
      {data && supported && (
        <>
          <div className="disclaimer-bar" role="note">
            <strong>Estimate only — not an exchange bill.</strong>{" "}
            {isAll ? "Charge rules are set up for MCX and NSE; BSE traders are not included until its file and rules are known. " : ""}
            Calculated from the indicative report and published rules; the actual charge can differ.{" "}
            <button type="button" className="link-button" onClick={() => setShowCalc(true)}>Details</button>
          </div>
          <PenaltyStats data={data} />
          <MemberSummary members={data.members} rulesByExchange={data.rules_by_exchange} showExchange={isAll} />
          <TraderCharges members={data.members} onInfo={setTrader} exchange={exchangeParam(exchange)} />
        </>
      )}
      {showCalc && data && <CalculationModal data={data} onClose={() => setShowCalc(false)} />}
      {trader && data && <TraderChargeModal row={trader} rules={rulesOf(data.rules_by_exchange, trader.member)} onClose={() => setTrader(null)} />}
    </>
  );
}
