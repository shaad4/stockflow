import { useState } from "react";
import { Package } from "lucide-react";

export function ProductImage({ src, large = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  return (
    <span className={`product-image${large ? " product-image-large" : ""}`} aria-hidden="true">
      {src && failedSrc !== src ? (
        <img src={src} alt="" loading="lazy" onError={() => setFailedSrc(src)} />
      ) : (
        <Package size={large ? 34 : 19} strokeWidth={1.6} />
      )}
    </span>
  );
}
