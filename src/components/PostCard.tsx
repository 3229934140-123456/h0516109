import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { calcMatchScore, daysUntil, cn } from '@/lib/utils';
import SceneBadge from './SceneBadge';
import SkillTag from './SkillTag';
import UserAvatar from './UserAvatar';

interface PostCardProps {
  postId: string;
  highlighted?: boolean;
  showMatchScore?: boolean;
}

export default function PostCard({ postId, highlighted = false, showMatchScore = false }: PostCardProps) {
  const navigate = useNavigate();
  const posts = useAppStore((s) => s.posts);
  const users = useAppStore((s) => s.users);
  const applications = useAppStore((s) => s.applications);
  const getCurrentUser = useAppStore((s) => s.getCurrentUser);

  const post = useMemo(() => posts.find((p) => p.id === postId), [posts, postId]);
  const author = useMemo(() => (post ? users.find((u) => u.id === post.authorId) : undefined), [users, post]);
  const currentUser = useMemo(() => getCurrentUser(), [getCurrentUser]);

  const acceptedCount = useMemo(
    () => applications.filter((a) => a.postId === postId && a.status === 'accepted').length,
    [applications, postId]
  );

  if (!post) return null;

  const deadlineInfo = daysUntil(post.deadline);
  const currentMembers = 1 + acceptedCount;
  const progressPercent = Math.min((currentMembers / post.maxMembers) * 100, 100);
  const matchScore = currentUser ? calcMatchScore(currentUser.skills, post.skillsRequired) : 0;

  const handleClick = () => {
    navigate(`/post/${post.id}`);
  };

  return (
    <div
      onClick={handleClick}
      className={cn(
        'card card-hover relative flex flex-col p-5 gap-4',
        highlighted && 'border-2 border-brand-400 shadow-glowSoft'
      )}
    >
      {highlighted && (
        <div className="absolute -top-2.5 -left-1 px-2.5 py-1 rounded-full bg-brand-gradient text-white text-[11px] font-medium shadow-glowSoft">
          ✨ 为你推荐
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <SceneBadge scene={post.scene} size="md" />
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-bg hover:bg-bg-hover border border-bg-border text-slate-400 text-xs">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{post.city}</span>
          </div>
          <div
            className={cn(
              'inline-flex items-center gap-1 px-2 py-1 rounded-full border text-xs font-medium',
              deadlineInfo.urgent
                ? 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse'
                : 'bg-bg border-bg-border text-slate-400'
            )}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>{deadlineInfo.label}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="font-bold text-lg text-white line-clamp-2 hover:text-brand-300 transition-colors">
          {post.title}
        </h3>
        <p className="text-slate-400 text-sm line-clamp-3 leading-relaxed">
          {post.description}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {post.skillsRequired.map((skill) => (
          <SkillTag
            key={skill}
            name={skill}
            matched={currentUser ? currentUser.skills.includes(skill) : false}
            size="sm"
          />
        ))}
      </div>

      <div className="divider" />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <UserAvatar userId={post.authorId} size="xs" />
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-slate-300 font-medium truncate">{author?.nickname || '未知'}</span>
            <span className="text-[10px] text-slate-500">发布者</span>
          </div>
        </div>

        <div className="flex flex-col gap-1 flex-1 max-w-[120px]">
          <div className="h-2 rounded-full bg-bg border border-bg-border overflow-hidden">
            <div
              className="h-full bg-brand-gradient rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-[10px] text-slate-400 text-center">
            {currentMembers} / {post.maxMembers}人
          </span>
        </div>

        {showMatchScore && (
          <div className="inline-flex items-center px-2.5 py-1 rounded-full bg-brand-500/15 border border-brand-500/40 text-brand-300 text-xs font-bold shadow-glowSoft">
            匹配 {matchScore}%
          </div>
        )}
      </div>
    </div>
  );
}
