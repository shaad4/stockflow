import { useEffect, useRef, useState } from "react";
import { ImagePlus, Pencil, X } from "lucide-react";
import { useWatch } from "react-hook-form";
import { FormError } from "./VariantEditor";
import { validateImage } from "./productForm";

export function ProductImageField({ form }) {
  const { control, register, setError, clearErrors, resetField } = form;
  const file = useWatch({ control, name: "image" })?.[0];
  const [thumbnail, setThumbnail] = useState(null);
  const input = useRef(null);
  const fieldError = form.formState.errors.image;
  const { ref, ...field } = register("image");

  useEffect(() => {
    if (!file) return;
    let active = true;
    const url = URL.createObjectURL(file);
    validateImage(file).then((message) => {
      if (!active) return;
      if (message) {
        setError("image", { type: "validate", message });
      } else {
        clearErrors("image");
        setThumbnail({ file, url });
      }
    });
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [file, clearErrors, setError]);

  function removeImage() {
    resetField("image");
    input.current.value = "";
    input.current.focus();
    setThumbnail(null);
  }

  return (
    <div className="intake-image">
      <label className="intake-label" htmlFor="product-image">Product image <span>(optional)</span></label>
      <div className={`image-picker${fieldError ? " has-error" : ""}`}>
        {file && thumbnail?.file === file ? (
          <><img src={thumbnail.url} alt="Selected product thumbnail" /><span className="image-replace"><Pencil size={12} /> Replace image</span></>
        ) : (
          <span className="image-prompt"><ImagePlus size={25} strokeWidth={1.4} /><strong>{file ? "Replace image" : "Choose image"}</strong></span>
        )}
        <input id="product-image" type="file" accept="image/jpeg,image/png,image/webp,image/gif"
          aria-invalid={Boolean(fieldError)} aria-describedby={fieldError ? "image-error" : file ? "image-filename" : "image-types"}
          {...field} ref={(el) => { ref(el); input.current = el; }} />
      </div>
      {file ? (
        <div className="image-filename"><span id="image-filename" title={file.name}>{file.name}</span>
          <button type="button" onClick={removeImage} aria-label="Remove product image" title="Remove image"><X size={13} /></button>
        </div>
      ) : <small id="image-types">JPEG, PNG, WebP, GIF</small>}
      <FormError id="image-error" error={fieldError} />
    </div>
  );
}
