import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateAction {
  label: string;
  onClick: () => void;
}

interface EmptyStateProps {
  icon: LucideIcon | string;
  title: string;
  description?: string;
  action?: EmptyStateAction | ReactNode;
  className?: string;
}

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  const IconComponent = typeof icon === 'string' ? null : icon;
  const iconEmoji = typeof icon === 'string' ? icon : null;

  const renderAction = () => {
    if (!action) return null;
    if (typeof action === 'object' && 'label' in action && 'onClick' in action) {
      return (
        <button type="button" onClick={action.onClick} className="btn-primary mt-6 text-sm">
          {action.label}
        </button>
      );
    }
    return <div className="mt-6">{action as ReactNode}</div>;
  };

  return (
    <div
      className={cn(
        'card flex flex-col items-center justify-center px-6 py-12 text-center',
        className
      )}
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/20 to-deep-500/20 border border-brand-500/20">
        {IconComponent ? (
          <IconComponent className="h-8 w-8 text-brand-400" strokeWidth={1.8} />
        ) : (
          <span className="text-3xl">{iconEmoji}</span>
        )}
      </div>
      <h3 className="font-display text-lg font-semibold text-white mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-slate-400 max-w-sm leading-relaxed">{description}</p>
      )}
      {renderAction()}
    </div>
  );
}
