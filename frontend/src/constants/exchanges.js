export const ALL = "ALL";

export const EXCHANGE_TABS = [
  { code: ALL, label: "All exchanges" },
  { code: "MCX", label: "MCX" },
  { code: "NSE", label: "NSE" },
  { code: "BSE", label: "BSE" },
];

/** What each exchange's report contains, so screens show only the columns it has. */
export const EXCHANGE_INFO = {
  MCX: { memberShort: "TM", memberLabel: "TM ID", userLabel: "User ID", ordersLabel: "Final", detailed: true, penalty: true, source: "MCX FTPS" },
  NSE: { memberShort: "Broker", memberLabel: "Broker", userLabel: "Dealer ID", ordersLabel: "Orders", detailed: false, penalty: true, source: "Inbox / upload" },
  BSE: { memberShort: "Member", memberLabel: "Member ID", userLabel: "User ID", ordersLabel: "Orders", detailed: false, penalty: false, source: "Not set up yet" },
  [ALL]: { memberShort: "Member", memberLabel: "TM / Broker", userLabel: "User / Dealer", ordersLabel: "Orders for OTR", detailed: true, penalty: true, source: "" },
};

/** Exchanges whose tab exists but has nothing to show yet. */
export const ON_HOLD = new Set(["BSE"]);

export function exchangeInfo(code) {
  return EXCHANGE_INFO[code] || EXCHANGE_INFO[ALL];
}

export function exchangeOf(item) {
  return item?.exchange || "MCX";
}

/** API query value: undefined means every exchange. */
export function exchangeParam(code) {
  return code && code !== ALL ? code : undefined;
}

export function exchangeName(code) {
  return code === ALL ? "all exchanges" : code;
}
