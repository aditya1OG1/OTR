export default function Step({ n, label, children }) {
  return (
    <li className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-2.5">
      <span className="grid size-[22px] place-items-center rounded-full bg-info/15 text-[11.5px] font-bold text-info">{n}</span>
      <div className="min-w-0">
        <div className="mb-0.5 text-[11px] font-bold tracking-wide text-muted-foreground uppercase">{label}</div>
        <div className="min-w-0 leading-relaxed">{children}</div>
      </div>
    </li>
  );
}

export function Steps({ steps }) {
  return (
    <ol className="my-2.5 grid list-none gap-2.5 p-0 text-sm">
      {steps.map((s, i) => <Step key={s.label} n={String(i + 1)} label={s.label}>{s.body}</Step>)}
    </ol>
  );
}
