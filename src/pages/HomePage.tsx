import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SCENE_META } from '../../shared/types';
import type { SceneType } from '../../shared/types';
import { useAppStore } from '@/store/useAppStore';
import { CITIES, daysBetween, cn } from '@/lib/utils';
import Navbar from '@/components/Navbar';
import PostCard from '@/components/PostCard';
import SceneBadge from '@/components/SceneBadge';
import EmptyState from '@/components/EmptyState';

const TIME_FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'today', label: '今日截止' },
  { key: 'week', label: '本周内' },
  { key: 'month', label: '本月内' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const currentUserId = useAppStore((s) => s.currentUserId);
  const posts = useAppStore((s) => s.posts);
  const weeklyRecommend = useAppStore((s) => s.weeklyRecommend);
  const getRecommendedPosts = useAppStore((s) => s.getRecommendedPosts);
  const recommendedPosts = useMemo(
    () => getRecommendedPosts(currentUserId, 6),
    [getRecommendedPosts, currentUserId]
  );

  const [currentScene, setCurrentScene] = useState<SceneType | 'all'>('all');
  const [currentCity, setCurrentCity] = useState<string>('all');
  const [currentTime, setCurrentTime] = useState<string>('all');
  const [searchKeyword, setSearchKeyword] = useState<string>('');

  const sceneOptions: { key: SceneType | 'all'; label: string; emoji: string }[] = [
    { key: 'all', label: '全部', emoji: '🌐' },
    ...Object.entries(SCENE_META).map(([key, meta]) => ({
      key: key as SceneType,
      label: meta.label,
      emoji: meta.emoji,
    })),
  ];

  const cityOptions = useMemo(() => {
    return [
      { key: 'all', label: '全部城市' },
      ...CITIES.slice(0, 8).map((c) => ({ key: c, label: c })),
      { key: 'more', label: '更多' },
    ];
  }, []);

  const filteredPosts = useMemo(() => {
    const now = new Date();
    const weekEnd = new Date(now);
    weekEnd.setDate(now.getDate() + 7);
    const monthEnd = new Date(now);
    monthEnd.setMonth(now.getMonth() + 1);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    return posts
      .filter((post) => {
        if (currentScene !== 'all' && post.scene !== currentScene) return false;
        if (currentCity !== 'all' && currentCity !== 'more' && post.city !== currentCity) return false;

        const deadline = new Date(post.deadline);
        if (currentTime === 'today' && deadline > todayEnd) return false;
        if (currentTime === 'week' && deadline > weekEnd) return false;
        if (currentTime === 'month' && deadline > monthEnd) return false;

        if (searchKeyword.trim()) {
          const kw = searchKeyword.trim().toLowerCase();
          const inTitle = post.title.toLowerCase().includes(kw);
          const inDesc = post.description.toLowerCase().includes(kw);
          const inSkills = post.skillsRequired.some((s) => s.toLowerCase().includes(kw));
          if (!inTitle && !inDesc && !inSkills) return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [posts, currentScene, currentCity, currentTime, searchKeyword]);

  const scrollToRecommend = () => {
    const el = document.getElementById('recommend-section');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToPosts = () => {
    const el = document.getElementById('posts-section');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-bg text-slate-100">
      <Navbar />

      {/* Hero 区 */}
      <section className="bg-hero-mesh py-16 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            找到靠谱
            <span className="heading-gradient">队友</span>
            ，一起干票大的
          </h1>
          <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            从游戏开黑到创业合伙，从赛事组队到运动约伴，智能匹配最合拍的小伙伴
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button onClick={scrollToPosts} className="btn-primary text-base px-8 py-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              浏览招募
            </button>
            <Link to="/create" className="btn-secondary text-base px-8 py-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              我要发布
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
        {/* 每周推荐 Banner */}
        <div className="relative card p-6 overflow-hidden">
          <div className="absolute inset-0 bg-brand-gradient opacity-10" />
          <div className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">📬</span>
                <h3 className="font-display text-xl font-bold text-white">本周精选推荐</h3>
              </div>
              <p className="text-slate-400 text-sm max-w-xl">{weeklyRecommend.reason}</p>
            </div>
            <button
              onClick={scrollToRecommend}
              className="btn-primary shrink-0"
            >
              查看推荐
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>

        {/* 为你推荐横滑区 */}
        <section id="recommend-section">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-400">
                <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
              </svg>
              <h2 className="section-title">为你推荐</h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-400 text-xs font-medium">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12 5 5L20 7" />
                </svg>
                智能匹配
              </span>
            </div>
            <button
              onClick={scrollToPosts}
              className="text-sm text-brand-400 hover:text-brand-300 font-medium inline-flex items-center gap-1 transition-colors"
            >
              查看更多
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {recommendedPosts.length > 0 ? (
            <div className="flex gap-4 overflow-x-auto pb-4 -mx-2 px-2 snap-x snap-mandatory">
              {recommendedPosts.map(({ post }) => (
                <div key={post.id} className="flex-shrink-0 w-[320px] md:w-[360px] snap-start">
                  <PostCard postId={post.id} highlighted showMatchScore />
                </div>
              ))}
            </div>
          ) : (
            <div className="card p-8 text-center text-slate-400">
              暂无推荐内容，快去完善你的技能标签吧～
            </div>
          )}
        </section>

        {/* 筛选区 */}
        <section id="posts-section">
          <div className="flex items-center gap-2 mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
              <line x1="4" x2="4" y1="21" y2="14" />
              <line x1="4" x2="4" y1="10" y2="3" />
              <line x1="12" x2="12" y1="21" y2="12" />
              <line x1="12" x2="12" y1="8" y2="3" />
              <line x1="20" x2="20" y1="21" y2="16" />
              <line x1="20" x2="20" y1="12" y2="3" />
              <line x1="2" x2="6" y1="14" y2="14" />
              <line x1="10" x2="14" y1="8" y2="8" />
              <line x1="18" x2="22" y1="16" y2="16" />
            </svg>
            <h2 className="section-title">全部招募</h2>
            <span className="text-sm text-slate-500">({filteredPosts.length})</span>
          </div>

          <div className="card p-5 mb-8 space-y-5">
            <div className="flex flex-wrap gap-3 items-center">
              <span className="text-sm text-slate-400 font-medium inline-flex items-center gap-1.5 w-16 shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
                场景
              </span>
              <div className="flex flex-wrap gap-2">
                {sceneOptions.map((scene) => (
                  <button
                    key={scene.key}
                    onClick={() => setCurrentScene(scene.key)}
                    className={cn(
                      'chip',
                      currentScene === scene.key ? 'chip-active' : 'chip-inactive'
                    )}
                  >
                    <span>{scene.emoji}</span>
                    <span>{scene.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 items-center">
              <span className="text-sm text-slate-400 font-medium inline-flex items-center gap-1.5 w-16 shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                城市
              </span>
              <div className="flex flex-wrap gap-2">
                {cityOptions.map((city) => (
                  <button
                    key={city.key}
                    onClick={() => setCurrentCity(city.key)}
                    className={cn(
                      'chip',
                      currentCity === city.key ? 'chip-active' : 'chip-inactive'
                    )}
                  >
                    {city.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 items-center">
              <span className="text-sm text-slate-400 font-medium inline-flex items-center gap-1.5 w-16 shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" x2="16" y1="2" y2="6" />
                  <line x1="8" x2="8" y1="2" y2="6" />
                  <line x1="3" x2="21" y1="10" y2="10" />
                </svg>
                时间
              </span>
              <div className="flex flex-wrap gap-2">
                {TIME_FILTERS.map((time) => (
                  <button
                    key={time.key}
                    onClick={() => setCurrentTime(time.key)}
                    className={cn(
                      'chip',
                      currentTime === time.key ? 'chip-active' : 'chip-inactive'
                    )}
                  >
                    {time.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 items-center">
              <span className="text-sm text-slate-400 font-medium inline-flex items-center gap-1.5 w-16 shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                搜索
              </span>
              <div className="flex-1 min-w-[240px] max-w-md relative">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  type="text"
                  placeholder="搜索标题、描述、技能关键词..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="input-base pl-11"
                />
              </div>
            </div>
          </div>

          {/* 招募帖列表 */}
          {filteredPosts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPosts.map((post) => (
                <PostCard key={post.id} postId={post.id} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="🔍"
              title="没有找到符合条件的招募帖"
              description="试试调整筛选条件，或者换个关键词搜索看看吧～"
              action={
                <button
                  onClick={() => {
                    setCurrentScene('all');
                    setCurrentCity('all');
                    setCurrentTime('all');
                    setSearchKeyword('');
                  }}
                  className="btn-secondary"
                >
                  清除筛选
                </button>
              }
            />
          )}
        </section>
      </div>
    </div>
  );
}
