import { exchangeInfo } from "../../constants/exchanges";
import ExchangeBadge from "../common/ExchangeBadge";
import Modal from "../common/Modal";
import MemberSteps from "./MemberSteps";
import RulesSection from "./RulesSection";

export default function CalculationModal({ data, onClose }) {
  const rulesByExchange = data.rules_by_exchange || {};
  const present = new Set(data.members.map((m) => m.exchange));
  const codes = Object.keys(rulesByExchange).filter((c) => present.has(c) || data.exchange);
  const shown = codes.length ? codes : Object.keys(rulesByExchange);
  return (
    <Modal title="How the OTR charge is calculated" className="wide" onClose={onClose}>
      {shown.map((code) => <RulesSection key={code} rules={rulesByExchange[code]} showTitle={shown.length > 1} />)}
      {data.members.map((m) => (
        <section key={`${m.exchange}-${m.tm_id}-${m.trading_day}`} className="calc-member">
          <h4 className="section-title">
            {!data.exchange && <ExchangeBadge code={m.exchange} />} Worked calculation · {exchangeInfo(m.exchange).memberShort} {m.tm_id}
            {m.tm_name ? ` · ${m.tm_name}` : ""} · {m.trading_day}
          </h4>
          <MemberSteps member={m} rules={rulesByExchange[m.exchange]} />
        </section>
      ))}
    </Modal>
  );
}
