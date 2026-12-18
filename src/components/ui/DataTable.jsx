import { useNavigate } from 'react-router-dom';
import { Inbox } from 'lucide-react';

/**
 * Responsive table: collapses to labelled cards under 760px.
 * columns: [{ key, label, render?(row), className?, hideLabel? }]
 * rowLink?(row) => path — makes rows keyboard/click navigable.
 */
export function DataTable({ columns, rows, rowKey = 'id', rowLink, onRowClick, empty, caption }) {
  const navigate = useNavigate();
  if (!rows.length)
    return empty || (
      <div className="empty">
        <Inbox aria-hidden="true" />
        <h3>No matching records</h3>
        <p className="small">Try adjusting the filters.</p>
      </div>
    );
  const go = (r) => (rowLink ? navigate(rowLink(r)) : onRowClick?.(r));
  const clickable = !!(rowLink || onRowClick);
  return (
    <div className="table-wrap">
      <table className="table responsive">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={c.className}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r[rowKey]}
              className={clickable ? 'clickable' : undefined}
              tabIndex={clickable ? 0 : undefined}
              onClick={clickable ? (e) => { if (!e.target.closest('button, a, input, select, label')) go(r); } : undefined}
              onKeyDown={clickable ? (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) go(r); } : undefined}
            >
              {columns.map((c) => (
                <td key={c.key} data-label={c.hideLabel ? '' : c.label} className={c.className}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
