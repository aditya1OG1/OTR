export default function SortHeader({ label, field, sort, onSort, className = "" }) {
  const active = sort.field === field;
  const next = active && sort.order === "desc" ? "asc" : "desc";
  return (
    <th className={className} aria-sort={active ? (sort.order === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className={`sort-button ${active ? "active" : ""}`} onClick={() => onSort({ field, order: next })}>
        {label}
        <span className="sort-indicator">{active ? (sort.order === "asc" ? "▲" : "▼") : "↕"}</span>
      </button>
    </th>
  );
}
