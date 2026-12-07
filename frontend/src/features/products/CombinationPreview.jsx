import { useState } from "react";
import { Layers3 } from "lucide-react";
import { useWatch } from "react-hook-form";
import { combinationLimit, getPreview } from "./productForm";

const rowLimit = 8;

export function CombinationPreview({ control }) {
  const variants = useWatch({ control, name: "variants" });
  const [shown, setShown] = useState(rowLimit);
  const { count, combinations } = getPreview(variants, 0, shown);
  return (
    <section className="panel product-preview" aria-labelledby="combination-heading">
      <div className="product-preview-title"><Layers3 size={20} /><h2 id="combination-heading">Combination preview</h2></div>
      {count > combinationLimit ? (
        <p className="product-form-error" role="alert">This product exceeds the 1,000-combination limit. Remove options to continue.</p>
      ) : count ? (
        <>
          <p aria-live="polite">{count.toLocaleString()} stock combination{count === 1 ? "" : "s"}</p>
          <ul className="product-preview-list">{combinations.map((labels, i) => <li key={i}>{labels.join(" / ")}</li>)}</ul>
          {shown < count && <button type="button" className="product-add-option" onClick={() => setShown(shown + rowLimit)}>Show more</button>}
        </>
      ) : <p>Enter options for each variant to see the combinations.</p>}
    </section>
  );
}
