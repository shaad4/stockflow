import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Boxes, Layers3, Package } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { stockPageOptions } from "@/features/inventory/api";
import { formatQuantity } from "@/features/inventory/quantity";
import { getErrorMessage } from "@/lib/errors";
import { ProductImage } from "./ProductImage";
import { productOptions } from "./productLookup";
import "./products.css";
import "./product-detail.css";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const pageSize = 20;

function ProductCombinations({ id }) {
  const [page, setPage] = useState(1);
  const query = useQuery(stockPageOptions(id, page, pageSize));
  return (
    <section className="panel product-combinations">
      <header><h2><Boxes size={18} aria-hidden="true" /> Stock combinations</h2>{query.data && <span>{query.data.count.toLocaleString()} {query.data.count === 1 ? "SKU" : "SKUs"}</span>}</header>
      {query.isError ? (
        <div className="product-empty" role="alert">
          <p>{getErrorMessage(query.error)}</p><button className="btn btn-secondary" onClick={() => query.refetch()}>Try again</button>
        </div>
      ) : query.isPending ? <p className="product-detail-message" role="status">Loading stock combinations…</p> : query.data.results.length ? (
        <>
          <div className="table-scroll">
            <table>
              <caption className="sr-only">Product stock combinations</caption>
              <thead><tr><th scope="col">SKU</th><th scope="col">Combination</th><th scope="col" className="product-number">Available</th></tr></thead>
              <tbody>{query.data.results.map((stock) => (
                <tr key={stock.id}>
                  <td className="product-code">{stock.sku}</td>
                  <td><div className="product-options">{stock.options.map((option) => <span key={option.id}>{option.variant} · {option.value}</span>)}</div></td>
                  <td className="product-number">{formatQuantity(stock.quantity)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <Pagination page={page} count={query.data.count} pageSize={pageSize} onPageChange={setPage} />
        </>
      ) : <p className="product-detail-message">This product has no stock combinations.</p>}
    </section>
  );
}

export function ProductDetailsPage() {
  const { id } = useParams();
  const query = useQuery(productOptions(id));
  const product = query.data;
  if (query.isPending) return <p className="product-detail-message" role="status">Loading product details…</p>;
  if (query.isError || !product) return (
    <div className="panel product-empty" role={query.isError ? "alert" : undefined}>
      <Package size={30} /><h1>{query.isError ? "Couldn’t load product" : "Product not found"}</h1>
      {query.isError && <><p>{getErrorMessage(query.error)}</p><button onClick={() => query.refetch()} className="btn btn-secondary">Try again</button></>}
      <Link className="btn btn-secondary" to="/products"><ArrowLeft size={16} /> Back to products</Link>
    </div>
  );
  return (
    <>
      <header className="page-heading">
        <div className="product-detail-title"><ProductImage src={product.ProductImage} large /><div><span className="product-code">{product.ProductCode}</span><h1>{product.ProductName}</h1></div></div>
        <Link className="btn btn-primary" to={`/stock?product=${product.id}`}><Boxes size={16} /> Manage stock</Link>
      </header>
      <div className="product-details">
        <section className="panel product-summary" aria-label="Product details">
          <dl className="product-metadata">
            <div className="product-total"><dt>Total stock</dt><dd>{formatQuantity(product.TotalStock ?? "0")}</dd></div>
            <div><dt>Product ID</dt><dd>{product.ProductID}</dd></div>
            <div><dt>HSN code</dt><dd>{product.HSNCode || "—"}</dd></div>
            <div><dt>Status</dt><dd><span className={`product-status ${product.Active ? "active" : ""}`}>{product.Active ? "Active" : "Inactive"}</span></dd></div>
            <div><dt>Created</dt><dd><time dateTime={product.CreatedDate}>{dateFormat.format(new Date(product.CreatedDate))}</time></dd></div>
          </dl>
        </section>
        <section className="panel product-overview">
          <h2><Layers3 size={18} aria-hidden="true" /> Variants and options</h2>
          {product.variants.length ? <dl className="product-variants">{product.variants.map((variant) => (
            <div key={variant.id}><dt>{variant.name}</dt><dd className="product-options">{variant.options.map((option) => <span key={option.id}>{option.value}</span>)}</dd></div>
          ))}</dl> : <p>This product has no variants.</p>}
        </section>
        <ProductCombinations key={product.id} id={product.id} />
      </div>
    </>
  );
}
