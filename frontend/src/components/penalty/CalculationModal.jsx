import { SectionTitle } from "../common/Details";
import Modal from "../common/Modal";
import MemberSteps from "./MemberSteps";
import RulesSection from "./RulesSection";

export default function CalculationModal({ data, rules, onClose }) {
  return (
    <Modal title="How the MCX OTR charge is calculated" wide onClose={onClose}>
      <RulesSection rules={rules} />
      {data.members.map((m) => (
        <section key={`${m.tm_id}-${m.trading_day}`} className="mt-4 border-t pt-1">
          <SectionTitle>Worked calculation · TM {m.tm_id}{m.tm_name ? ` · ${m.tm_name}` : ""} · {m.trading_day}</SectionTitle>
          <MemberSteps member={m} rules={rules} />
        </section>
      ))}
    </Modal>
  );
}
