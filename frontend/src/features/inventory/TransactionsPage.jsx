import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight } from 'lucide-react'
import { Pagination } from '@/components/ui/Pagination'
import { transactionPageOptions } from './api'
import { InventoryEmpty, InventoryError, InventoryLoading } from './InventoryState'
import { formatQuantity } from './quantity'
import './inventory.css'
import './transactions.css'

const dateFormat = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

function TransactionRow({ transaction }) {
  const date = new Date(transaction.created_at)
  const purchase = transaction.transaction_type === 'PURCHASE'
  const Icon = purchase ? ArrowDownLeft : ArrowUpRight

  return (
    <tr>
      <td><time className="transaction-cell" dateTime={transaction.created_at}>
        <span>{dateFormat.format(date)}</span><small>{timeFormat.format(date)}</small>
      </time></td>
      <td><div className="transaction-cell transaction-product">
        <strong>{transaction.product_name}</strong><span className="inventory-sku">{transaction.sku}</span>
      </div></td>
      <td><span className={`transaction-type ${purchase ? 'purchase' : 'sale'}`}>
        <Icon size={14} />{purchase ? 'Purchase' : 'Sale'}
      </span></td>
      <td className={`inventory-number transaction-quantity ${purchase ? 'purchase' : 'sale'}`}>{purchase ? '+' : '−'}{formatQuantity(transaction.quantity)}</td>
      <td className="inventory-number">{formatQuantity(transaction.stock_before)}</td>
      <td className="inventory-number">{formatQuantity(transaction.stock_after)}</td>
      <td className="transaction-remarks">{transaction.remarks || '—'}</td>
      <td className="transaction-user">User #{transaction.created_by}</td>
    </tr>
  )
}

export function TransactionsPage() {
  const [page, setPage] = useState(1)
  const transactions = useQuery(transactionPageOptions(page))
  return (
    <div className="inventory-page">
      <div className="page-heading"><div><h1>Transactions</h1>
        {transactions.data && <p>{transactions.data.count.toLocaleString()} recorded {transactions.data.count === 1 ? 'movement' : 'movements'}</p>}
      </div></div>
      <section className="panel inventory-panel transaction-history" aria-label="Transaction history">
        {transactions.isPending ? <InventoryLoading label="Loading transaction history" /> :
          transactions.isError ? <InventoryError query={transactions} /> :
          !transactions.data.count ? <InventoryEmpty icon={ArrowLeftRight} title="No transactions yet">
            <p>Recorded purchases and sales will appear here.</p>
          </InventoryEmpty> : <>
            <div className="table-scroll">
              <table className="inventory-table transactions-table">
                <thead><tr>
                  <th scope="col">Date &amp; time</th><th scope="col">Product / SKU</th><th scope="col">Type</th><th scope="col" className="inventory-number">Quantity</th>
                  <th scope="col" className="inventory-number">Stock before</th><th scope="col" className="inventory-number">Stock after</th><th scope="col">Remarks</th><th scope="col">Created by</th>
                </tr></thead>
                <tbody>{transactions.data.results.map(transaction => <TransactionRow key={transaction.id} transaction={transaction} />)}</tbody>
              </table>
            </div>
            <Pagination page={page} count={transactions.data.count} onPageChange={setPage} />
          </>}
      </section>
    </div>
  )
}
