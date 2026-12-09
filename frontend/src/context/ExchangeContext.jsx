import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ALL, EXCHANGE_TABS, exchangeParam } from "../constants/exchanges";

const STORAGE_KEY = "otr.exchange";
const ExchangeContext = createContext(null);

function initialExchange() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return EXCHANGE_TABS.some((tab) => tab.code === saved) ? saved : ALL;
  } catch {
    return ALL;
  }
}

export function ExchangeProvider({ children }) {
  const [exchange, setExchangeState] = useState(initialExchange);

  const setExchange = useCallback((code) => {
    setExchangeState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* storage unavailable: the choice lasts for this page only */
    }
  }, []);

  const value = useMemo(
    () => ({ exchange, setExchange, param: exchangeParam(exchange), isAll: exchange === ALL }),
    [exchange, setExchange]
  );
  return <ExchangeContext.Provider value={value}>{children}</ExchangeContext.Provider>;
}

export function useExchange() {
  return useContext(ExchangeContext);
}
