import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "../../utils/format";
import { freeRange, paise, slabRange } from "../../utils/penaltyFormat";
import { SectionTitle } from "../common/Details";
import Notice from "../common/Notice";

function consequence(slab, rules) {
  if (slab.from_otr < rules.cooling_off_otr) return "—";
  return `${rules.cooling_off_minutes}-minute cooling-off (no new orders) at next trading day open`;
}

/** MCX conditions and slab table. */
export default function RulesSection({ rules }) {
  const list = "m-0 mb-2 ml-4 grid gap-1.5 p-0 text-sm leading-relaxed";
  return (
    <section>
      <Notice tone="warning"><strong>Estimate only.</strong> {rules.disclaimer}</Notice>
      <SectionTitle>Conditions</SectionTitle>
      <ol className={list}>
        {rules.conditions.map((c) => <li key={c}>{c}</li>)}
        <li><strong>Orders counted (Final):</strong> {rules.orders_definition}</li>
        <li><strong>OTR:</strong> Final ÷ Total trades.</li>
      </ol>
      <div className="my-3 overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Daily OTR</TableHead><TableHead>Charge per order</TableHead><TableHead>Other consequence</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            <TableRow><TableCell>{freeRange(rules)}</TableCell><TableCell>Nil</TableCell><TableCell>—</TableCell></TableRow>
            {rules.slabs.map((s) => (
              <TableRow key={s.from_otr}>
                <TableCell>{slabRange(s)}</TableCell>
                <TableCell>{paise(s.rate)}</TableCell>
                <TableCell className="whitespace-normal">{consequence(s, rules)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ol className={list} start={rules.conditions.length + 3}>
        <li><strong>Estimate:</strong> {rules.methods.low.replace("50×", `${rules.free_otr}×`)}</li>
        <li><strong>Maximum (shown in the calculation only):</strong> {rules.methods.high}</li>
        <li><strong>User share:</strong> each user's share = user's Final ÷ member's Final, applied to the member's estimate.</li>
        {rules.min_daily_orders > 0 && <li><strong>Minimum activity:</strong> at least {formatNumber(rules.min_daily_orders)} orders that day.</li>}
      </ol>
      <p className="text-xs text-muted-foreground">Source: {rules.source}</p>
    </section>
  );
}
