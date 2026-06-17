import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface UserAvatarProps {
  userId: string;
  size?: AvatarSize;
  showRating?: boolean;
  showName?: boolean;
  onClick?: () => void;
  showRing?: boolean;
  showStatus?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'h-8 w-8 text-xs',
  sm: 'h-10 w-10 text-sm',
  md: 'h-12 w-12 text-base',
  lg: 'h-16 w-16 text-xl',
  xl: 'h-20 w-20 text-2xl',
};

const STAR_SIZE: Record<AvatarSize, number> = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 18,
  xl: 22,
};

const NAME_SIZE: Record<AvatarSize, string> = {
  xs: 'text-xs',
  sm: 'text-sm',
  md: 'text-sm',
  lg: 'text-base',
  xl: 'text-lg',
};

export default function UserAvatar({
  userId,
  size = 'md',
  showRating = false,
  showName = false,
  onClick,
  showRing = false,
  showStatus = false,
  className,
}: UserAvatarProps) {
  const navigate = useNavigate();
  const users = useAppStore((s) => s.users);
  const user = useMemo(() => users.find((u) => u.id === userId), [users, userId]);

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      navigate(`/profile/${userId}`);
    }
  };

  const shouldShowRating = showRating || showStatus;

  if (!user) {
    return (
      <div
        className={cn(
          SIZE_CLASSES[size],
          'flex items-center justify-center rounded-full bg-bg-card border border-bg-border text-slate-500 font-medium',
          className
        )}
      >
        ?
      </div>
    );
  }

  const avatarContent = (
    <div className="relative shrink-0">
      <div
        onClick={handleClick}
        className={cn(
          SIZE_CLASSES[size],
          'relative flex items-center justify-center rounded-full overflow-hidden border-2 cursor-pointer transition-all duration-200',
          showRing
            ? 'border-brand-400/60 ring-2 ring-brand-500/30 ring-offset-2 ring-offset-bg-card'
            : 'border-bg-border hover:border-brand-400/60',
          'bg-gradient-to-br from-brand-500/30 to-deep-500/30',
          className
        )}
      >
        {user.avatar ? (
          <img src={user.avatar} alt={user.nickname} className="h-full w-full object-cover" />
        ) : (
          <span className="font-bold text-white/80">{user.nickname.charAt(0).toUpperCase()}</span>
        )}
      </div>
      {shouldShowRating && (
        <div className="absolute -bottom-0.5 -right-0.5 flex items-center gap-0.5 rounded-full bg-bg-card border border-bg-border px-1 py-0.5 shadow-sm">
          <Star
            size={STAR_SIZE[size]}
            className="fill-amber-400 text-amber-400"
            strokeWidth={2}
          />
          <span className={cn('font-semibold text-amber-300', NAME_SIZE[size])}>
            {user.rating.toFixed(1)}
          </span>
        </div>
      )}
    </div>
  );

  if (!showName) {
    return avatarContent;
  }

  return (
    <div className="flex items-center gap-3">
      {avatarContent}
      <div className="flex flex-col min-w-0">
        <span
          onClick={handleClick}
          className={cn(
            NAME_SIZE[size],
            'font-semibold text-white truncate cursor-pointer hover:text-brand-400 transition-colors'
          )}
        >
          {user.nickname}
        </span>
        <span className={cn(NAME_SIZE[size], 'flex items-center gap-1 text-slate-400')}>
          <MapPin className="h-3 w-3" />
          <span className="truncate">{user.city}</span>
        </span>
      </div>
    </div>
  );
}
