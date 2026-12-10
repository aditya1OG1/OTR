import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import PageHeader from "../components/layout/PageHeader";
import NotificationsPanel from "../components/system/NotificationsPanel";
import SettingsPanel from "../components/system/SettingsPanel";
import SystemStats from "../components/system/SystemStats";
import { useApiData } from "../hooks/useApiData";

export default function SystemPage() {
  const { data, error, refresh, lastLoadedAt } = useApiData(() => api.systemStatus(), { interval: 15000 });
  const [message, setMessage] = useState({ tone: "info", text: "" });
  const [busy, setBusy] = useState("");

  const run = async (key, action, success) => {
    setBusy(key);
    try {
      const result = await action();
      setMessage({ tone: "info", text: success(result) });
      refresh();
    } catch (err) {
      setMessage({ tone: "critical", text: err.message });
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <PageHeader title="System" lastLoadedAt={lastLoadedAt} onRefresh={refresh}>
        <Button variant="outline" disabled={busy === "poll" || !data?.worker?.running}
          onClick={() => run("poll", api.pollNow, () => "Check requested. The worker starts it within a few seconds.")}>
          <RefreshCw />Check MCX now
        </Button>
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      <Notice tone={message.tone} onClose={() => setMessage({ tone: "info", text: "" })}>{message.text}</Notice>
      {data?.warnings?.length > 0 && (
        <Notice tone="warning"><ul className="m-0 list-disc pl-4">{data.warnings.map((w) => <li key={w}>{w}</li>)}</ul></Notice>
      )}
      {data && (
        <>
          <SystemStats worker={data.worker} server={data.sftp} />
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            <SettingsPanel data={data} />
            <NotificationsPanel channels={data.channels} deliveries={data.deliveries} busy={busy}
              onTest={(channel) => run(channel, () => api.testNotification(channel), (r) => r.message)} />
          </div>
        </>
      )}
    </>
  );
}
