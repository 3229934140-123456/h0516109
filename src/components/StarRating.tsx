import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

type RatingSize = 'sm' | 'md' | 'lg';

interface StarRatingProps {
  rating: number;
  showValue?: boolean;
  size?: RatingSize;
  interactive?: boolean;
  onChange?: (value: number) => void;
}

const STAR_SIZE: Record<RatingSize, number> = {
  sm: 14,
  md: 18,
  lg: 24,
};

const VALUE_SIZE: Record<RatingSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

const GAP_SIZE: Record<RatingSize, string> = {
  sm: 'gap-0.5',
  md: 'gap-1',
  lg: 'gap-1.5',
};

export default function StarRating({
  rating,
  showValue = false,
  size = 'md',
  interactive = false,
  onChange,
}: StarRatingProps) {
  const [hovered, setHovered] = useState(0);
  const displayValue = interactive ? hovered || rating : rating;
  const clamped = Math.max(0, Math.min(5, displayValue));

  const handleClick = (index: number) => {
    if (interactive && onChange) {
      onChange(index);
    }
  };

  return (
    <div className="inline-flex items-center gap-2">
      <div className={cn('inline-flex items-center', GAP_SIZE[size])}>
        {[1, 2, 3, 4, 5].map((i) => {
          const fillPercent = Math.max(0, Math.min(1, clamped - i + 1));
          const hasFill = fillPercent > 0;
          const isFull = fillPercent >= 1;

          return (
            <button
              key={i}
              type="button"
              disabled={!interactive}
              onClick={() => handleClick(i)}
              onMouseEnter={() => interactive && setHovered(i)}
              onMouseLeave={() => interactive && setHovered(0)}
              className={cn(
                'relative shrink-0 transition-transform',
                interactive && 'cursor-pointer hover:scale-110'
              )}
            >
              <Star
                size={STAR_SIZE[size]}
                className="text-slate-600"
                strokeWidth={2}
                fill="currentColor"
              />
              {hasFill && (
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${isFull ? 100 : fillPercent * 100}%` }}
                >
                  <Star
                    size={STAR_SIZE[size]}
                    className="text-amber-400"
                    strokeWidth={2}
                    fill="currentColor"
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
      {showValue && (
        <span
          className={cn(
            VALUE_SIZE[size],
            'font-semibold text-amber-300 tabular-nums'
          )}
        >
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
}
