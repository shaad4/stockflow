import { useState } from "react";
import { ChevronDown, Table2 } from "lucide-react";
import { useWatch } from "react-hook-form";
import { combinationLimit, getPreview } from "./productForm";

const pageSize = 8;

export function CombinationPreview({ control }) {
  const variants = useWatch({ control, name: "variants" });
  const [shown, setShown] = useState(pageSize);
  const { count, combinations } = getPreview(variants, 0, shown);
  const overLimit = count > combinationLimit;
  return (
    <section className="intake-preview" aria-labelledby="combination-heading">
      <div className="preview-heading">
        <span className="intake-section-icon"><Table2 size={18} aria-hidden="true" /></span>
        <h2 id="combination-heading">Combination preview</h2>
      </div>
      <div className="preview-count" aria-live="polite" aria-atomic="true">
        <strong>{Number.isFinite(count) ? count.toLocaleString() : "1,000+"}</strong>
        <span>stock combination{count === 1 ? "" : "s"}</span>
      </div>
      {overLimit ? (
        <p className="product-form-error" role="alert">Reduce the options to 1,000 combinations or fewer.</p>
      ) : count ? (
        <>
          <div className="preview-table-scroll" tabIndex={0} role="region" aria-label="Preview of variant combinations">
            <table>
              <thead><tr>{variants.map((variant, index) => <th key={index} scope="col">{variant.name.trim() || `Variant ${index + 1}`}</th>)}</tr></thead>
              <tbody>{combinations.map((options, row) => (
                <tr key={row}>{options.map((value, col) => <td key={col}>{value}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
          {shown < count && <button type="button" className="intake-inline-button" onClick={() => setShown(shown + pageSize)}><ChevronDown size={14} /> Show more</button>}
        </>
      ) : <p className="preview-empty">Enter an option for each variant to see the combinations.</p>}
      <div className="preview-limit">Maximum per product <span>{combinationLimit.toLocaleString()}</span></div>
    </section>
  );
}
