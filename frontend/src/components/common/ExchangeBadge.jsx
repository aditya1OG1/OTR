import { exchangeOf } from "../../constants/exchanges";

export default function ExchangeBadge({ item, code }) {
  const exchange = code || exchangeOf(item);
  return <span className={`exchange-badge ex-${exchange.toLowerCase()}`}>{exchange}</span>;
}
