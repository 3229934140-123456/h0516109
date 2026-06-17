import { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MapPin, Calendar, Users, Check, X, ArrowRight, MessageSquare, UserPlus, Share2, Copy, CheckCircle2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import SceneBadge from '@/components/SceneBadge';
import SkillTag from '@/components/SkillTag';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import ProgressRing from '@/components/ProgressRing';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { daysUntil, relativeTime, formatDate, calcMatchScore, cn, getPositiveRateLevel, getApplicantRateHint, sceneColor } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { SCENE_META } from '../../shared/types';
import type { RecruitPost, User, Application } from '../../shared/types';

const STATUS_CONFIG: Record<RecruitPost['status'], { label: string; className: string }> = {
  recruiting: { label: '招募中', className: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300' },
  forming: { label: '组队中', className: 'bg-amber-500/15 border-amber-400/40 text-amber-300' },
  active: { label: '进行中', className: 'bg-sky-500/15 border-sky-400/40 text-sky-300' },
  completed: { label: '已完成', className: 'bg-slate-500/15 border-slate-400/40 text-slate-300' },
};

export default function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUserId = useAppStore((s) => s.currentUserId);
  const posts = useAppStore((s) => s.posts);
  const users = useAppStore((s) => s.users);
  const applications = useAppStore((s) => s.applications);
  const teams = useAppStore((s) => s.teams);
  const applyToPost = useAppStore((s) => s.applyToPost);
  const reviewApplication = useAppStore((s) => s.reviewApplication);
  const createTeamFromPost = useAppStore((s) => s.createTeamFromPost);

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyIntro, setApplyIntro] = useState('');
  const [showTeamHint, setShowTeamHint] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [invitedIds, setInvitedIds] = useState<string[]>([]);

  const post = useMemo(() => (id ? posts.find((p) => p.id === id) : undefined), [posts, id]);
  const author = useMemo(() => (post ? users.find((u) => u.id === post.authorId) : undefined), [users, post]);
  const currentUser = useMemo(() => users.find((u) => u.id === currentUserId), [users, currentUserId]);
  const isAuthor = currentUserId === post?.authorId;

  const postApplications = useMemo(() => {
    if (!post) return [];
    return applications
      .filter((a) => a.postId === post.id)
      .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
  }, [applications, post]);
  const pendingApplications = useMemo(() => postApplications.filter((a) => a.status === 'pending'), [postApplications]);
  const acceptedApplications = useMemo(() => postApplications.filter((a) => a.status === 'accepted'), [postApplications]);

  const recommendedUsers = useMemo(() => {
    if (!post || !currentUser) return [];
    const appliedUserIds = postApplications.map((a) => a.applicantId);
    const existingMemberIds = [post.authorId, ...acceptedApplications.map((a) => a.applicantId)];
    const excludedIds = [...appliedUserIds, ...existingMemberIds];

    return users
      .filter((u) => !excludedIds.includes(u.id) && u.id !== currentUser.id)
      .map((u) => ({
        user: u,
        matchScore: calcMatchScore(u.skills, post.skillsRequired),
        compositeScore: calcMatchScore(u.skills, post.skillsRequired) * 0.6 + u.positiveRate * 0.4,
      }))
      .filter((item) => item.matchScore >= 30 || item.user.positiveRate >= 80)
      .sort((a, b) => b.compositeScore - a.compositeScore)
      .slice(0, 4);
  }, [users, post, postApplications, acceptedApplications, currentUser]);

  function generateRecommendReason(targetUser: typeof recommendedUsers[0]) {
    const skillMatch = targetUser.matchScore;
    const rate = targetUser.user.positiveRate;
    const skillText = skillMatch >= 60
      ? `技能匹配度高达 ${skillMatch}%，能快速上手`
      : `技能匹配度 ${skillMatch}%，有相关经验`;
    const rateText = rate >= 90
      ? `，好评率 ${rate}%，队友评价优秀`
      : rate >= 70
      ? `，好评率 ${rate}%，口碑良好`
      : '';
    return `推荐${targetUser.user.nickname} 可能是个不错的队友：${skillText}${rateText}，可以考虑邀请他/她申请我们的「${post?.title}」项目！`;
  }

  function handleCopyReason(item: typeof recommendedUsers[0]) {
    const reason = generateRecommendReason(item);
    navigator.clipboard?.writeText(reason);
    setCopiedId(item.user.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function handleInvite(item: typeof recommendedUsers[0]) {
    setInvitedIds(prev => [...prev, item.user.id]);
    setTimeout(() => {
      setInvitedIds(prev => prev.filter(id => id !== item.user.id));
    }, 3000);
  }

  const myApplication = useMemo(() => {
    if (!post) return undefined;
    return applications
      .filter((a) => a.applicantId === currentUserId && a.postId === post.id)
      .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())[0];
  }, [applications, currentUserId, post]);

  const team = useMemo(() => {
    if (!post) return undefined;
    return teams
      .filter((t) => t.memberIds.includes(currentUserId) && t.postId === post.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  }, [teams, currentUserId, post]);

  const sceneMeta = post ? SCENE_META[post.scene] : null;
  const deadlineInfo = post ? daysUntil(post.deadline) : null;
  const currentMemberCount = 1 + acceptedApplications.length;
  const matchScore = currentUser && post ? calcMatchScore(currentUser.skills, post.skillsRequired) : 0;

  if (!post || !author || !sceneMeta || !deadlineInfo) {
    return (
      <div className="min-h-screen bg-bg text-slate-100">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 py-16">
          <EmptyState
            icon="📭"
            title="帖子不存在"
            description="该招募帖可能已被删除或链接无效"
            action={{ label: '返回首页', onClick: () => navigate('/') }}
          />
        </div>
      </div>
    );
  }

  const handleApplySubmit = () => {
    if (!applyIntro.trim()) return;
    applyToPost(post.id, applyIntro.trim());
    setShowApplyModal(false);
    setApplyIntro('');
  };

  const handleReview = (appId: string, accept: boolean) => {
    const hadTeamBefore = !!team;
    const currentAcceptedCount = acceptedApplications.length;
    reviewApplication(appId, accept);
    if (accept) {
      if (!hadTeamBefore && currentAcceptedCount === 0) {
        setTimeout(() => {
          const newTeam = createTeamFromPost(post.id);
          if (newTeam) {
            setShowTeamHint(true);
            setTimeout(() => {
              setShowTeamHint(false);
              navigate(`/team/${newTeam.id}`);
            }, 2500);
          }
        }, 500);
      } else if (hadTeamBefore) {
        setShowTeamHint(true);
        setTimeout(() => setShowTeamHint(false), 2500);
      }
    }
  };

  const handleCreateTeam = () => {
    const newTeam = createTeamFromPost(post.id);
    if (newTeam) {
      navigate(`/team/${newTeam.id}`);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-slate-100">
      <Navbar />

      {showTeamHint && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-fade-in-up">
          <div className="card px-5 py-3 flex items-center gap-3 border-emerald-400/40 bg-emerald-500/10">
            <span className="text-xl">🎉</span>
            <div>
              <p className="text-sm font-medium text-emerald-300">小队已创建成功！</p>
              <p className="text-xs text-slate-400">可进入小队空间开始协作</p>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* 头部卡片 */}
        <div className="card p-8 mb-6 overflow-hidden relative">
          <div className={cn('absolute inset-0 bg-gradient-to-br opacity-20', sceneMeta.gradient)} />
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-transparent" />

          <div className="relative">
            <div className="flex flex-wrap items-center gap-3">
              <SceneBadge scene={post.scene} size="lg" />
              <span className={cn('inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold border', STATUS_CONFIG[post.status].className)}>
                {STATUS_CONFIG[post.status].label}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-bg-card/60 border border-bg-border text-sm text-slate-300">
                <MapPin size={14} className="text-slate-400" />
                {post.city}
              </span>
            </div>

            <h1 className="font-display text-3xl md:text-4xl font-bold text-white mt-6 leading-tight">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 mt-5">
              <UserAvatar userId={author.id} size="md" showRating showName />
              <span className="text-sm text-slate-400 inline-flex items-center gap-1">
                <Calendar size={14} />
                发布于 {relativeTime(post.createdAt)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-sm font-medium text-slate-300 inline-flex items-center gap-1.5">
                    <Users size={15} className="text-brand-400" />
                    招募进度
                  </span>
                  <span className="text-sm text-slate-400">
                    已招募 <span className="font-semibold text-white">{currentMemberCount}</span> / {post.maxMembers} 人
                  </span>
                </div>
                <div className="h-3 bg-bg rounded-full overflow-hidden border border-bg-border">
                  <div
                    className={cn('h-full bg-gradient-to-r transition-all duration-500', sceneMeta.gradient)}
                    style={{ width: `${Math.min((currentMemberCount / post.maxMembers) * 100, 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-sm font-medium text-slate-300 inline-flex items-center gap-1.5">
                    <Calendar size={15} className={cn(deadlineInfo.urgent ? 'text-red-400' : 'text-slate-400')} />
                    截止时间
                  </span>
                  <span className={cn(
                    'text-sm font-semibold',
                    deadlineInfo.urgent ? 'text-red-400' : 'text-slate-300'
                  )}>
                    {deadlineInfo.label} · {formatDate(post.deadline)}
                  </span>
                </div>
                <div className="h-3 bg-bg rounded-full overflow-hidden border border-bg-border">
                  <div
                    className={cn(
                      'h-full transition-all duration-500',
                      deadlineInfo.urgent
                        ? 'bg-gradient-to-r from-red-500 to-orange-400'
                        : 'bg-gradient-to-r from-slate-500 to-slate-400'
                    )}
                    style={{ width: `${Math.max(100 - (deadlineInfo.days / 30) * 100, 5)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-8">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-slate-300">技能要求</span>
                {currentUser && (
                  <span className="text-xs text-slate-400">
                    匹配度 <span className={cn('font-semibold', matchScore >= 60 ? 'text-emerald-400' : matchScore >= 30 ? 'text-amber-400' : 'text-slate-300')}>{matchScore}%</span>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {post.skillsRequired.map((skill) => {
                  const matched = currentUser?.skills.includes(skill) ?? false;
                  return (
                    <SkillTag key={skill} name={skill} matched={matched} size="md" />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 主体两栏 */}
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
          {/* 左栏 70% */}
          <div className="lg:col-span-7 space-y-6">
            <div className="card p-6">
              <h2 className="font-display text-xl font-bold text-white mb-4">📝 项目介绍</h2>
              <div className="whitespace-pre-line text-slate-300 leading-8 space-y-2">
                {post.description}
              </div>
            </div>

            {isAuthor && (
              <div className="card p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-display text-xl font-bold text-white">
                    📋 申请管理 <span className="text-sm font-normal text-slate-400">（{pendingApplications.length} 待审核）</span>
                  </h2>
                  {team && (
                    <button
                      onClick={() => navigate(`/team/${team.id}`)}
                      className="btn-primary text-sm"
                    >
                      进入小队空间
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>

                {postApplications.length === 0 ? (
                  <EmptyState
                    icon="📭"
                    title="暂无申请"
                    description="等待小伙伴们申请加入吧～"
                  />
                ) : (
                  <div className="space-y-4">
                    {postApplications.map((app) => (
                      <ApplicationCard
                        key={app.id}
                        application={app}
                        postSkills={post.skillsRequired}
                        onAccept={() => handleReview(app.id, true)}
                        onReject={() => handleReview(app.id, false)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 右栏 30% */}
          <div className="lg:col-span-3 space-y-6">
            {/* 朋友推荐 */}
            {recommendedUsers.length > 0 && (
              <div className="card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <Share2 size={18} className="text-brand-400" />
                    👥 推荐队友
                  </h3>
                  <span className="text-[11px] text-slate-500">基于技能匹配</span>
                </div>

                <div className="space-y-3">
                  {recommendedUsers.map((item) => {
                    const rateLevel = getPositiveRateLevel(item.user.positiveRate);
                    const isInvited = invitedIds.includes(item.user.id);
                    const isCopied = copiedId === item.user.id;

                    return (
                      <div
                        key={item.user.id}
                        className="rounded-xl p-3 border border-bg-border bg-bg-card/40 hover:border-brand-400/40 transition-all"
                      >
                        <div className="flex items-start gap-3">
                          <UserAvatar userId={item.user.id} size="sm" showRating />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-medium text-white truncate">{item.user.nickname}</span>
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-brand-500/10 text-brand-400 text-[10px] font-medium">
                                匹配 {item.matchScore}%
                              </span>
                              <span className={cn(
                                'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border',
                                rateLevel.bgClass,
                                rateLevel.borderClass,
                                rateLevel.textClass
                              )}>
                                {rateLevel.icon} {item.user.positiveRate}%
                              </span>
                            </div>

                            {item.user.skills.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {item.user.skills.slice(0, 3).map((skill) => (
                                  <SkillTag
                                    key={skill}
                                    name={skill}
                                    matched={post?.skillsRequired.includes(skill)}
                                    size="sm"
                                  />
                                ))}
                              </div>
                            )}

                            <div className="flex items-center gap-1.5 mt-3">
                              <button
                                onClick={() => handleInvite(item)}
                                disabled={isInvited}
                                className={cn(
                                  'flex-1 flex items-center justify-center gap-1 h-7 rounded-lg text-xs font-medium transition-all',
                                  isInvited
                                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                                    : 'bg-brand-500/10 text-brand-300 border border-brand-400/30 hover:bg-brand-500/15'
                                )}
                              >
                                {isInvited ? (
                                  <><CheckCircle2 size={12} /> 已邀请</>
                                ) : (
                                  <><UserPlus size={12} /> 一键邀请</>
                                )}
                              </button>
                              <button
                                onClick={() => handleCopyReason(item)}
                                className={cn(
                                  'h-7 px-2.5 rounded-lg text-xs font-medium border border-bg-border transition-all flex items-center gap-1',
                                  isCopied
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-400/30'
                                    : 'text-slate-400 hover:text-slate-200 hover:border-slate-500'
                                )}
                                title="复制推荐理由"
                              >
                                {isCopied ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                                {isCopied ? '已复制' : ''}
                              </button>
                              <button
                                onClick={() => navigate(`/profile/${item.user.id}`)}
                                className="h-7 px-2.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 border border-bg-border hover:border-slate-500 transition-all"
                              >
                                资料
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="text-[11px] text-slate-500 mt-4 leading-relaxed">
                  💡 点击「一键邀请」可发送邀请通知，「复制」可复制推荐理由发送给朋友
                </p>
              </div>
            )}

            <div className="card p-6">
              {isAuthor ? (
                team ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-2xl">🚀</span>
                      <h3 className="font-display text-lg font-bold text-white">小队已创建</h3>
                    </div>
                    <p className="text-sm text-slate-400 mb-4">
                      进入小队空间，开始与队员协作吧
                    </p>
                    <button
                      onClick={() => navigate(`/team/${team.id}`)}
                      className="btn-primary w-full"
                    >
                      进入小队空间
                      <ArrowRight size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-2xl">⚡</span>
                      <h3 className="font-display text-lg font-bold text-white">开始组队</h3>
                    </div>
                    <p className="text-sm text-slate-400 mb-4">
                      {acceptedApplications.length > 0
                        ? `已有 ${acceptedApplications.length} 人通过申请，创建小队开始协作`
                        : '接受申请后可创建小队空间'}
                    </p>
                    <button
                      onClick={handleCreateTeam}
                      disabled={acceptedApplications.length === 0}
                      className="btn-primary w-full"
                    >
                      开始组队
                    </button>
                  </div>
                )
              ) : myApplication ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">📨</span>
                    <h3 className="font-display text-lg font-bold text-white">我的申请</h3>
                  </div>
                  <div className={cn(
                    'rounded-xl p-4 border',
                    myApplication.status === 'pending' && 'bg-amber-500/10 border-amber-400/30',
                    myApplication.status === 'accepted' && 'bg-emerald-500/10 border-emerald-400/30',
                    myApplication.status === 'rejected' && 'bg-red-500/10 border-red-400/30'
                  )}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={cn(
                        'inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold',
                        myApplication.status === 'pending' && 'bg-amber-500/20 text-amber-300',
                        myApplication.status === 'accepted' && 'bg-emerald-500/20 text-emerald-300',
                        myApplication.status === 'rejected' && 'bg-red-500/20 text-red-300'
                      )}>
                        {myApplication.status === 'pending' && '⏳'}
                        {myApplication.status === 'accepted' && '✓'}
                        {myApplication.status === 'rejected' && '✗'}
                      </span>
                      <span className={cn(
                        'font-semibold text-sm',
                        myApplication.status === 'pending' && 'text-amber-300',
                        myApplication.status === 'accepted' && 'text-emerald-300',
                        myApplication.status === 'rejected' && 'text-red-300'
                      )}>
                        {myApplication.status === 'pending' && '审核中'}
                        {myApplication.status === 'accepted' && '已通过'}
                        {myApplication.status === 'rejected' && '已拒绝'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      申请时间：{formatDate(myApplication.appliedAt)}
                    </p>
                  </div>
                  {myApplication.status === 'accepted' && team && (
                    <button
                      onClick={() => navigate(`/team/${team.id}`)}
                      className="btn-primary w-full"
                    >
                      进入小队空间
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">💡</span>
                    <h3 className="font-display text-lg font-bold text-white">申请加入</h3>
                  </div>
                  <p className="text-sm text-slate-400 mb-4">
                    你与该项目的技能匹配度为 <span className={cn('font-semibold', matchScore >= 60 ? 'text-emerald-400' : 'text-amber-400')}>{matchScore}%</span>
                  </p>
                  <button
                    onClick={() => setShowApplyModal(true)}
                    disabled={post.status === 'completed'}
                    className="btn-primary w-full"
                  >
                    <MessageSquare size={16} />
                    申请加入
                  </button>
                </div>
              )}
            </div>

            <div className="card p-6">
              <h3 className="font-display text-lg font-bold text-white mb-5 flex items-center gap-2">
                <span>👤</span> 发起人信息
              </h3>
              <div className="flex flex-col items-center text-center">
                <UserAvatar userId={author.id} size="xl" showRating showRing />
                <div className="mt-4">
                  <p className="font-semibold text-white text-lg">{author.nickname}</p>
                  <p className="text-sm text-slate-400 inline-flex items-center gap-1 mt-1">
                    <MapPin size={12} />
                    {author.city}
                  </p>
                </div>

                {author.bio && (
                  <p className="mt-4 text-sm text-slate-300 leading-relaxed">{author.bio}</p>
                )}

                <div className="grid grid-cols-2 gap-4 w-full mt-6 pt-6 border-t border-bg-border">
                  <div className="text-center">
                    <StarRating rating={author.rating} showValue size="sm" />
                    <p className="text-xs text-slate-500 mt-1">综合评分</p>
                  </div>
                  <div className="text-center">
                    <ProgressRing value={author.positiveRate} size={56} strokeWidth={5} label="好评率" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full mt-4 pt-4 border-t border-bg-border">
                  <div>
                    <p className="text-xl font-bold text-white">{author.completedProjects}</p>
                    <p className="text-xs text-slate-500 mt-0.5">已完成项目</p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-white">{author.totalProjects}</p>
                    <p className="text-xs text-slate-500 mt-0.5">总参与项目</p>
                  </div>
                </div>

                {author.skills.length > 0 && (
                  <div className="w-full mt-6 pt-6 border-t border-bg-border">
                    <p className="text-xs font-medium text-slate-400 mb-3 text-left">个人技能</p>
                    <div className="flex flex-wrap gap-1.5 justify-start">
                      {author.skills.map((skill) => (
                        <SkillTag key={skill} name={skill} size="sm" />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={showApplyModal}
        onClose={() => setShowApplyModal(false)}
        title="申请加入小队"
        size="md"
        footer={
          <>
            <button
              onClick={() => setShowApplyModal(false)}
              className="btn-secondary text-sm"
            >
              取消
            </button>
            <button
              onClick={handleApplySubmit}
              disabled={!applyIntro.trim()}
              className="btn-primary text-sm"
            >
              提交申请
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <p className="text-sm text-slate-300 mb-3">
              向 <span className="font-semibold text-white">{author.nickname}</span> 介绍一下你自己吧～
            </p>
            <textarea
              value={applyIntro}
              onChange={(e) => setApplyIntro(e.target.value.slice(0, 200))}
              placeholder="例如：我有3年相关经验，擅长React开发，时间充裕，希望能和大家一起完成这个项目..."
              className="input-base min-h-[140px] resize-none"
            />
            <div className="flex justify-between mt-2">
              <span className="text-xs text-slate-500">建议真诚介绍自己的优势和可投入时间</span>
              <span className={cn('text-xs tabular-nums', applyIntro.length >= 180 ? 'text-amber-400' : 'text-slate-500')}>
                {applyIntro.length}/200
              </span>
            </div>
          </div>

          {currentUser && currentUser.skills.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-400 mb-2">你的技能将一并展示</p>
              <div className="flex flex-wrap gap-1.5">
                {currentUser.skills.map((skill) => (
                  <SkillTag
                    key={skill}
                    name={skill}
                    matched={post.skillsRequired.includes(skill)}
                    size="sm"
                  />
                ))}
              </div>
            </div>
          )}

          {currentUser && (
            <div
              className={cn(
                'rounded-xl p-4 border text-sm',
                getApplicantRateHint(currentUser.positiveRate).type === 'success' && 'bg-emerald-500/10 border-emerald-400/30',
                getApplicantRateHint(currentUser.positiveRate).type === 'info' && 'bg-sky-500/10 border-sky-400/30',
                getApplicantRateHint(currentUser.positiveRate).type === 'warn' && 'bg-amber-500/10 border-amber-400/30',
                getApplicantRateHint(currentUser.positiveRate).type === 'danger' && 'bg-red-500/10 border-red-400/30'
              )}
            >
              <p
                className={cn(
                  'font-medium leading-relaxed',
                  getApplicantRateHint(currentUser.positiveRate).type === 'success' && 'text-emerald-300',
                  getApplicantRateHint(currentUser.positiveRate).type === 'info' && 'text-sky-300',
                  getApplicantRateHint(currentUser.positiveRate).type === 'warn' && 'text-amber-300',
                  getApplicantRateHint(currentUser.positiveRate).type === 'danger' && 'text-red-300'
                )}
              >
                {getApplicantRateHint(currentUser.positiveRate).message}
              </p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

interface ApplicationCardProps {
  application: Application;
  postSkills: string[];
  onAccept: () => void;
  onReject: () => void;
}

function ApplicationCard({ application, postSkills, onAccept, onReject }: ApplicationCardProps) {
  const users = useAppStore((s) => s.users);
  const applicant = useMemo(() => users.find((u) => u.id === application.applicantId), [users, application.applicantId]);

  const isPending = application.status === 'pending';
  const matchScore = applicant ? calcMatchScore(applicant.skills, postSkills) : 0;
  const rateLevel = applicant ? getPositiveRateLevel(applicant.positiveRate) : null;

  if (!applicant) return null;

  return (
    <div className={cn(
      'card p-4 border transition-all',
      !isPending && application.status === 'accepted' && 'border-emerald-400/30 bg-emerald-500/[0.02]',
      !isPending && application.status === 'rejected' && 'border-red-400/20 bg-red-500/[0.02] opacity-70',
      isPending && rateLevel?.level === 'excellent' && 'border-emerald-400/40 bg-emerald-500/[0.02] shadow-[0_0_20px_rgba(16,185,129,0.15)]',
      isPending && rateLevel?.level === 'danger' && 'border-red-400/30 bg-red-500/[0.02]'
    )}>
      <div className="flex gap-4">
        <div className="shrink-0">
          <UserAvatar userId={applicant.id} size="md" showRating showName />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              {!isPending && (
                <span className={cn(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold',
                  application.status === 'accepted' && 'bg-emerald-500/15 text-emerald-300',
                  application.status === 'rejected' && 'bg-red-500/15 text-red-300'
                )}>
                  {application.status === 'accepted' && '✓ 已接受'}
                  {application.status === 'rejected' && '✗ 已拒绝'}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-300 text-xs">
                匹配度 {matchScore}%
              </span>
              {rateLevel && (
                <span className={cn(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border',
                  rateLevel.bgClass,
                  rateLevel.borderClass,
                  rateLevel.textClass,
                  rateLevel.level === 'excellent' && 'shadow-glowSoft'
                )}>
                  {rateLevel.icon} {rateLevel.label} {applicant.positiveRate}%
                </span>
              )}
            </div>

            {isPending && (
              <div className="flex gap-2 shrink-0">
                <button onClick={onAccept} className={cn(
                  'btn-success text-xs px-3 py-1.5',
                  rateLevel?.level === 'excellent' && 'shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                )}>
                  <Check size={14} />
                  接受
                </button>
                <button onClick={onReject} className="btn-danger text-xs px-3 py-1.5">
                  <X size={14} />
                  拒绝
                </button>
              </div>
            )}
          </div>

          {isPending && rateLevel && (rateLevel.level === 'excellent' || rateLevel.level === 'danger') && (
            <div className={cn(
              'mt-3 rounded-lg p-3 text-xs leading-relaxed',
              rateLevel.level === 'excellent' && 'bg-emerald-500/10 text-emerald-300 border border-emerald-400/20',
              rateLevel.level === 'danger' && 'bg-red-500/10 text-red-300 border border-red-400/20'
            )}>
              {rateLevel.level === 'excellent' && (
                <p>💡 <strong>系统建议：</strong>该用户好评率达 {applicant.positiveRate}%，历史评价优秀，是优先考虑的人选。</p>
              )}
              {rateLevel.level === 'danger' && (
                <p>⚠️ <strong>请注意：</strong>该用户好评率仅 {applicant.positiveRate}%，历史评价较差，建议谨慎评估后再决定。</p>
              )}
            </div>
          )}

          <p className="mt-3 text-sm text-slate-300 leading-relaxed whitespace-pre-line">
            {application.introduction}
          </p>

          {applicant.skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {applicant.skills.map((skill) => (
                <SkillTag
                  key={skill}
                  name={skill}
                  matched={postSkills.includes(skill)}
                  size="sm"
                />
              ))}
            </div>
          )}

          <div className="flex items-center justify-between mt-3">
            <p className="text-xs text-slate-500">
              申请于 {formatDate(application.appliedAt)}
            </p>
            <Link
              to={`/profile/${applicant.id}`}
              className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              查看完整资料 →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
