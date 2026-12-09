import { formatNumber, formatRupees } from "../../utils/format";
import { slabRange } from "../../utils/penaltyFormat";

export default function SlabTable({ estimate }) {
  const e = estimate;
  return (
    <div className="table-scroll">
      <table className="data-table compact calc-table">
        <thead>
          <tr>
            <th>Slab</th>
            <th className="num">Order range</th>
            <th className="num">Orders in slab</th>
            <th className="num">Rate</th>
            <th className="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          {e.slabs.map((s) => (
            <tr key={s.from_otr} className={s.orders ? "" : "faint"}>
              <td>{slabRange(s)}</td>
              <td className="num mono">{formatNumber(s.orders_from)} – {s.orders_to == null ? "∞" : formatNumber(s.orders_to)}</td>
              <td className="num">{formatNumber(s.orders)}</td>
              <td className="num">₹{s.rate.toFixed(2)}</td>
              <td className="num">{formatRupees(s.amount)}</td>
            </tr>
          ))}
          <tr className="total-row">
            <td colSpan={4}>Estimated charge (incremental slabs)</td>
            <td className="num">{formatRupees(e.slab_total)}</td>
          </tr>
          <tr className="total-row">
            <td colSpan={4}>Maximum, if every order were charged at the band rate: <span className="mono">{formatNumber(e.orders_for_otr)} × ₹{e.rate.toFixed(2)}</span></td>
            <td className="num">{formatRupees(e.band_total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
