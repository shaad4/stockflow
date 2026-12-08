import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Package, Plus, Search, X } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import { SelectField } from "@/components/ui/SelectField";
import { formatQuantity } from "@/features/inventory/quantity";
import { getErrorMessage } from "@/lib/errors";
import { productPageOptions } from "./api";
import { ProductImage } from "./ProductImage";
import "./products.css";

const pageSize = 20;
const statusOptions = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

function CatalogRows({ products }) {
  return products.map((product) => (
    <tr key={product.id} className="catalog-product-row">
      <td>
        <Link className="product-table-name" to={`/products/${product.id}`}>
          <ProductImage src={product.ProductImage} />
          {product.ProductName}
        </Link>
      </td>
      <td className="product-code">{product.ProductID}</td>
      <td className="product-code">{product.ProductCode}</td>
      <td className="product-code">{product.HSNCode || "—"}</td>
      <td className="product-number">{product.variants.length}</td>
      <td className="product-number">{formatQuantity(product.TotalStock ?? "0")}</td>
      <td><span className={`product-status ${product.Active ? "active" : ""}`}>{product.Active ? "Active" : "Inactive"}</span></td>
      <td>
        <Link className="product-action" to={`/stock?product=${product.id}`} aria-label={`Manage stock for ${product.ProductName}`}>
          Manage stock <ArrowUpRight size={14} />
        </Link>
      </td>
    </tr>
  ));
}

function CatalogEmpty({ searching, clear }) {
  return (
    <div className="product-empty">
      {searching ? <Search size={26} /> : <Package size={30} />}
      <h3>{searching ? "No matching products on this page" : "Your catalog is empty"}</h3>
      <p>{searching ? "Try another name, product code, or status." : "Create your first product to start tracking inventory."}</p>
      {searching
        ? <button type="button" className="btn btn-secondary" onClick={clear}>Clear filters</button>
        : <Link to="/products/new" className="btn btn-primary"><Plus size={16} /> Create product</Link>}
    </div>
  );
}

export function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const validPage = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const [search, setSearch] = useState("");
  const searchInput = useRef(null);
  const [status, setStatus] = useState("");
  const query = useQuery(productPageOptions(validPage, pageSize));
  const searchTerm = search.trim().toLowerCase();
  const products = query.data?.results.filter((product) =>
    (!status || (product.Active ? "active" : "inactive") === status) &&
    [product.ProductName, product.ProductCode, product.ProductID, product.HSNCode]
      .some((value) => String(value ?? "").toLowerCase().includes(searchTerm)),
  ) ?? [];
  function clearFilters() {
    setSearch("");
    setStatus("");
  }
  function setPage(next) {
    setParams(next > 1 ? { page: String(next) } : {});
  }
  return (
    <>
      <header className="page-heading">
        <div><h1>Products</h1>{query.data && <p>{query.data.count.toLocaleString()} {query.data.count === 1 ? "product" : "products"} in the catalog</p>}</div>
        <Link to="/products/new" className="btn btn-primary"><Plus size={17} /> Create product</Link>
      </header>
      <section className="panel product-catalog" aria-label="Product catalog">
        <div className="catalog-tools">
          <div className="catalog-filter">
            <label htmlFor="catalog-search">Search this page</label>
            <div className="catalog-search">
              <Search size={16} aria-hidden="true" />
              <input ref={searchInput} id="catalog-search" aria-label="Search products on this page" placeholder="Product name or code" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
              {search && <button type="button" aria-label="Clear product search" onClick={() => {
                setSearch("");
                searchInput.current?.focus();
              }}><X size={14} aria-hidden="true" /></button>}
            </div>
          </div>
          <div className="catalog-filter catalog-status-filter">
            <label htmlFor="catalog-status">Status on this page</label>
            <SelectField id="catalog-status" label="Filter status on this page" value={status} onChange={setStatus} options={statusOptions} />
          </div>
        </div>
        {query.isError ? (
          <div className="product-empty" role="alert">
            <h3>Couldn’t load this product page</h3><p>{getErrorMessage(query.error)}</p>
            <button className="btn btn-secondary" onClick={() => query.refetch()}>Try again</button>
            {validPage > 1 && <button className="product-text-button" onClick={() => setPage(1)}>Return to first page</button>}
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table aria-label="Products" aria-busy={query.isPending}>
                <thead><tr>{["Product", "ID", "Product code", "HSN code", "Variants", "Total stock", "Status", "Actions"].map((label) =>
                  <th key={label} scope="col" className={["Variants", "Total stock"].includes(label) ? "product-number" : undefined}>{label}</th>)}</tr></thead>
                <tbody>
                  {query.isPending ? Array.from({ length: 5 }, (_, index) => (
                    <tr key={index} aria-hidden="true">{Array.from({ length: 8 }, (_, col) => <td key={col}><span className="catalog-skeleton" /></td>)}</tr>
                  )) : <CatalogRows products={products} />}
                </tbody>
              </table>
            </div>
            {query.isPending && <span className="sr-only" role="status">Loading products…</span>}
            {!query.isPending && products.length === 0 && <CatalogEmpty searching={Boolean(searchTerm || status)} clear={clearFilters} />}
            {query.data && <Pagination page={validPage} pageSize={pageSize} count={query.data.count} onPageChange={setPage} />}
          </>
        )}
      </section>
    </>
  );
}
