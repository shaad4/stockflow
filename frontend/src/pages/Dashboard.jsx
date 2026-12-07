import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Boxes, ChartColumn, CheckCircle2,
  ChevronLeft, ChevronRight, ClipboardList, Package, PackageSearch, Plus,
} from 'lucide-react'
import { ProductImage } from '@/features/products/ProductImage'
import { formatQuantity } from '@/features/inventory/quantity'
import '@/features/inventory/transactions.css'
import { getErrorMessage } from '@/lib/errors'
import { MovementChart } from './MovementChart'
import { activityOptions, catalogSummaryOptions } from './overviewQueries'
import './dashboard.css'

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const amountFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 8 })

function QueryNotice({ query }) {
  if (query.isError) return (
    <div role="alert" className="ledger-notice">
      {getErrorMessage(query.error)} <button className="ledger-link" onClick={() => query.refetch()}>Try again</button>
    </div>
  )
  return <p className="ledger-notice" role="status">Loading…</p>
}

function LedgerStat({ label, value, icon: Icon, detail, to }) {
  const formatted = value != null && value !== '—' ? amountFormat.format(value) : '—'
  return (
    <div className="overview-stat">
      <dt><Icon size={16} aria-hidden="true" />{label}</dt>
      <dd>{to.startsWith('#') ? <a href={to} aria-label={`${label}: ${formatted}. ${detail}`}>{formatted}</a> :
        <Link to={to} aria-label={`${label}: ${formatted}. ${detail}`}>{formatted}</Link>}</dd>
      <dd className="stat-detail">{detail}</dd>
    </div>
  )
}

function StockReview({ catalog }) {
  const [page, setPage] = useState(0)
  const products = catalog.data?.outOfStock ?? []
  const pageSize = 4
  const pages = Math.ceil(products.length / pageSize)
  const current = Math.min(page, Math.max(0, pages - 1))
  const start = current * pageSize
  return (
    <section className="ledger-section stock-review" id="stock-review" aria-labelledby="review-title">
      <div className="ledger-heading"><h2 id="review-title"><PackageSearch size={17} />Stock review</h2></div>
      {catalog.data ? products.length ? <>
        <p className="review-context">Active products with zero stock</p>
        <ul>{products.slice(start, start + pageSize).map(product => <li key={product.id}>
          <Link to={`/stock?product=${product.id}`} aria-label={`Manage stock for ${product.ProductName}`}>
            <span><strong>{product.ProductName}</strong><small>{product.ProductCode}</small></span>
            <ArrowRight size={15} />
          </Link>
        </li>)}</ul>
        {pages > 1 && <div className="review-pager"><span>{start + 1}–{Math.min(start + pageSize, products.length)} of {products.length}</span>
          <div><button type="button" className="icon-button" aria-label="Previous out-of-stock products" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={14} /></button>
          <button type="button" className="icon-button" aria-label="Next out-of-stock products" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}><ChevronRight size={14} /></button></div>
        </div>}
      </> : <div className="ledger-empty review-empty"><CheckCircle2 size={20} /><p>No active products with zero stock.</p></div> : <QueryNotice query={catalog} />}
    </section>
  )
}

function ActivitySection({ query, days, setDays }) {
  return (
    <section className="ledger-section activity-section" aria-labelledby="movements-title">
      <div className="ledger-heading">
        <h2 id="movements-title"><ChartColumn size={17} />Stock movements</h2>
        <div className="period-switch" role="group" aria-label="Stock movement period">
          {[7, 14].map(period => (
            <button key={period} type="button" aria-pressed={days === period} onClick={() => setDays(period)}>
              {period} days
            </button>
          ))}
        </div>
      </div>
      {query.data ? <MovementChart dates={query.data.dates} /> : <QueryNotice query={query} />}
    </section>
  )
}

function RecentProducts({ catalog }) {
  return (
    <section className="ledger-section latest-products" aria-labelledby="recent-products-title">
      <div className="ledger-heading">
        <h2 id="recent-products-title"><Package size={17} />Recent products</h2>
        <Link className="ledger-link" to="/products" aria-label="View product catalog">Catalog <ArrowUpRight size={14} /></Link>
      </div>
      {catalog.data ? catalog.data.recent.length ? <ul>
        {catalog.data.recent.map(product => (
          <li key={product.id}><Link to={`/products/${product.id}`}>
            <ProductImage src={product.ProductImage} />
            <span className="recent-product-info"><strong>{product.ProductName}</strong><small>{product.ProductCode}</small></span>
            <span className="recent-product-stock" title="Available stock">{formatQuantity(product.TotalStock ?? '0')}<span className="sr-only"> in stock</span></span>
          </Link></li>
        ))}
      </ul> : <div className="ledger-empty"><p>Your catalog is empty.</p><Link className="ledger-link" to="/products/new">Add the first product <ArrowRight size={14} /></Link></div> : <QueryNotice query={catalog} />}
    </section>
  )
}

function RecentTransactions({ activity }) {
  return (
    <section className="ledger-section ledger-transactions" aria-labelledby="recent-transactions-title">
      <div className="ledger-heading">
        <h2 id="recent-transactions-title"><ClipboardList size={17} />Recent transactions</h2>
        <Link className="ledger-link" to="/transactions">View history <ArrowUpRight size={14} /></Link>
      </div>
      {activity.data ? activity.data.recent.length ? (
        <div className="table-scroll"><table>
          <thead><tr>{['Date', 'Product', 'SKU', 'Movement', 'Quantity'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{activity.data.recent.map(item => {
            const purchase = item.transaction_type === 'PURCHASE'
            const Icon = purchase ? ArrowDownLeft : ArrowUpRight
            return <tr key={item.id}>
              <td><time dateTime={item.created_at}>{shortDate.format(new Date(item.created_at))}</time></td>
              <td><strong>{item.product_name}</strong></td><td className="ledger-sku">{item.sku}</td>
              <td><span className={`transaction-type ${purchase ? 'purchase' : 'sale'}`}><Icon size={14} aria-hidden="true" />{purchase ? 'Purchase' : 'Sale'}</span></td>
              <td>{purchase ? '+' : '−'}{formatQuantity(item.quantity)}</td>
            </tr>
          })}</tbody>
        </table></div>
      ) : <div className="ledger-empty"><p>No transactions recorded yet.</p><Link className="ledger-link" to="/stock">Manage stock <ArrowRight size={14} /></Link></div> : <QueryNotice query={activity} />}
    </section>
  )
}

export function Dashboard() {
  const [days, setDays] = useState(7)
  const catalog = useQuery(catalogSummaryOptions)
  const activity = useQuery(activityOptions(days, new Date()))
  return (
    <div className="overview-ledger">
      <header className="page-heading overview-heading">
        <h1>Inventory overview</h1>
        <div className="overview-actions">
          <Link to="/stock" className="btn btn-secondary"><Boxes size={16} />Manage stock</Link>
          <Link to="/products/new" className="btn btn-primary"><Plus size={16} />Add product</Link>
        </div>
      </header>
      <dl className="stock-totals" aria-label="Inventory totals" aria-busy={catalog.isPending || activity.isPending}>
        <LedgerStat label="Products" icon={Package} value={catalog.data?.total} detail={catalog.data ? `${catalog.data.active.toLocaleString()} active` : 'Catalog'} to="/products" />
        <LedgerStat label="Stock on hand" icon={Boxes} value={catalog.data?.available} detail="Across all products" to="/stock" />
        <LedgerStat label="Out of stock" icon={PackageSearch} value={catalog.data?.outOfStock.length} detail="Active products" to="#stock-review" />
        <LedgerStat label="Transactions" icon={ArrowLeftRight} value={activity.data?.total} detail="All movements" to="/transactions" />
      </dl>
      <div className="ledger-middle">
        <ActivitySection query={activity} days={days} setDays={setDays} />
        <StockReview catalog={catalog} />
      </div>
      <div className="ledger-middle ledger-bottom">
        <RecentTransactions activity={activity} />
        <RecentProducts catalog={catalog} />
      </div>
    </div>
  )
}
