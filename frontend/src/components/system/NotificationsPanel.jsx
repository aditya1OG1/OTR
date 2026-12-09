import Panel from "../common/Panel";

const CHANNEL_LABEL = { email: "Email", telegram: "Telegram" };
const AUDIENCE_LABEL = { trader: "Traders", rms: "RMS" };

export default function NotificationsPanel({ channels, deliveries, busy, onTest }) {
  return (
    <Panel title="Notifications"
      actions={<span className="chips">{Object.entries(deliveries ?? {}).map(([status, count]) => <span key={status} className="chip">{status} {count}</span>)}</span>}>
      <div className="table-scroll">
        <table className="data-table compact">
          <thead><tr><th>Channel</th><th>Audience</th><th>State</th><th className="actions" aria-label="Test" /></tr></thead>
          <tbody>
            {Object.entries(channels).flatMap(([channel, audiences]) =>
              Object.entries(audiences).map(([audience, info]) => (
                <tr key={`${channel}-${audience}`}>
                  <td>{CHANNEL_LABEL[channel]}</td>
                  <td>{AUDIENCE_LABEL[audience]}</td>
                  <td>{info.enabled ? <span className="badge normal">On</span> : <span className="badge neutral" title={info.reason}>Off</span>}</td>
                  <td className="actions">
                    {audience === "rms" && (
                      <button type="button" className="button small" disabled={busy === channel || !info.enabled} onClick={() => onTest(channel)}>
                        Send test
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
