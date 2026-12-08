import { ChevronLeft, ChevronRight } from 'lucide-react'

export function Pagination({ page, pageSize = 20, count, onPageChange }) {
  if (!count) return null
  const pages = Math.ceil(count / pageSize)
  const first = (page - 1) * pageSize + 1
  const last = Math.min(count, page * pageSize)
  return (
    <nav className="pagination" aria-label="Pagination">
      <span>{first.toLocaleString()}–{last.toLocaleString()} of {count.toLocaleString()}</span>
      <div>
        <button type="button" className="icon-button" disabled={page <= 1} aria-label="Previous page" onClick={() => onPageChange(page - 1)}>
          <ChevronLeft size={16} />
        </button>
        <span aria-live="polite">Page {page} of {pages}</span>
        <button type="button" className="icon-button" disabled={page >= pages} aria-label="Next page" onClick={() => onPageChange(page + 1)}>
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  )
}
