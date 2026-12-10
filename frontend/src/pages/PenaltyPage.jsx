import { useState } from "react";
import { Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import PageHeader from "../components/layout/PageHeader";
import CalculationModal from "../components/penalty/CalculationModal";
import MemberSummary from "../components/penalty/MemberSummary";
import PenaltyStats from "../components/penalty/PenaltyStats";
import TraderChargeModal from "../components/penalty/TraderChargeModal";
import TraderCharges from "../components/penalty/TraderCharges";
import { useApiData } from "../hooks/useApiData";
import { mcxRules } from "../utils/penaltyFormat";
import { reportTimeText } from "../utils/reportTime";

export default function PenaltyPage() {
  const { data, error, loading, refresh, lastLoadedAt } = useApiData(() => api.penalty(), { interval: 30000 });
  const [showCalc, setShowCalc] = useState(false);
  const [trader, setTrader] = useState(null);
  const rules = mcxRules(data);
  const asOf = reportTimeText(data?.report);

  return (
    <>
      <PageHeader title="Penalty estimate" lastLoadedAt={lastLoadedAt} onRefresh={refresh}
        subtitle={asOf ? <>Based on OTR as of <strong className="text-foreground">{asOf}</strong></> : undefined}>
        <Button disabled={!rules} onClick={() => setShowCalc(true)}><Calculator />Show calculation</Button>
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      {loading && !data && <p className="text-muted-foreground">Loading…</p>}
      {data && rules && (
        <>
          <Notice tone="warning">
            <strong>Estimate only — not an MCX bill.</strong> Calculated from the indicative report and the published MCX
            rules; the actual charge can differ.{" "}
            <button type="button" className="cursor-pointer font-semibold text-primary hover:underline" onClick={() => setShowCalc(true)}>Details</button>
          </Notice>
          <PenaltyStats data={data} rules={rules} />
          <MemberSummary members={data.members} />
          <TraderCharges members={data.members} onInfo={setTrader} />
        </>
      )}
      {showCalc && rules && <CalculationModal data={data} rules={rules} onClose={() => setShowCalc(false)} />}
      {trader && rules && <TraderChargeModal row={trader} rules={rules} onClose={() => setTrader(null)} />}
    </>
  );
}
