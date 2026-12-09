import { EXCHANGE_TABS } from "../../constants/exchanges";
import { useExchange } from "../../context/ExchangeContext";

export default function ExchangeTabs() {
  const { exchange, setExchange } = useExchange();
  return (
    <nav className="exchange-tabs" role="tablist" aria-label="Exchange">
      {EXCHANGE_TABS.map((tab) => (
        <button
          key={tab.code}
          type="button"
          role="tab"
          aria-selected={exchange === tab.code}
          className={exchange === tab.code ? "active" : ""}
          onClick={() => setExchange(tab.code)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
