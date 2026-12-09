import Panel from "../common/Panel";

/** Shown on every page while an exchange is not set up yet (no report format to read). */
export default function OnHoldPage({ exchange }) {
  return (
    <>
      <header className="page-header"><h1>{exchange}</h1></header>
      <Panel title={`${exchange} monitoring is on hold`}>
        <p>
          {exchange} OTR monitoring will be set up once a sample {exchange} OTR report is available. Until then no
          {` ${exchange}`} data, alerts or reports are shown here.
        </p>
        <p className="muted small">Use the MCX or NSE tab, or All exchanges, in the meantime.</p>
      </Panel>
    </>
  );
}
