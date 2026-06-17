import { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  Award,
  MessageSquareHeart,
  User as UserIcon,
  FileText,
  Send,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Star,
  ThumbsUp,
  Target,
  AlertTriangle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import SceneBadge from '../components/SceneBadge';
import SkillTag from '../components/SkillTag';
import UserAvatar from '../components/UserAvatar';
import StarRating from '../components/StarRating';
import ProgressRing from '../components/ProgressRing';
import EmptyState from '../components/EmptyState';
import PostCard from '../components/PostCard';
import { useAppStore } from '../store/useAppStore';
import { cn, formatDate, relativeTime, getPositiveRateLevel } from '../lib/utils';
import { SCENE_META, REVIEW_TAGS, type ProjectHistory } from '../../shared/types';

const CITY_GRADIENTS: Record<string, string> = {
  '北京': 'from-rose-600 via-red-500 to-orange-400',
  '上海': 'from-cyan-600 via-sky-500 to-blue-400',
  '广州': 'from-emerald-600 via-green-500 to-teal-400',
  '深圳': 'from-indigo-600 via-violet-500 to-purple-400',
  '杭州': 'from-pink-600 via-rose-500 to-red-400',
  '成都': 'from-amber-600 via-orange-500 to-red-400',
  '武汉': 'from-sky-600 via-cyan-500 to-teal-400',
  '南京': 'from-fuchsia-600 via-pink-500 to-rose-400',
  '西安': 'from-yellow-600 via-amber-500 to-orange-400',
  '重庆': 'from-lime-600 via-emerald-500 to-green-400',
  '远程/线上': 'from-slate-600 via-slate-500 to-slate-400',
};

const TABS = [
  { key: 'history', label: '📝 项目履历' },
  { key: 'reviews', label: '⭐ 收到的评价' },
  { key: 'posts', label: '📢 我发布的' },
  { key: 'applications', label: '🙋 我申请的' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export default function ProfilePage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const currentUserId = useAppStore((s) => s.currentUserId);
  const users = useAppStore((s) => s.users);
  const posts = useAppStore((s) => s.posts);
  const applications = useAppStore((s) => s.applications);
  const reviews = useAppStore((s) => s.reviews);
  const teams = useAppStore((s) => s.teams);

  const profileId = id || currentUserId;
  const user = useMemo(() => users.find((u) => u.id === profileId), [users, profileId]);
  const [activeTab, setActiveTab] = useState<TabKey>('history');
  const [showCreditDetails, setShowCreditDetails] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen bg-bg text-slate-100">
        <Navbar />
        <div className="max-w-5xl mx-auto px-4 py-8">
          <EmptyState
            icon={UserIcon}
            title="用户不存在"
            description="该用户可能已注销或链接无效"
            action={{ label: '返回首页', onClick: () => navigate('/') }}
          />
        </div>
      </div>
    );
  }

  const userPosts = useMemo(() => posts.filter((p) => p.authorId === user.id), [posts, user.id]);
  const userApplications = useMemo(() => {
    return applications
      .filter((a) => a.applicantId === user.id)
      .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
  }, [applications, user.id]);
  const userReviews = useMemo(() => {
    return reviews
      .filter((r) => r.toUserId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [reviews, user.id]);

  const rateLevel = user ? getPositiveRateLevel(user.positiveRate) : null;
  const recentReviews = useMemo(() => userReviews.slice(0, 3), [userReviews]);
  const positiveCount = useMemo(
    () => userReviews.filter((r) => r.rating >= 4).length,
    [userReviews]
  );
  const isOwnProfile = currentUserId === profileId;
  const history = useMemo(() => {
    const myTeams = teams.filter((t) => t.memberIds.includes(user.id));
    const historyItems: ProjectHistory[] = [];

    for (const team of myTeams) {
      const post = posts.find((p) => p.id === team.postId);
      if (!post) continue;
      historyItems.push({
        id: team.id,
        postId: post.id,
        title: post.title,
        scene: post.scene,
        role: team.leaderId === user.id ? 'leader' : 'member',
        status: team.status === 'completed' ? 'completed' : 'active',
        startDate: team.createdAt,
        endDate: team.completedAt,
      });
    }

    const myPosts = posts.filter((p) => p.authorId === user.id && !myTeams.some((t) => t.postId === p.id));
    for (const post of myPosts) {
      historyItems.push({
        id: `post_${post.id}`,
        postId: post.id,
        title: post.title,
        scene: post.scene,
        role: 'leader',
        status: post.status === 'completed' ? 'completed' : 'active',
        startDate: post.createdAt,
      });
    }

    const joinedPostIds = applications
      .filter((a) => a.applicantId === user.id && a.status === 'accepted')
      .map((a) => a.postId);
    for (const pid of joinedPostIds) {
      if (historyItems.some((h) => h.postId === pid)) continue;
      const post = posts.find((p) => p.id === pid);
      if (!post) continue;
      historyItems.push({
        id: `app_${pid}`,
        postId: pid,
        title: post.title,
        scene: post.scene,
        role: 'member',
        status: post.status === 'completed' ? 'completed' : 'active',
        startDate: post.createdAt,
      });
    }

    return historyItems.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  }, [teams, posts, applications, user.id]);

  const gradient = CITY_GRADIENTS[user.city] || 'from-slate-600 via-slate-500 to-slate-400';

  return (
    <div className="min-h-screen bg-bg text-slate-100">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* 顶部资料卡 */}
        <div className="card overflow-hidden relative">
          <div className={cn('h-32 bg-gradient-to-br', gradient)} />

          <div className="absolute -bottom-12 left-6 z-10">
            <div className="rounded-full p-1 bg-bg-card border-4 border-white/10 ring-2 ring-white/20">
              <UserAvatar userId={user.id} size="xl" />
            </div>
          </div>

          <div className="relative pt-16 px-6 pb-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              {/* 左侧 */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-2xl font-bold text-white">
                    {user.nickname}
                  </h1>
                  <span className="inline-flex items-center gap-1 text-sm text-slate-400">
                    <MapPin className="h-4 w-4" />
                    {user.city}
                  </span>
                </div>
                {user.bio && (
                  <p className="text-slate-400 mt-1 max-w-xl leading-relaxed">
                    {user.bio}
                  </p>
                )}
                {user.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {user.skills.map((skill) => (
                      <SkillTag key={skill} name={skill} size="sm" />
                    ))}
                  </div>
                )}
              </div>

              {/* 右侧 Stats */}
              <div className="grid grid-cols-3 gap-6 shrink-0">
                <div className="flex flex-col items-center text-center">
                  <ProgressRing value={user.positiveRate} size={84} />
                  <span className="text-xs text-slate-400 mt-2">好评率</span>
                </div>
                <div className="flex flex-col items-center justify-center text-center">
                  <StarRating rating={user.rating} showValue size="lg" />
                  <span className="text-xs text-slate-400 mt-2">
                    {user.ratingCount} 人评价
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center text-center">
                  <span className="font-display text-3xl font-bold bg-brand-gradient bg-clip-text text-transparent">
                    {user.totalProjects}
                  </span>
                  <span className="text-xs text-slate-400 mt-1">参与项目</span>
                  <span className="text-[11px] text-slate-500">
                    已完成 {user.completedProjects}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 可信度详情展开区 */}
        <div className="card mt-5 overflow-hidden">
          <button
            onClick={() => setShowCreditDetails(!showCreditDetails)}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-bg-hover/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-9 h-9 rounded-lg flex items-center justify-center',
                rateLevel?.bgClass || 'bg-slate-500/10'
              )}>
                <ShieldCheck size={18} className={rateLevel?.textClass || 'text-slate-400'} />
              </div>
              <div className="text-left">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  🛡️ 可信度详情
                  {rateLevel && (
                    <span className={cn(
                      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border',
                      rateLevel.bgClass,
                      rateLevel.borderClass,
                      rateLevel.textClass
                    )}>
                      {rateLevel.icon} {rateLevel.label}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  好评率、评分、项目履历和近期评价综合展示
                </p>
              </div>
            </div>
            {showCreditDetails ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
          </button>

          {showCreditDetails && (
            <div className="px-6 pb-6 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* 好评率分析 */}
                <div className={cn('rounded-xl p-5 border', rateLevel?.bgClass, rateLevel?.borderClass)}>
                  <div className="flex items-center gap-2 mb-4">
                    <ThumbsUp size={16} className={rateLevel?.textClass || 'text-slate-400'} />
                    <h4 className="font-semibold text-white">好评率分析</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">总评价数</span>
                      <span className="font-semibold text-white">{user.ratingCount} 人</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">好评数（≥4星）</span>
                      <span className="font-semibold text-emerald-400">{positiveCount} 人</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">需改进评价（{'<'}4星）</span>
                      <span className="font-semibold text-amber-400">{user.ratingCount - positiveCount} 人</span>
                    </div>
                    <div className="h-2 bg-bg rounded-full overflow-hidden mt-2">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500"
                        style={{ width: `${user.positiveRate}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      {isOwnProfile
                        ? `你的好评率超过了 ${Math.max(0, user.positiveRate - 50)}% 的用户，请继续保持！`
                        : `该用户好评率 ${user.positiveRate}%，${user.positiveRate >= 80 ? '历史评价优秀，值得信赖' : user.positiveRate >= 60 ? '评价尚可，建议进一步了解' : '评价一般，建议谨慎合作'}`}
                    </p>
                  </div>
                </div>

                {/* 项目履历 */}
                <div className="rounded-xl p-5 border border-bg-border bg-bg-card/50">
                  <div className="flex items-center gap-2 mb-4">
                    <Target size={16} className="text-brand-400" />
                    <h4 className="font-semibold text-white">项目履历</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">总参与项目</span>
                      <span className="font-semibold text-white">{user.totalProjects} 个</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">已完成项目</span>
                      <span className="font-semibold text-emerald-400">{user.completedProjects} 个</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">进行中项目</span>
                      <span className="font-semibold text-sky-400">{user.totalProjects - user.completedProjects} 个</span>
                    </div>
                    <div className="h-2 bg-bg rounded-full overflow-hidden mt-2">
                      <div
                        className="h-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all duration-500"
                        style={{ width: `${user.totalProjects ? (user.completedProjects / user.totalProjects) * 100 : 0}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      项目完成率 {user.totalProjects ? Math.round((user.completedProjects / user.totalProjects) * 100) : 0}%
                      {user.completedProjects >= 5 && ' · 经验丰富的活跃用户'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 近期评价 */}
              {recentReviews.length > 0 && (
                <div className="mt-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Star size={16} className="text-amber-400" />
                    <h4 className="font-semibold text-white">最近收到的评价</h4>
                  </div>
                  <div className="space-y-3">
                    {recentReviews.map((review) => {
                      const fromUser = users.find((u) => u.id === review.fromUserId);
                      const team = teams.find((t) => t.id === review.teamId);
                      const post = team ? posts.find((p) => p.id === team.postId) : null;
                      return (
                        <div key={review.id} className="rounded-xl p-4 border border-bg-border bg-bg-card/30">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <UserAvatar userId={review.fromUserId} size="xs" />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-white truncate">{fromUser?.nickname || '匿名'}</p>
                                <p className="text-[11px] text-slate-500">
                                  {post ? `在「${post.title.slice(0, 15)}」项目中` : '项目评价'} · {relativeTime(review.createdAt)}
                                </p>
                              </div>
                            </div>
                            <StarRating rating={review.rating} size="sm" />
                          </div>
                          {review.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-3">
                              {review.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center px-2 py-0.5 rounded-full bg-bg-hover/80 text-[11px] text-slate-300"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                          {review.comment && (
                            <p className="text-sm text-slate-300 mt-3 leading-relaxed">"{review.comment}"</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {userReviews.length === 0 && (
                <div className="mt-5 rounded-xl p-6 border border-bg-border bg-bg-card/30 text-center">
                  {isOwnProfile ? (
                    <>
                      <AlertTriangle size={24} className="text-amber-400 mx-auto mb-2" />
                      <p className="text-sm text-slate-300">你还没有收到任何评价</p>
                      <p className="text-xs text-slate-500 mt-1">完成项目并获得队友评价后，这里会显示你的信用记录</p>
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={24} className="text-amber-400 mx-auto mb-2" />
                      <p className="text-sm text-slate-300">该用户暂无评价记录</p>
                      <p className="text-xs text-slate-500 mt-1">可以通过查看其项目履历进一步了解</p>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tab 区 */}
        <div className="card">
          {/* Tab 标题 */}
          <div className="flex overflow-x-auto border-b border-bg-border">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-5 py-4 text-sm font-medium whitespace-nowrap transition-all duration-200 border-b-2 -mb-px',
                  activeTab === tab.key
                    ? 'text-brand-400 border-brand-500'
                    : 'text-slate-400 border-transparent hover:text-slate-300 hover:border-slate-600'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 内容 */}
          <div className="p-6">
            {/* Tab1: 项目履历 */}
            {activeTab === 'history' && (
              <div>
                {history.length > 0 ? (
                  <div className="relative">
                    <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-bg-border" />
                    <div className="space-y-6">
                      {history.map((item) => {
                        const isActive = item.status === 'active';
                        return (
                          <div key={item.id} className="relative pl-12">
                            {/* 节点圆圈 */}
                            <div
                              className={cn(
                                'absolute left-0 top-1.5 h-8 w-8 rounded-full border-4 border-bg-card flex items-center justify-center',
                                isActive
                                  ? 'bg-brand-500 shadow-[0_0_12px_rgba(255,107,53,0.6)]'
                                  : 'bg-emerald-500'
                              )}
                            >
                              {isActive ? (
                                <Clock className="h-3.5 w-3.5 text-white" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                              )}
                              {isActive && (
                                <span className="absolute inset-0 rounded-full bg-brand-500/30 animate-ping" />
                              )}
                            </div>

                            <div className="card p-4">
                              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <SceneBadge scene={item.scene} size="sm" />
                                  <Link
                                    to={`/post/${item.postId}`}
                                    className="font-semibold text-white hover:text-brand-400 transition-colors"
                                  >
                                    {item.title}
                                  </Link>
                                  <span
                                    className={cn(
                                      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border',
                                      item.role === 'leader'
                                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                                        : 'bg-sky-500/10 border-sky-500/30 text-sky-300'
                                    )}
                                  >
                                    <Award className="h-3 w-3" />
                                    {item.role === 'leader' ? '队长' : '队员'}
                                  </span>
                                </div>
                                <span
                                  className={cn(
                                    'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border',
                                    isActive
                                      ? 'bg-brand-500/10 border-brand-500/30 text-brand-300'
                                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                  )}
                                >
                                  {isActive ? '进行中' : '已完成'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="h-3.5 w-3.5" />
                                  {formatDate(item.startDate)}
                                  {item.endDate ? ` - ${formatDate(item.endDate)}` : ' - 至今'}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    icon={FileText}
                    title="还没有项目履历"
                    description="参与项目后这里会展示你的项目经历"
                  />
                )}
              </div>
            )}

            {/* Tab2: 收到的评价 */}
            {activeTab === 'reviews' && (
              <div>
                {userReviews.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {userReviews.map((review) => {
                      const fromUser = users.find((u) => u.id === review.fromUserId);
                      const reviewTeam = teams.find((t) => t.id === review.teamId);
                      const reviewPost = reviewTeam ? posts.find((p) => p.id === reviewTeam.postId) : undefined;
                      return (
                        <div key={review.id} className="card p-4 flex gap-3">
                          <UserAvatar
                            userId={review.fromUserId}
                            size="md"
                            showRating
                            showName
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <span className="text-sm text-slate-300 font-medium">
                                {fromUser?.nickname || '匿名用户'}
                              </span>
                              {reviewPost && (
                                <span className="text-xs text-slate-500">
                                  · {reviewPost.title}
                                </span>
                              )}
                              <span className="text-xs text-slate-500 ml-auto">
                                {relativeTime(review.createdAt)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <StarRating rating={review.rating} showValue size="sm" />
                              {review.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {review.tags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="chip chip-active text-[10px] px-2 py-0.5"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            {review.comment && (
                              <p className="text-sm text-slate-400 leading-relaxed">
                                {review.comment}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    icon={MessageSquareHeart}
                    title="还没有收到评价"
                    description="完成项目后，队友们的评价会展示在这里"
                  />
                )}
              </div>
            )}

            {/* Tab3: 我发布的 */}
            {activeTab === 'posts' && (
              <div>
                {userPosts.length > 0 ? (
                  <div className="grid md:grid-cols-2 gap-4">
                    {userPosts.map((post) => (
                      <PostCard key={post.id} postId={post.id} />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={FileText}
                    title="还没有发布招募帖"
                    description="有想法要组队？快去发布第一个招募帖吧"
                    action={{
                      label: '去发布',
                      onClick: () => navigate('/create'),
                    }}
                  />
                )}
              </div>
            )}

            {/* Tab4: 我申请的 */}
            {activeTab === 'applications' && (
              <div>
                {userApplications.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {userApplications.map((app) => {
                      const post = posts.find((p) => p.id === app.postId);
                      const statusConfig = {
                        pending: {
                          label: '待审核',
                          className:
                            'bg-amber-500/10 border-amber-500/30 text-amber-300',
                        },
                        accepted: {
                          label: '已通过',
                          className:
                            'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
                        },
                        rejected: {
                          label: '未通过',
                          className: 'bg-red-500/10 border-red-500/30 text-red-300',
                        },
                      }[app.status];

                      if (!post) return null;

                      return (
                        <div key={app.id} className="card p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-2">
                                <SceneBadge scene={post.scene} size="sm" />
                                <Link
                                  to={`/post/${post.id}`}
                                  className="font-semibold text-white hover:text-brand-400 transition-colors truncate"
                                >
                                  {post.title}
                                </Link>
                              </div>
                              <p className="text-sm text-slate-400 line-clamp-2 mb-3">
                                {app.introduction}
                              </p>
                              <div className="flex items-center gap-3 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Send className="h-3 w-3" />
                                  申请于 {relativeTime(app.appliedAt)}
                                </span>
                                {app.reviewedAt && (
                                  <span>
                                    审核于 {relativeTime(app.reviewedAt)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2 shrink-0">
                              <span
                                className={cn(
                                  'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border',
                                  statusConfig.className
                                )}
                              >
                                {statusConfig.label}
                              </span>
                              <Link
                                to={`/post/${post.id}`}
                                className="btn-secondary text-xs py-1.5 px-3"
                              >
                                查看详情
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    icon={Send}
                    title="还没有申请记录"
                    description="浏览招募帖，找到感兴趣的项目申请加入吧"
                    action={{
                      label: '去浏览',
                      onClick: () => navigate('/'),
                    }}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
