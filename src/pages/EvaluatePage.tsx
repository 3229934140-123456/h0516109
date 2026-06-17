import { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, Edit3, MessageSquareHeart, Users } from 'lucide-react';
import Navbar from '../components/Navbar';
import SceneBadge from '../components/SceneBadge';
import UserAvatar from '../components/UserAvatar';
import StarRating from '../components/StarRating';
import EmptyState from '../components/EmptyState';
import { useAppStore } from '../store/useAppStore';
import { cn } from '../lib/utils';
import { SCENE_META, REVIEW_TAGS } from '../../shared/types';

const RATING_LABELS: Record<number, string> = {
  1: '差评',
  2: '一般',
  3: '还行',
  4: '很好',
  5: '超棒',
};

interface EvaluationFormState {
  rating: number;
  tags: string[];
  comment: string;
}

export default function EvaluatePage() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const currentUserId = useAppStore((s) => s.currentUserId);
  const teams = useAppStore((s) => s.teams);
  const posts = useAppStore((s) => s.posts);
  const reviews = useAppStore((s) => s.reviews);
  const submitReview = useAppStore((s) => s.submitReview);

  const team = useMemo(() => (teamId ? teams.find((t) => t.id === teamId) : undefined), [teams, teamId]);
  const post = useMemo(() => (team ? posts.find((p) => p.id === team.postId) : undefined), [posts, team]);
  const teamReviews = useMemo(() => (team ? reviews.filter((r) => r.teamId === team.id) : []), [reviews, team]);

  const [forms, setForms] = useState<Record<string, EvaluationFormState>>({});
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);

  if (!team) {
    return (
      <div className="min-h-screen bg-bg text-slate-100">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <EmptyState
            icon={Users}
            title="小队不存在"
            description="该小队可能已解散或链接无效"
            action={{ label: '返回首页', onClick: () => navigate('/') }}
          />
        </div>
      </div>
    );
  }

  if (team.status !== 'completed') {
    return (
      <div className="min-h-screen bg-bg text-slate-100">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <EmptyState
            icon={MessageSquareHeart}
            title="项目尚未完成"
            description="等项目完成后，再来给队友们评价吧～"
            action={{
              label: '返回小队空间',
              onClick: () => navigate(`/team/${team.id}`),
            }}
          />
        </div>
      </div>
    );
  }

  const otherMembers = team.memberIds.filter((m) => m !== currentUserId);

  const getMyReviewFor = (toUserId: string) => {
    return teamReviews.find(
      (r) => r.fromUserId === currentUserId && r.toUserId === toUserId
    );
  };

  const getForm = (memberId: string): EvaluationFormState => {
    if (forms[memberId]) return forms[memberId];
    const existing = getMyReviewFor(memberId);
    if (existing) {
      return {
        rating: existing.rating,
        tags: [...existing.tags],
        comment: existing.comment,
      };
    }
    return { rating: 0, tags: [], comment: '' };
  };

  const updateForm = (memberId: string, patch: Partial<EvaluationFormState>) => {
    setForms((prev) => ({
      ...prev,
      [memberId]: { ...getForm(memberId), ...patch },
    }));
  };

  const toggleTag = (memberId: string, tag: string) => {
    const form = getForm(memberId);
    const newTags = form.tags.includes(tag)
      ? form.tags.filter((t) => t !== tag)
      : [...form.tags, tag];
    updateForm(memberId, { tags: newTags });
  };

  const handleSubmit = (memberId: string) => {
    const form = getForm(memberId);
    if (form.rating === 0) return;
    submitReview(team.id, memberId, form.rating, form.tags, form.comment);
    setEditingMemberId(null);
  };

  const allEvaluated = useMemo(() => {
    return otherMembers.every((m) => getMyReviewFor(m));
  }, [teamReviews, otherMembers.length]);

  return (
    <div className="min-h-screen bg-bg text-slate-100">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="card p-0 mb-6 overflow-hidden">
          <div className="bg-gradient-to-br from-brand-600 via-orange-500 to-amber-400 p-6">
            <h1 className="font-display text-2xl md:text-3xl font-bold text-white mb-3">
              🎯 项目完成！给队友们一个评价吧
            </h1>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              {post && <SceneBadge scene={post.scene} size="md" />}
              {post && (
                <Link
                  to={`/post/${post.id}`}
                  className="text-white/90 font-medium hover:text-white transition-colors"
                >
                  {post.title}
                </Link>
              )}
              <span className="text-white/70 text-sm">· {team.name}</span>
            </div>
            <p className="text-white/80 text-sm mt-3">
              💡 真实的评价能帮助大家在未来找到更好的队友
            </p>
          </div>
        </div>

        {/* 评价列表 */}
        <div className="space-y-4">
          {otherMembers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="小队中没有其他成员"
              description="你是这个小队唯一的成员"
            />
          ) : (
            otherMembers.map((memberId) => {
              const existingReview = getMyReviewFor(memberId);
              const isEditing = editingMemberId === memberId;
              const form = getForm(memberId);
              const showForm = !existingReview || isEditing;

              if (showForm) {
                return (
                  <div key={memberId} className="card p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-5">
                      <UserAvatar
                        userId={memberId}
                        size="lg"
                        showRating
                        showName
                      />
                      {isEditing && (
                        <button
                          onClick={() => setEditingMemberId(null)}
                          className="text-sm text-slate-400 hover:text-slate-300 transition-colors sm:ml-auto"
                        >
                          取消编辑
                        </button>
                      )}
                    </div>

                    {/* 星级评分 */}
                    <div className="mb-5">
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        综合评分
                      </label>
                      <div className="flex items-center gap-4">
                        <StarRating
                          rating={form.rating}
                          size="lg"
                          interactive
                          onChange={(v) => updateForm(memberId, { rating: v })}
                        />
                        {form.rating > 0 && (
                          <span
                            className={cn(
                              'text-sm font-medium',
                              form.rating >= 4
                                ? 'text-emerald-400'
                                : form.rating >= 3
                                ? 'text-amber-400'
                                : 'text-red-400'
                            )}
                          >
                            {RATING_LABELS[form.rating]}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 标签选择 */}
                    <div className="mb-5">
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        印象标签（可多选）
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {REVIEW_TAGS.map((tag) => {
                          const selected = form.tags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleTag(memberId, tag)}
                              className={cn(
                                'chip',
                                selected ? 'chip-active' : 'chip-inactive'
                              )}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 文字评语 */}
                    <div className="mb-5">
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        文字评语
                      </label>
                      <textarea
                        rows={3}
                        placeholder="说点什么吧..."
                        value={form.comment}
                        onChange={(e) =>
                          updateForm(memberId, { comment: e.target.value })
                        }
                        className="input-base resize-none"
                      />
                    </div>

                    {/* 提交按钮 */}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSubmit(memberId)}
                        disabled={form.rating === 0}
                        className={cn(
                          'btn-primary',
                          form.rating === 0 &&
                            'opacity-50 cursor-not-allowed'
                        )}
                      >
                        {isEditing ? '保存修改' : '提交评价'}
                      </button>
                    </div>
                  </div>
                );
              }

              // 已评价展示
              return (
                <div key={memberId} className="card p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                    <div className="flex items-center gap-4">
                      <UserAvatar
                        userId={memberId}
                        size="lg"
                        showRating
                        showName
                      />
                      <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-medium">
                        <CheckCircle2 className="h-4 w-4" />
                        已评价
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingMemberId(memberId)}
                      className="btn-secondary text-sm shrink-0 inline-flex items-center gap-1.5"
                    >
                      <Edit3 className="h-4 w-4" />
                      编辑评价
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <span className="text-xs text-slate-500 block mb-1">
                        评分
                      </span>
                      <StarRating
                        rating={existingReview!.rating}
                        showValue
                        size="md"
                      />
                    </div>

                    {existingReview!.tags.length > 0 && (
                      <div>
                        <span className="text-xs text-slate-500 block mb-2">
                          标签
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {existingReview!.tags.map((tag) => (
                            <span
                              key={tag}
                              className="chip chip-active text-xs px-2.5 py-1"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {existingReview!.comment && (
                      <div>
                        <span className="text-xs text-slate-500 block mb-1">
                          评语
                        </span>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {existingReview!.comment}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 全部完成提示 */}
        {allEvaluated && otherMembers.length > 0 && (
          <div className="mt-8 card p-6 text-center border-2 border-emerald-500/30 bg-emerald-500/5">
            <div className="text-4xl mb-3">🎉</div>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              评价完成！感谢你的反馈
            </h2>
            <p className="text-slate-400 text-sm mb-5 max-w-md mx-auto">
              你已经完成了对所有队友的评价，希望这次合作愉快，下次继续组队！
            </p>
            <button
              type="button"
              onClick={() => navigate(`/team/${team.id}`)}
              className="btn-primary"
            >
              回到小队空间
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
