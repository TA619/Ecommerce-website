import { useState } from 'react';
import { Package } from 'lucide-react';

const ProductImage = ({ src, alt, className = 'w-full aspect-[16/10] object-cover rounded-md' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-zinc-900 border border-zinc-800 flex flex-col items-center justify-center text-zinc-500`}
      >
        <Package className="w-7 h-7 mb-1" />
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
