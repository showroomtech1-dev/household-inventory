/** The same numbers as plain rows, for anyone who would rather read than hover. */
export function ChartTable({ caption, headings, rows }: { caption: string; headings: string[]; rows: { key: string; cells: string[] }[] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="inline-flex h-8 items-center rounded-lg text-xs font-medium text-fg-muted hover:text-fg">Show as a table</summary>
      <div className="mt-1 max-h-72 overflow-auto rounded-xl border border-line">
        <table className="w-full text-left">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-subtle text-xs text-fg-muted">
            <tr>
              {headings.map((h, i) => (
                <th key={h} scope="col" className={i === 0 ? "px-3 py-2 font-medium" : "px-3 py-2 text-right font-medium"}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.key}>
                {r.cells.map((c, i) => (
                  <td key={headings[i]} className={i === 0 ? "px-3 py-2" : "px-3 py-2 text-right tabular-nums"}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
