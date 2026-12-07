import { productPageOptions } from '@/features/products/api'
import { transactionPageOptions } from '@/features/inventory/api'
import { quantityUnits, displayUnits } from '@/features/inventory/quantity'

export const catalogSummaryOptions = {
  queryKey: ['products', 'overview'],
  async queryFn({ client, signal }) {
    const records = new Map()
    let page = 1
    let data
    do {
      signal.throwIfAborted()
      data = await client.fetchQuery(productPageOptions(page++, 100))
      for (const product of data.results) records.set(product.id, product)
    } while (data.next)
    const products = [...records.values()]
    const quantities = products.map(item => quantityUnits(item.TotalStock ?? '0'))
    const outOfStock = products.filter(item => item.Active && quantityUnits(item.TotalStock) === 0n)
    return {
      total: products.length,
      active: products.filter(item => item.Active).length,
      available: quantities.includes(null) ? '—' : displayUnits(quantities.reduce((sum, value) => sum + value, 0n)),
      recent: products.slice(0, 5),
      outOfStock: outOfStock.map(({ id, ProductName, ProductCode }) => ({ id, ProductName, ProductCode })),
    }
  },
}

export function calendarDay(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
}

export function activityOptions(days, today) {
  return {
    queryKey: ['transactions', 'overview', calendarDay(today), days],
    async queryFn({ client, signal }) {
      const dates = Array.from({ length: days }, (_, i) => {
        const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1 - days + i)
        return { date, PURCHASE: 0, SALE: 0 }
      })
      const byDate = new Map(dates.map(row => [calendarDay(row.date), row]))
      const seen = new Set()
      let page = 1
      let recent
      let total
      let hasMore
      do {
        signal.throwIfAborted()
        const data = await client.fetchQuery(transactionPageOptions(page++, 100))
        if (!recent) {
          recent = data.results.slice(0, 6)
          total = data.count
        }
        for (const item of data.results) {
          if (seen.has(item.id)) continue
          seen.add(item.id)
          const bucket = byDate.get(calendarDay(new Date(item.created_at)))
          if (bucket && (item.transaction_type === 'PURCHASE' || item.transaction_type === 'SALE')) bucket[item.transaction_type]++
        }
        const oldest = data.results.at(-1)
        hasMore = data.next && oldest && new Date(oldest.created_at) >= dates[0].date
      } while (hasMore)
      return { dates, recent, total }
    },
  }
}
