
export default function Step({ n, label, children }) {
  return (
    <li className="calc-step">
      <span className="calc-n">{n}</span>
      <div>
        <div className="calc-label">{label}</div>
        <div className="calc-body">{children}</div>
      </div>
    </li>
  );
}
