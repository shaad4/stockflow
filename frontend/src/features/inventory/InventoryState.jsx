import { getErrorMessage } from '@/lib/errors'

export function InventoryError({ query }) {
  return (
    <div role="alert" className="inventory-state">
      <p>{getErrorMessage(query.error)}</p>
      <button type="button" className="btn btn-secondary" onClick={() => query.refetch()}>Try again</button>
    </div>
  )
}

export function InventoryLoading({ label }) {
  return (
    <div className="inventory-loading" role="status" aria-label={label}>
      {[0, 1, 2].map(row => <div key={row} />)}
    </div>
  )
}

export function InventoryEmpty({ icon, title, children }) {
  const Icon = icon
  return (
    <div className="inventory-state">
      <span className="inventory-empty-icon"><Icon size={24} strokeWidth={1.6} /></span>
      <h3>{title}</h3>
      {children}
    </div>
  )
}
