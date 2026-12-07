import { Plus, Trash2, X } from "lucide-react";
import { useFieldArray } from "react-hook-form";

export function FormError({ id, error }) {
  return error?.message ? <p className="product-form-error" id={id} role="alert">{error.message}</p> : null;
}

export function VariantEditor({ form, index, errors, removeVariant, onlyVariant }) {
  const { control, register, setFocus } = form;
  const base = `variants.${index}`;
  const { fields, append, remove } = useFieldArray({ control, name: base + ".options" });
  const nameId = `variant-${index}-name`;
  const path = (optionIndex) => `${base}.options.${optionIndex}.value`;

  function addOption() {
    append({ value: "" }, { focusName: path(fields.length) });
  }
  function removeOption(i) {
    remove(i);
    requestAnimationFrame(() => setFocus(path(Math.min(i, fields.length - 2))));
  }
  function handleOptionKey(event, i) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!event.currentTarget.value.trim()) return;
    if (i === fields.length - 1) addOption();
    else setFocus(path(i + 1));
  }

  return (
    <fieldset className="intake-variant">
      <legend className="sr-only">Variant {index + 1}</legend>
      <div className="intake-field">
        <label className="intake-label" htmlFor={nameId}>Variant name</label>
        <input id={nameId} maxLength={100} aria-required="true" autoComplete="off"
          aria-invalid={Boolean(errors?.name)} aria-describedby={errors?.name ? nameId + "-error" : undefined}
          {...register(base + ".name")} placeholder="e.g. Size" />
        <FormError id={nameId + "-error"} error={errors?.name} />
      </div>
      <div className="intake-options" role="group" aria-label={`Options for variant ${index + 1}`}>
        <span className="intake-label">Options</span>
        <div className="option-inputs">
          {fields.map((option, i) => {
            const id = `variant-${index}-option-${i}`;
            const error = errors?.options?.[i]?.value;
            return (
              <div className="option-entry" key={option.id}>
                <div className="option-control">
                  <input id={id} aria-label={`Variant ${index + 1} option ${i + 1}`} maxLength={100} aria-required="true"
                    autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={error ? id + "-error" : undefined}
                    {...register(path(i))} onKeyDown={(event) => handleOptionKey(event, i)} placeholder="Option value" />
                  {fields.length > 1 && <button type="button" className="option-remove" onClick={() => removeOption(i)}
                    aria-label={`Remove option ${i + 1} from variant ${index + 1}`}><X size={13} /></button>}
                </div>
                <FormError id={id + "-error"} error={error} />
              </div>
            );
          })}
        </div>
        <FormError error={errors?.options?.root || errors?.options} />
        <button type="button" className="intake-inline-button" onClick={addOption}><Plus size={13} /> Add option</button>
      </div>
      {!onlyVariant && <button type="button" className="delete-variant" onClick={removeVariant}
        aria-label={`Remove variant ${index + 1}`} title="Remove variant"><Trash2 size={15} /></button>}
    </fieldset>
  );
}
