import React from 'react';
import { Star } from 'lucide-react';

export default function StarRating({
  value = 0,
  onChange,
  interactive = false,
  size = 'sm',
  showValue = false,
}) {
  const iconSize = size === 'lg' ? 'w-6 h-6' : size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange?.(star)}
            className={`${
              interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'
            }`}
            aria-label={`${star} stars`}
          >
            <Star
              className={`${iconSize} ${
                filled ? 'fill-[#FF8A3D] text-[#FF8A3D]' : 'text-slate-300'
              }`}
            />
          </button>
        );
      })}
      {showValue && (
        <span className="text-xs font-bold text-[#101B35] ml-1">
          {value > 0 ? Number(value).toFixed(1) : 'New'}
        </span>
      )}
    </div>
  );
}
