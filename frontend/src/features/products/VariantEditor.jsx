import { Plus, Trash2, X } from "lucide-react";
import { useFieldArray } from "react-hook-form";

export function FormError({ id, error }) {
  return error?.message ? <p className="product-form-error" id={id} role="alert">{error.message}</p> : null;
}

export function VariantEditor({ control, register, index, errors, removeVariant, onlyVariant }) {
  const base = `variants.${index}`;
  const { fields, append, remove } = useFieldArray({ control, name: `${base}.options` });
  const nameId = `variant-${index}-name`;
  return (
    <fieldset className="variant-fieldset">
      <legend>Variant {index + 1}</legend>
      <div className="variant-name-row">
        <div className="product-field">
          <label htmlFor={nameId}>Variant name</label>
          <input id={nameId} maxLength={100} aria-invalid={Boolean(errors?.name)} aria-describedby={errors?.name ? nameId + "-error" : undefined} {...register(base + ".name")} placeholder="e.g. Size" />
          <FormError id={nameId + "-error"} error={errors?.name} />
        </div>
        <button type="button" className="variant-remove" disabled={onlyVariant} onClick={removeVariant} aria-label={`Remove variant ${index + 1}`} title="Remove variant"><Trash2 size={16} /></button>
      </div>
      <div className="variant-option-list">
        {fields.map((option, i) => {
          const id = `variant-${index}-option-${i}`;
          const error = errors?.options?.[i]?.value;
          return (
            <div className="product-field" key={option.id}>
              <label htmlFor={id}>Option {i + 1}</label>
              <div className="variant-option-row">
                <input id={id} aria-label={`Variant ${index + 1} option ${i + 1}`} maxLength={100} aria-invalid={Boolean(error)} aria-describedby={error ? id + "-error" : undefined} {...register(`${base}.options.${i}.value`)} />
                <button type="button" className="variant-remove" disabled={fields.length === 1} onClick={() => remove(i)} aria-label={`Remove option ${i + 1} from variant ${index + 1}`}><X size={15} /></button>
              </div>
              <FormError id={id + "-error"} error={error} />
            </div>
          );
        })}
      </div>
      <FormError error={errors?.options?.root || errors?.options} />
      <button type="button" className="product-add-option" onClick={() => append({ value: "" })}><Plus size={14} /> Add option</button>
    </fieldset>
  );
}
