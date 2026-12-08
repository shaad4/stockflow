import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowDownLeft, ArrowUpRight, Boxes, Package, Plus } from 'lucide-react'
import { Pagination } from '@/components/ui/Pagination'
import { SelectField } from '@/components/ui/SelectField'
import { productPageOptions } from '@/features/products/api'
import { productOptions } from '@/features/products/productLookup'
import { stockPageOptions } from './api'
import { InventoryEmpty, InventoryError, InventoryLoading } from './InventoryState'
import { MovementDialog } from './MovementDialog'
import { formatQuantity, quantityUnits } from './quantity'
import './inventory.css'

function StockCombinations({ product }) {
  const [page, setPage] = useState(1)
  const [movement, setMovement] = useState(null)
  const stocks = useQuery(stockPageOptions(product.id, page))
  const selected = stocks.data?.results.find(stock => stock.id === movement?.stockId)
  return (
    <section className="panel inventory-panel" aria-labelledby="stock-heading">
      <div className="inventory-panel-heading">
        <h2 id="stock-heading"><Boxes size={18} aria-hidden="true" /> Stock combinations</h2>
        {stocks.data && <span className="inventory-count">{stocks.data.count.toLocaleString()} {stocks.data.count === 1 ? 'SKU' : 'SKUs'}</span>}
      </div>
      {stocks.isPending ? <InventoryLoading label="Loading stock combinations" /> :
        stocks.isError ? <InventoryError query={stocks} /> :
        !stocks.data.count ? <InventoryEmpty icon={Boxes} title="No stock combinations" /> : <>
          <div className="table-scroll">
            <table className="inventory-table">
              <thead><tr><th scope="col">SKU</th><th scope="col">Combination</th><th scope="col" className="inventory-number">Available</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
              <tbody>{stocks.data.results.map(stock => {
                const inStock = quantityUnits(stock.quantity) > 0n
                return (
                  <tr key={stock.id}>
                    <td className="inventory-sku">{stock.sku}</td>
                    <td><div className="combination-values">{stock.options.map(option =>
                      <span key={option.id}>{option.variant} · {option.value}</span>)}</div></td>
                    <td className="inventory-number">{formatQuantity(stock.quantity)}</td>
                    <td><span className={`inventory-status ${inStock ? 'in-stock' : ''}`}>{inStock ? 'In stock' : 'Out of stock'}</span></td>
                    <td><div className="inventory-row-actions">
                      <button type="button" disabled={!product.Active} onClick={() => setMovement({ type: 'purchase', stockId: stock.id })} aria-label={`Purchase stock for ${stock.sku}`}>
                        <ArrowDownLeft size={14} /> Purchase
                      </button>
                      <button type="button" disabled={!product.Active || !inStock} onClick={() => setMovement({ type: 'sale', stockId: stock.id })} aria-label={`Sell stock for ${stock.sku}`}>
                        <ArrowUpRight size={14} /> Sale
                      </button>
                    </div></td>
                  </tr>
                )
              })}</tbody>
            </table>
          </div>
          <Pagination page={page} count={stocks.data.count} onPageChange={setPage} />
        </>}
      {selected && <MovementDialog stock={selected} product={product} type={movement.type} onClose={() => setMovement(null)} />}
    </section>
  )
}

export function StockPage() {
  const [params, setParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const products = useQuery(productPageOptions(page))
  const choices = products.data?.results ?? []
  const selectedId = params.get('product') || choices[0]?.id
  const listed = choices.find(product => product.id === selectedId)
  const linked = useQuery({
    ...productOptions(selectedId),
    enabled: Boolean(products.data && selectedId && !listed),
  })
  const product = listed ?? linked.data
  const pickerOptions = choices.map(item => ({ value: item.id, label: `${item.ProductName} · ${item.ProductCode}` }))
  if (!listed && selectedId) {
    const label = linked.isPending ? 'Loading product…' : product?.ProductName ?? 'Product unavailable'
    pickerOptions.unshift({ value: selectedId, label })
  }
  const changeProduct = id => {
    const next = new URLSearchParams(params)
    if (id) next.set('product', id)
    else next.delete('product')
    setParams(next)
  }

  return (
    <div className="inventory-page">
      <div className="page-heading"><div><h1>Stock management</h1><p>Review available stock and record purchases and sales.</p></div></div>
      <section className="panel inventory-selection" aria-label="Product selection">
        {products.isPending ? <InventoryLoading label="Loading products" /> :
          products.isError ? <InventoryError query={products} /> :
          !products.data.count ? <InventoryEmpty icon={Package} title="No products yet"><p>Create a product to start managing stock.</p>
            <Link className="btn btn-primary" to="/products/new"><Plus size={16} /> Create product</Link></InventoryEmpty> :
          <>
            <div className="inventory-selector">
              <div className="inventory-picker">
                <label id="select-product" htmlFor="product-picker">Select product</label>
                <SelectField id="product-picker" label="Select product" value={selectedId ?? ''} onChange={changeProduct} options={pickerOptions} placeholder="Choose a product" />
              </div>
              {product && <div className="product-balance"><span>Total stock</span><strong>{formatQuantity(product.TotalStock)}</strong></div>}
            </div>
            {products.data.count > 20 && <Pagination page={page} count={products.data.count} onPageChange={setPage} />}
          </>}
      </section>
      {product ? <StockCombinations product={product} key={product.id} /> :
        selectedId && !listed && products.isSuccess && (linked.isPending ? <InventoryLoading label="Loading selected product" /> :
          linked.isError ? <InventoryError query={linked} /> : <p role="status">Choose an available product.</p>)}
    </div>
  )
}
