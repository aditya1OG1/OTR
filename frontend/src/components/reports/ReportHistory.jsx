import { useMemo, useState } from "react";
import { Table, TableBody, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Panel, { PanelScroll } from "../common/Panel";
import SearchInput from "../common/SearchInput";
import ReportInfoModal from "./ReportInfoModal";
import ReportRow from "./ReportRow";

const TABS = [["all", "All"], ["processed", "Processed"], ["rejected", "Rejected"]];
const HEADINGS = [["File"], ["OTR as of"], ["Traders", true], ["Highest OTR", true], ["Alerts", true], ["Status"], ["Received"]];

export default function ReportHistory({ reports }) {
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [info, setInfo] = useState(null);

  const counts = useMemo(() => ({
    all: reports.length,
    processed: reports.filter((r) => r.status === "processed").length,
    rejected: reports.filter((r) => r.status === "rejected").length,
  }), [reports]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) =>
      (tab === "all" || r.status === tab) &&
      (!q || [r.file_name, r.remote_path, ...(r.trade_dates || [])].some((v) => (v || "").toLowerCase().includes(q)))
    );
  }, [reports, tab, query]);

  return (
    <Panel fill title="Report history"
      actions={
        <>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList aria-label="Report status">
              {TABS.map(([key, label]) => (
                <TabsTrigger key={key} value={key}>{label}<span className="font-normal text-muted-foreground">{counts[key]}</span></TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <SearchInput placeholder="Search file name or date" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search reports" />
        </>
      }>
      <PanelScroll>
        <Table>
          <TableHeader>
            <TableRow>
              {HEADINGS.map(([h, right]) => <TableHead key={h} className={right ? "text-right" : undefined}>{h}</TableHead>)}
              <TableHead aria-label="Download" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <ReportRow key={r.sha256} report={r} expanded={expanded === r.sha256}
                onToggle={() => setExpanded(expanded === r.sha256 ? null : r.sha256)} onInfo={() => setInfo(r)} />
            ))}
            {!rows.length && <TableEmpty colSpan={8}>{reports.length ? "No reports match the filter." : "No reports received yet."}</TableEmpty>}
          </TableBody>
        </Table>
      </PanelScroll>
      {info && <ReportInfoModal report={info} onClose={() => setInfo(null)} />}
    </Panel>
  );
}
