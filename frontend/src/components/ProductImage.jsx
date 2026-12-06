import { useState } from 'react';
import { Package } from 'lucide-react';

const ProductImage = ({ src, alt, className = 'w-full aspect-[4/3] object-cover' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-[#EFECE6] flex flex-col items-center justify-center text-zinc-400`}
      >
        <Package className="w-8 h-8 mb-1" />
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
