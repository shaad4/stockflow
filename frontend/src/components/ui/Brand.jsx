export function Brand({ className = '' }) {
  return (
    <span className={`brand ${className}`.trim()}>
      <img src="/stockflow.svg" alt="" width="34" height="34" />
      StockFlow
    </span>
  )
}
