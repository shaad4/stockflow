import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, getFieldErrors } from "@/lib/errors";
import { CombinationPreview } from "./CombinationPreview";
import { FormError, VariantEditor } from "./VariantEditor";
import { createProduct, emptyVariant, validateImage, validateProduct } from "./productForm";
import "./products.css";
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
  const form = useForm({ defaultValues: { name: "", hsn_code: "", variants: [emptyVariant()] } });
  const { control, register, setError, formState: { errors, isSubmitting } } = form;
  const variants = useFieldArray({ control, name: "variants" });
  const mutation = useMutation({ mutationFn: createProduct, retry: false });

  async function submit(values) {
    if (submitting.current) return;
    submitting.current = true;
    form.clearErrors();
    try {
      const { errors: issues, product } = validateProduct(values);
      const image = values.image?.[0];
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

  return (
    <>
      <header className="page-heading">
        <div><h1>Create product</h1><p>Add a product and define its stock combinations.</p></div>
      </header>
      <form className="product-form" onSubmit={form.handleSubmit(submit)} noValidate>
        <div className="product-form-body">
          <section className="panel product-form-section" aria-labelledby="product-information">
            <h2 id="product-information">Product information</h2>
            <div className="product-field">
              <label htmlFor="product-name">Product name</label>
              <input id="product-name" {...register("name")} maxLength={255} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "name-error" : undefined} placeholder="e.g. Cotton shirt" />
              <FormError id="name-error" error={errors.name} />
            </div>
            <div className="product-field">
              <label htmlFor="product-hsn">HSN code <span>(optional)</span></label>
              <input id="product-hsn" {...register("hsn_code")} maxLength={255} aria-invalid={Boolean(errors.hsn_code)} aria-describedby={errors.hsn_code ? "hsn-error" : undefined} />
              <FormError id="hsn-error" error={errors.hsn_code} />
            </div>
            <div className="product-field">
              <label htmlFor="product-image">Product image <span>(optional)</span></label>
              <input type="file" id="product-image" {...register("image")} accept="image/jpeg,image/png,image/webp,image/gif" aria-invalid={Boolean(errors.image)} aria-describedby={errors.image ? "image-error" : "image-types"} />
              <small id="image-types">JPEG, PNG, WebP, or GIF</small>
              <FormError id="image-error" error={errors.image} />
            </div>
          </section>
          <section className="panel product-form-section" aria-labelledby="product-variants">
            <div><h2 id="product-variants">Variants</h2><p className="product-section-description">Add at least one variant and its options.</p></div>
            {variants.fields.map((variant, index) => (
              <VariantEditor key={variant.id} index={index} control={control} register={register} errors={errors.variants?.[index]} onlyVariant={variants.fields.length === 1} removeVariant={() => variants.remove(index)} />
            ))}
            <FormError error={errors.variants?.root} />
            <div><button type="button" className="btn btn-secondary" onClick={() => variants.append(emptyVariant())}><Plus size={15} /> Add variant</button></div>
          </section>
          <FormError error={errors.root?.server} />
          <div className="product-form-actions">
            <Link to="/products" className="btn btn-secondary">Cancel</Link>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting} aria-busy={isSubmitting}>{isSubmitting ? "Creating…" : "Create product"}</button>
          </div>
        </div>
        <CombinationPreview control={control} />
      </form>
    </>
  );
}
