import { useState } from 'react';
import { Package } from 'lucide-react';

const ProductImage = ({ src, alt, className = 'w-full aspect-[4/3] object-cover' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-muted flex flex-col items-center justify-center text-muted-foreground`}
      >
        <Package className="w-7 h-7 mb-1 opacity-60" />
        <span className="text-xs">No image</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
};

export default ProductImage;
