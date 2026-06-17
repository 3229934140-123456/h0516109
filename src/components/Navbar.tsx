import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Bell,
  PenSquare,
  User,
  LogOut,
  ChevronDown,
  Inbox,
} from 'lucide-react';
import { cn, relativeTime } from '../lib/utils';
import { useAppStore } from '../store/useAppStore';
import type { SceneType } from '../../shared/types';
import { SCENE_META } from '../../shared/types';

type SceneTab = 'all' | SceneType;

const SCENE_TABS: { key: SceneTab; label: string; emoji: string }[] = [
  { key: 'all', label: '全部', emoji: '' },
  { key: 'gaming', label: '游戏', emoji: SCENE_META.gaming.emoji },
  { key: 'sports', label: '运动', emoji: SCENE_META.sports.emoji },
  { key: 'startup', label: '创业', emoji: SCENE_META.startup.emoji },
  { key: 'competition', label: '参赛', emoji: SCENE_META.competition.emoji },
  { key: 'other', label: '其他', emoji: SCENE_META.other.emoji },
];

export default function Navbar() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentScene = (searchParams.get('scene') as SceneTab) || 'all';

  const currentUserId = useAppStore((s) => s.currentUserId);
  const users = useAppStore((s) => s.users);
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);

  const currentUser = useMemo(() => users.find((u) => u.id === currentUserId), [users, currentUserId]);
  const unreadCount = useMemo(
    () => notifications.filter((n) => n.userId === currentUserId && !n.read).length,
    [notifications, currentUserId]
  );

  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const myNotifications = notifications
    .filter((n) => n.userId === currentUser?.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  function handleSceneSelect(scene: SceneTab) {
    if (scene === 'all') {
      searchParams.delete('scene');
    } else {
      searchParams.set('scene', scene);
    }
    setSearchParams(searchParams);
    if (location.pathname !== '/') {
      navigate(`/?${searchParams.toString()}`);
    }
  }

  function handleNotificationClick(id: string, link?: string) {
    markNotificationRead(id);
    setShowNotifications(false);
    if (link) navigate(link);
  }

  return (
    <header className="sticky top-0 z-50 glass border-b border-bg-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Left: Logo */}
          <Link to="/" className="flex items-center flex-shrink-0">
            <span className="font-display text-2xl font-bold bg-brand-gradient bg-clip-text text-transparent tracking-tight">
              TeamUp
            </span>
          </Link>

          {/* Middle: Scene Tabs */}
          <nav className="hidden md:flex items-center gap-1.5 flex-1 justify-center">
            {SCENE_TABS.map((tab) => {
              const isActive = currentScene === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => handleSceneSelect(tab.key)}
                  className={cn(
                    'chip',
                    isActive ? 'chip-active' : 'chip-inactive',
                    isActive && 'shadow-glowSoft'
                  )}
                >
                  {tab.emoji && <span>{tab.emoji}</span>}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Search */}
            <button
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-bg-hover transition-colors"
              aria-label="搜索"
            >
              <Search size={20} />
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => {
                  setShowNotifications((v) => !v);
                  setShowUserMenu(false);
                }}
                className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-bg-hover transition-colors"
                aria-label="通知"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center px-1 rounded-full bg-red-500 text-white text-[10px] font-bold border-2 border-bg-card">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-full mt-2 w-96 card overflow-hidden animate-fade-in-up">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-bg-border">
                    <h3 className="font-semibold text-white">消息通知</h3>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => markAllNotificationsRead()}
                        className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
                      >
                        全部标为已读
                      </button>
                    )}
                  </div>
                  <div className="max-h-[60vh] overflow-auto">
                    {myNotifications.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                        <Inbox size={40} className="mb-3 opacity-50" />
                        <p className="text-sm">暂无新消息</p>
                      </div>
                    ) : (
                      <ul>
                        {myNotifications.map((n) => (
                          <li
                            key={n.id}
                            onClick={() => handleNotificationClick(n.id, n.link)}
                            className={cn(
                              'relative px-4 py-3 cursor-pointer transition-colors hover:bg-bg-hover border-b border-bg-border/50 last:border-b-0',
                              !n.read && 'bg-brand-500/[0.03]'
                            )}
                          >
                            {!n.read && (
                              <span className="absolute left-0 top-0 bottom-0 w-1 bg-brand-500" />
                            )}
                            <div className="flex items-start gap-3 pl-1">
                              <div className="flex-1 min-w-0">
                                <p
                                  className={cn(
                                    'text-sm leading-snug',
                                    !n.read ? 'text-white font-semibold' : 'text-slate-300'
                                  )}
                                >
                                  {n.title}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">
                                  {n.content}
                                </p>
                                <p className="mt-1 text-[11px] text-slate-500">
                                  {relativeTime(n.createdAt)}
                                </p>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Publish Button */}
            <button
              onClick={() => navigate('/create')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-brand-gradient text-white font-medium shadow-glowSoft hover:shadow-glow hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
            >
              <PenSquare size={16} />
              <span className="text-sm">发布招募</span>
            </button>

            {/* User Avatar */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => {
                  setShowUserMenu((v) => !v);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-1.5 p-1 rounded-full hover:bg-bg-hover transition-colors"
              >
                {currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.nickname}
                    className="w-8 h-8 rounded-full object-cover border-2 border-bg-border"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-bg-card border-2 border-bg-border flex items-center justify-center text-slate-400">
                    <User size={16} />
                  </div>
                )}
                <ChevronDown size={14} className="text-slate-400 hidden sm:block" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 top-full mt-2 w-48 card overflow-hidden animate-fade-in-up">
                  <div className="px-4 py-3 border-b border-bg-border">
                    <p className="text-sm font-semibold text-white truncate">
                      {currentUser?.nickname || '游客'}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {currentUser?.city || ''}
                    </p>
                  </div>
                  <ul>
                    <li>
                      <button
                        onClick={() => {
                          navigate(`/profile/${currentUser?.id}`);
                          setShowUserMenu(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:bg-bg-hover hover:text-white transition-colors"
                      >
                        <User size={16} />
                        <span>查看主页</span>
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <LogOut size={16} />
                        <span>退出登录</span>
                      </button>
                    </li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
