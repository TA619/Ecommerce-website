import { useState } from 'react';
import { Package } from 'lucide-react';

const ProductImage = ({ src, alt, className = 'w-full h-44 object-cover rounded-xl' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-slate-800/80 border border-slate-700/60 flex flex-col items-center justify-center text-slate-500`}
      >
        <Package className="w-8 h-8 mb-1 opacity-70" />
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
