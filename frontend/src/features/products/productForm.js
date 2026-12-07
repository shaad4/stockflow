import api from "@/lib/axios";

export const combinationLimit = 1000;

export function emptyVariant() {
  return { name: "", options: [{ value: "" }] };
}

export function getPreview(variants, offset, limit) {
  const groups = variants.map((variant) => variant.options.map((option) => option.value.trim()));
  if (!groups.length || groups.some((group) => !group.length || group.some((option) => !option))) {
    return { count: 0, combinations: [] };
  }
  const count = groups.reduce((total, group) => total * group.length, 1);
  if (count > combinationLimit) return { count, combinations: [] };
  const combinations = [];
  for (let row = offset; row < Math.min(count, offset + limit); row++) {
    let index = row;
    const labels = [];
    for (let column = groups.length - 1; column >= 0; column--) {
      const options = groups[column];
      labels[column] = options[index % options.length];
      index = Math.floor(index / options.length);
    }
    combinations.push(labels);
  }
  return { count, combinations };
}

export function validateProduct(values) {
  const errors = {};
  function text(value, path, label, maxLength, required = true) {
    const clean = (value ?? "").trim();
    if (required && !clean) errors[path] = `Enter ${label}.`;
    else if ([...clean].length > maxLength) errors[path] = `Use ${maxLength} characters or fewer.`;
    return clean;
  }
  const name = text(values.name, "name", "a product name", 255);
  const hsn_code = text(values.hsn_code, "hsn_code", "an HSN code", 255, false);
  const names = new Set();
  const variants = values.variants.map((variant, index) => {
    const base = `variants.${index}`;
    const name = text(variant.name, base + ".name", "a variant name", 100);
    const folded = name.toLowerCase();
    if (name && names.has(folded)) errors[base + ".name"] = "This variant name is already in use.";
    names.add(folded);
    const seen = new Set();
    const options = variant.options.map((option, optionIndex) => {
      const path = `${base}.options.${optionIndex}.value`;
      const value = text(option.value, path, "an option", 100);
      const folded = value.toLowerCase();
      if (value && seen.has(folded)) errors[path] = "Each option in a variant must be unique.";
      seen.add(folded);
      return value;
    });
    if (!options.length) errors[base + ".options.root"] = "Add at least one option.";
    return { name, options };
  });
  if (!variants.length) errors["variants.root"] = "Add at least one variant.";
  if (variants.reduce((total, variant) => total * variant.options.length, 1) > combinationLimit) {
    errors["variants.root"] = "Reduce the options to 1,000 combinations or fewer.";
  }
  return { errors, product: { name, hsn_code, variants } };
}

export async function validateImage(file) {
  if (!file) return null;
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    return "Choose a JPEG, PNG, WebP, or GIF image.";
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return null;
  } catch {
    return "This image could not be read. Choose another file.";
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function createProduct({ product, image }) {
  let payload = product;
  if (image) {
    payload = new FormData();
    payload.set("name", product.name);
    payload.set("hsn_code", product.hsn_code);
    payload.set("image", image);
    // DRF's HTML parser needs an indexed key for every nested list item.
    product.variants.forEach((variant, i) => {
      payload.set(`variants[${i}]name`, variant.name);
      variant.options.forEach((option, j) => {
        payload.set(`variants[${i}]options[${j}]`, option);
      });
    });
  }
  return (await api.post("/products/", payload)).data;
}
