import { cn } from '@/lib/utils';
import { SCENE_META, type SceneType } from '../../shared/types';

interface SceneBadgeProps {
  scene: SceneType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function SceneBadge({ scene, size = 'md', className }: SceneBadgeProps) {
  const meta = SCENE_META[scene];

  const isCompact = size === 'sm';

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-lg border border-bg-border bg-bg-card/50 backdrop-blur-sm',
        isCompact ? 'h-8 w-8 justify-center p-0' : size === 'lg' ? 'h-11 px-3 pr-4' : 'h-9 px-2.5 pr-3',
        className
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-md bg-gradient-to-br shadow-sm',
          meta.gradient,
          isCompact ? 'h-7 w-7 text-sm' : size === 'lg' ? 'h-9 w-9 text-xl' : 'h-7 w-7 text-base'
        )}
      >
        <span>{meta.emoji}</span>
      </div>
      {!isCompact && (
        <span className={cn(size === 'lg' ? 'text-base' : 'text-sm', 'font-medium', meta.color)}>
          {meta.label}
        </span>
      )}
    </div>
  );
}
