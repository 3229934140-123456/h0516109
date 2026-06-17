import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SkillTagProps {
  name: string;
  matched?: boolean;
  onRemove?: () => void;
  onClick?: () => void;
  size?: 'sm' | 'md';
  className?: string;
}

export default function SkillTag({
  name,
  matched = false,
  onRemove,
  onClick,
  size = 'md',
  className,
}: SkillTagProps) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-3 py-1 text-xs',
  };

  return (
    <span
      onClick={onClick}
      className={cn(
        'chip cursor-default',
        sizeClasses[size],
        matched
          ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300 shadow-[0_0_12px_-4px_rgba(16,185,129,0.5)]'
          : 'bg-bg-card border-bg-border text-slate-300',
        onClick && 'cursor-pointer hover:border-brand-400/50 hover:text-white transition-all duration-200',
        className
      )}
    >
      <span className={cn(matched && 'font-medium')}>{name}</span>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className={cn(
            'ml-0.5 rounded-full p-0.5 transition-colors',
            matched
              ? 'text-emerald-300 hover:bg-emerald-500/20 hover:text-emerald-200'
              : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
          )}
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}
