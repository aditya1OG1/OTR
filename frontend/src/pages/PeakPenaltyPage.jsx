import { useState } from "react";
import { Calculator, FileCheck2 } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import SimpleSelect from "../components/common/SimpleSelect";
import Stat, { StatStrip } from "../components/common/Stat";
import PageHeader from "../components/layout/PageHeader";
import ClientDetailModal from "../components/peak/ClientDetailModal";
import EstimateTable from "../components/peak/EstimateTable";
import McxPenaltyTable from "../components/peak/McxPenaltyTable";
import PeakRules from "../components/peak/PeakRules";
import { useApiData } from "../hooks/useApiData";
import { formatRupees } from "../utils/format";
import { formatDay } from "../utils/peakFormat";

function EstimateView() {
  const [day, setDay] = useState("");
  const [client, setClient] = useState(null);
  const { data, error } = useApiData(() => api.peak(day || undefined), { interval: 60000, deps: [day] });
  const totals = data?.totals;
  return (
    <>
      <Notice tone="critical">{error}</Notice>
      {data && !data.day && <Notice tone="info">No peak margin files processed yet.</Notice>}
      {data?.day && totals && (
        <>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Trading day</span>
            <SimpleSelect value={day || data.day} onChange={setDay} aria-label="Trading day" className="w-36"
              options={data.days.map((d) => [d, formatDay(d)])} />
          </div>
          <Notice tone="warning">
            <strong>Estimate only — not an MCX bill.</strong> Worked out from the peak margin snapshots this utility received;
            MCX charges from its own records and its penalty file is final (see the MCX penalty files tab).
          </Notice>
          <StatStrip>
            <Stat label="Clients charged (est.)" value={`${data.clients.filter((c) => c.estimate?.penalty > 0).length}`}
              sub={`of ${totals.clients} clients on ${formatDay(data.day)}`} tone={totals.penalty ? "warning" : "normal"} />
            <Stat label="Peak shortfall (sum)" value={formatRupees(totals.peak_shortfall)} sub="Each client's highest snapshot shortfall" />
            <Stat label="Penalty" value={totals.penalty ? `≈ ${formatRupees(totals.penalty)}` : "Nil"} tone={totals.penalty ? "warning" : "normal"} />
            <Stat label="With GST" value={totals.penalty ? `≈ ${formatRupees(totals.penalty + totals.gst)}` : "Nil"}
              sub={`GST ${formatRupees(totals.gst)}`} />
          </StatStrip>
          <PeakRules rules={data.rules} />
          <EstimateTable clients={data.clients} onOpen={setClient} />
        </>
      )}
      {client && <ClientDetailModal row={client} day={data.day} onClose={() => setClient(null)} />}
    </>
  );
}

function ActualsView() {
  const { data, error } = useApiData(() => api.peakPenalties(), { interval: 60000 });
  const totals = data?.totals;
  const lastFile = data?.files?.[0];
  return (
    <>
      <Notice tone="critical">{error}</Notice>
      {totals && (
        <StatStrip>
          <Stat label="Rows received" value={totals.rows} sub={`${data.files.length} penalty file${data.files.length === 1 ? "" : "s"}`} />
          <Stat label="Rows charged" value={totals.charged} tone={totals.charged ? "critical" : "normal"} />
          <Stat label="Penalty charged" value={formatRupees(totals.penalty)} tone={totals.penalty ? "critical" : "normal"} sub={`GST ${formatRupees(totals.gst)}`} />
          <Stat label="Latest file" value={lastFile ? formatDay(lastFile.penalty_date || lastFile.trade_date) : "—"}
            sub={lastFile?.file_name} />
        </StatStrip>
      )}
      {data && <McxPenaltyTable rows={data.rows} />}
    </>
  );
}

export default function PeakPenaltyPage() {
  const [tab, setTab] = useState("estimate");
  return (
    <>
      <PageHeader title="Peak margin penalty">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="estimate"><Calculator className="size-3.5" />Estimate</TabsTrigger>
            <TabsTrigger value="mcx"><FileCheck2 className="size-3.5" />MCX penalty files</TabsTrigger>
          </TabsList>
        </Tabs>
      </PageHeader>
      {tab === "estimate" ? <EstimateView /> : <ActualsView />}
    </>
  );
}
