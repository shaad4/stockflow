import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, ArrowLeftRight, Boxes, Layers3, Package, PackageCheck, Plus } from 'lucide-react'
import { ProductImage } from '@/features/products/ProductImage'
import { formatQuantity } from '@/features/inventory/quantity'
import { getErrorMessage } from '@/lib/errors'
import { MovementChart } from './MovementChart'
import { activityOptions, catalogSummaryOptions } from './overviewQueries'
import './dashboard.css'

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const countFormat = new Intl.NumberFormat()

function Metric({ title, value, icon: Icon, tone, loading }) {
  return (
    <div className="panel metric">
      <div className="metric-label"><span>{title}</span><Icon size={17} strokeWidth={1.8} className={tone} /></div>
      {loading ? <span className="metric-skeleton" aria-label="Loading" /> : <strong>{value ?? '—'}</strong>}
    </div>
  )
}

function QueryNotice({ query }) {
  if (query.isError) return <div role="alert" className="overview-notice">{getErrorMessage(query.error)} <button className="text-action" onClick={() => query.refetch()}>Try again</button></div>
  return <p className="overview-notice" role="status">Loading…</p>
}

function RecentProducts({ catalog }) {
  return (
    <section className="panel summary-panel">
      <div className="panel-header"><h2>Recent products</h2><Link className="text-action" to="/products">View all <ArrowRight size={13} /></Link></div>
      {catalog.data ? catalog.data.recent.length ? <ul className="recent-products">
        {catalog.data.recent.map(product => (
          <li key={product.id}><Link to={`/products/${product.id}`}>
            <ProductImage src={product.ProductImage} />
            <span><strong>{product.ProductName}</strong><small>{product.ProductCode}</small></span>
            <ArrowUpRight size={15} />
          </Link></li>
        ))}
      </ul> : <div className="overview-empty"><Package size={23} /><h3>No products yet</h3><Link className="text-action" to="/products/new">Create your first product <ArrowRight size={14} /></Link></div> : <QueryNotice query={catalog} />}
    </section>
  )
}

function RecentTransactions({ activity }) {
  return (
    <section className="panel summary-panel">
      <div className="panel-header"><h2>Recent transactions</h2><Link className="text-action" to="/transactions">View all <ArrowRight size={13} /></Link></div>
      {activity.data ? activity.data.recent.length ? (
        <div className="table-scroll"><table>
          <thead><tr>{['Product', 'SKU', 'Type', 'Quantity', 'Date'].map(label => <th key={label}>{label}</th>)}</tr></thead>
          <tbody>{activity.data.recent.map(item => {
            const purchase = item.transaction_type === 'PURCHASE'
            return <tr key={item.id}>
              <td><strong>{item.product_name}</strong></td><td className="cell-code">{item.sku}</td>
              <td><span className={`movement-chip ${purchase ? 'incoming' : 'outgoing'}`}>{purchase ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}{purchase ? 'Purchase' : 'Sale'}</span></td>
              <td>{formatQuantity(item.quantity)}</td><td>{dateFormat.format(new Date(item.created_at))}</td>
            </tr>
          })}</tbody>
        </table></div>
      ) : <div className="overview-empty"><ArrowLeftRight size={23} /><h3>No transactions yet</h3><p>Your first purchase or sale will appear here.</p></div> : <QueryNotice query={activity} />}
    </section>
  )
}

export function Dashboard() {
  const [days, setDays] = useState(7)
  const catalog = useQuery(catalogSummaryOptions)
  const activity = useQuery(activityOptions(days, new Date()))
  return (
    <>
      <header className="page-heading">
        <div><h1>Inventory overview</h1><p>Stock levels, recent products, and inventory activity.</p></div>
        <div className="overview-actions">
          <Link to="/stock" className="btn btn-secondary"><Boxes size={16} /> Manage stock</Link>
          <Link to="/products/new" className="btn btn-primary"><Plus size={17} /> Create product</Link>
        </div>
      </header>
      <section className="metric-grid" aria-label="Inventory totals">
        <Metric title="Total products" icon={Package} tone="metric-blue" loading={catalog.isPending} value={catalog.data && countFormat.format(catalog.data.total)} />
        <Metric title="Available stock" icon={Layers3} tone="metric-green" loading={catalog.isPending} value={catalog.data?.available} />
        <Metric title="Active products" icon={PackageCheck} tone="metric-purple" loading={catalog.isPending} value={catalog.data && countFormat.format(catalog.data.active)} />
        <Metric title="Transactions" icon={ArrowLeftRight} tone="metric-orange" loading={activity.isPending} value={activity.data && countFormat.format(activity.data.total)} />
      </section>
      <div className="overview-middle">
        <section className="panel summary-panel activity-panel">
          <div className="panel-header">
            <h2>Stock movements</h2>
            <select aria-label="Stock movement period" value={days} onChange={e => setDays(Number(e.target.value))}>
              <option value={7}>Last 7 days</option><option value={14}>Last 14 days</option>
            </select>
          </div>
          {activity.data ? <><div className="chart-legend"><span>Purchases</span><span>Sales</span></div><MovementChart dates={activity.data.dates} /></> : <QueryNotice query={activity} />}
        </section>
        <RecentProducts catalog={catalog} />
      </div>
      <RecentTransactions activity={activity} />
    </>
  )
}
