import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { ListTree, Package, PackagePlus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { CombinationPreview } from "./CombinationPreview";
import { FormError, VariantEditor } from "./VariantEditor";
import { createProduct, emptyVariant, validateImage, validateProduct } from "./productForm";
import { ProductImageField } from "./ProductImageField";
import "./create-product.css";

function backendField(path) {
  if (["name", "hsn_code", "image"].includes(path)) return path;
  if (path === "variants") return "variants.root";
  if (/^variants\.\d+\.name$/.test(path)) return path;
  if (/^variants\.\d+\.options$/.test(path)) return path + ".root";
  if (/^variants\.\d+\.options\.\d+$/.test(path)) return path + ".value";
  return "root.server";
}

export function CreateProductPage() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const submitting = useRef(false);
  const form = useForm({ defaultValues: { name: "", hsn_code: "", image: null, variants: [emptyVariant()] } });
  const { control, register, setError, formState: { errors, isSubmitting } } = form;
  const variants = useFieldArray({ control, name: "variants" });
  const mutation = useMutation({ mutationFn: createProduct, retry: false });

  async function submit(values) {
    if (submitting.current) return;
    submitting.current = true;
    form.clearErrors();
    try {
      const { errors: issues, product } = validateProduct(values);
      const image = values.image;
      const imageError = await validateImage(image);
      if (imageError) issues.image = imageError;
      const entries = Object.entries(issues);
      if (entries.length) {
        entries.forEach(([path, message], i) => setError(path, { type: "validate", message }, { shouldFocus: i === 0 }));
        return;
      }
      const created = await mutation.mutateAsync({ product, image });
      await client.invalidateQueries({ queryKey: ["products"] });
      client.setQueryData(["products", "detail", created.id], created);
      toast.success("Product created");
      navigate(`/products/${created.id}`, { replace: true });
    } catch (error) {
      const entries = Object.entries(getFieldErrors(error));
      if (entries.length) {
        entries.forEach(([path, message], i) => setError(backendField(path), { type: "server", message }, { shouldFocus: i === 0 }));
      } else {
        setError("root.server", { type: "server", message: getErrorMessage(error) });
      }
    } finally {
      submitting.current = false;
    }
  }

  function removeVariant(index) {
    variants.remove(index);
    requestAnimationFrame(() => form.setFocus(`variants.${Math.min(index, variants.fields.length - 2)}.name`));
  }

  return (
    <div className="product-intake">
      <header className="page-heading"><h1>Create product</h1></header>
      <form className="intake-form" onSubmit={form.handleSubmit(submit)} noValidate>
        <div className="intake-sheet">
          <section className="intake-section" aria-labelledby="product-information">
            <div className="intake-section-heading">
              <span className="intake-section-icon"><Package size={18} aria-hidden="true" /></span>
              <h2 id="product-information">Product information</h2>
            </div>
            <div className="intake-basics">
              <div className="intake-fields">
                <div className="intake-field">
                  <label className="intake-label" htmlFor="product-name">Product name</label>
                  <input id="product-name" {...register("name")} maxLength={255} aria-required="true"
                    aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "name-error" : undefined}
                    placeholder="e.g. Cotton shirt" />
                  <FormError id="name-error" error={errors.name} />
                </div>
                <div className="intake-field">
                  <label className="intake-label" htmlFor="product-hsn">HSN code <span>(optional)</span></label>
                  <input id="product-hsn" {...register("hsn_code")} maxLength={255}
                    aria-invalid={Boolean(errors.hsn_code)} aria-describedby={errors.hsn_code ? "hsn-error" : undefined} />
                  <FormError id="hsn-error" error={errors.hsn_code} />
                </div>
              </div>
              <ProductImageField form={form} />
            </div>
          </section>
          <section className="intake-section" aria-labelledby="product-variants">
            <div className="intake-section-heading">
              <span className="intake-section-icon"><ListTree size={18} aria-hidden="true" /></span>
              <h2 id="product-variants">Variants</h2>
            </div>
            <p className="intake-help">Add at least one variant and an option for each variant.</p>
            {variants.fields.map((variant, index) => (
              <VariantEditor key={variant.id} index={index} form={form} errors={errors.variants?.[index]}
                onlyVariant={variants.fields.length === 1} removeVariant={() => removeVariant(index)} />
            ))}
            <FormError error={errors.variants?.root} />
            <button type="button" className="intake-add-variant" onClick={() => variants.append(emptyVariant(), { focusName: `variants.${variants.fields.length}.name` })}>
              <Plus size={15} /> Add variant
            </button>
          </section>
        </div>
        <aside className="intake-sidebar" aria-label="Review and save product">
          <CombinationPreview control={control} />
          <FormError error={errors.root?.server} />
          <div className="intake-actions">
            <button type="submit" className="btn btn-primary" disabled={isSubmitting} aria-busy={isSubmitting}>
              <PackagePlus size={16} aria-hidden="true" /> {isSubmitting ? "Creating…" : "Create product"}
            </button>
            <Link to="/products" className="intake-cancel"><X size={14} aria-hidden="true" /> Cancel</Link>
          </div>
        </aside>
      </form>
    </div>
  );
}
