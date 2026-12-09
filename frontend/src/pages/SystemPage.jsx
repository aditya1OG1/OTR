import { useState } from "react";
import { api } from "../api/endpoints";
import Notice from "../components/common/Notice";
import PageHeader from "../components/layout/PageHeader";
import NotificationsPanel from "../components/system/NotificationsPanel";
import InboxStats from "../components/system/InboxStats";
import SettingsPanel from "../components/system/SettingsPanel";
import SystemStats from "../components/system/SystemStats";
import { useExchange } from "../context/ExchangeContext";
import { useApiData } from "../hooks/useApiData";

export default function SystemPage() {
  const { exchange, param, isAll } = useExchange();
  const { data, error, refresh, lastLoadedAt } = useApiData(() => api.systemStatus(param), { interval: 15000 });
  const showMcx = isAll || exchange === "MCX";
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
      <PageHeader title={isAll ? "System" : `${exchange} system`} lastLoadedAt={lastLoadedAt} onRefresh={refresh}>
        {showMcx && <button type="button" className="button" disabled={busy === "poll" || !data?.worker?.running}
          onClick={() => run("poll", api.pollNow, () => "Check requested. The worker starts it within a few seconds.")}>
          Check MCX now
        </button>}
      </PageHeader>
      <Notice tone="critical">{error}</Notice>
      <Notice tone={message.tone} onClose={() => setMessage({ tone: "info", text: "" })}>{message.text}</Notice>
      {data?.warnings?.length > 0 && (
        <Notice tone="warning"><ul className="plain-list">{data.warnings.map((w) => <li key={w}>{w}</li>)}</ul></Notice>
      )}
      {data && (
        <>
          {showMcx
            ? <SystemStats worker={data.worker} server={data.sftp} />
            : <InboxStats worker={data.worker} inbox={data.inbox} exchange={exchange} />}
          <div className="two-column">
            <SettingsPanel data={data} exchange={exchange} />
            <NotificationsPanel channels={data.channels} deliveries={data.deliveries} busy={busy}
              onTest={(channel) => run(channel, () => api.testNotification(channel), (r) => r.message)} />
          </div>
        </>
      )}
    </>
  );
}
