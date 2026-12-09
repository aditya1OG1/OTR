import Panel from "../common/Panel";

export default function PenaltyUnavailable({ exchange }) {
  return (
    <Panel title={`${exchange} penalty estimate`}>
      <p>
        {exchange} OTR charge rules are not set up in this utility yet, so no rupee estimate is shown. Alerts and the
        dashboard still work from the OTR in the {exchange} report.
      </p>
      <p className="muted small">
        To add estimates, share the current {exchange} circular on OTR charges (slabs, rates, minimum orders and
        cooling-off rules).
      </p>
    </Panel>
  );
}
