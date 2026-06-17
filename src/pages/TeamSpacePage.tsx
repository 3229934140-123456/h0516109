import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Check,
  Send,
  Users,
  ClipboardList,
  Flag,
  Crown,
  ChevronDown,
  ChevronUp,
  Target,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import SceneBadge from '../components/SceneBadge';
import UserAvatar from '../components/UserAvatar';
import SkillTag from '../components/SkillTag';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { useAppStore } from '../store/useAppStore';
import { cn, formatDate, relativeTime, sceneColor } from '../lib/utils';
import { SCENE_META } from '../../shared/types';
import type { Task, Team, User } from '../../shared/types';

type TaskStatus = 'todo' | 'doing' | 'done';

const STATUS_COLUMNS: { key: TaskStatus; label: string; titleColor: string; bgColor: string }[] = [
  { key: 'todo', label: '待办', titleColor: 'text-amber-400', bgColor: 'bg-amber-500/5' },
  { key: 'doing', label: '进行中', titleColor: 'text-sky-400', bgColor: 'bg-sky-500/5' },
  { key: 'done', label: '已完成', titleColor: 'text-emerald-400', bgColor: 'bg-emerald-500/5' },
];

const STATUS_FLOW: Record<TaskStatus, { prev: TaskStatus | null; next: TaskStatus | null }> = {
  todo: { prev: null, next: 'doing' },
  doing: { prev: 'todo', next: 'done' },
  done: { prev: 'doing', next: null },
};

export default function TeamSpacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const currentUserId = useAppStore((s) => s.currentUserId);
  const teams = useAppStore((s) => s.teams);
  const posts = useAppStore((s) => s.posts);
  const tasks = useAppStore((s) => s.tasks);
  const chatMessages = useAppStore((s) => s.chatMessages);
  const users = useAppStore((s) => s.users);
  const moveTask = useAppStore((s) => s.moveTask);
  const addTask = useAppStore((s) => s.addTask);
  const sendMessage = useAppStore((s) => s.sendMessage);
  const completeTeam = useAppStore((s) => s.completeTeam);

  const team = useMemo(() => (id ? teams.find((t) => t.id === id) : undefined), [teams, id]);
  const post = useMemo(() => (team ? posts.find((p) => p.id === team.postId) : undefined), [posts, team]);
  const teamTasks = useMemo(() => (team ? tasks.filter((t) => t.teamId === team.id) : []), [tasks, team]);
  const messages = useMemo(() => {
    if (!team) return [];
    return chatMessages
      .filter((m) => m.teamId === team.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [chatMessages, team]);

  const members = useMemo(() => {
    if (!team) return [];
    return team.memberIds.map((mid) => users.find((u) => u.id === mid)).filter(Boolean);
  }, [team, users]);

  const [showAddTask, setShowAddTask] = useState(false);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
  const [showTeamInfo, setShowTeamInfo] = useState(true);
  const sceneMeta = post ? SCENE_META[post.scene] : null;
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskStatus, setNewTaskStatus] = useState<TaskStatus>('todo');
  const [newTaskAssignees, setNewTaskAssignees] = useState<string[]>([]);
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [chatInput, setChatInput] = useState('');

  const chatListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatListRef.current) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
    }
  }, [messages.length]);

  if (!team || !post) {
    return (
      <div className="min-h-screen bg-bg text-slate-100">
        <Navbar />
        <div className="max-w-2xl mx-auto px-6 py-20">
          <EmptyState
            icon={Flag}
            title="小队不存在"
            description="这个小队可能已被解散，或者链接无效"
            action={{ label: '返回首页', onClick: () => navigate('/') }}
          />
        </div>
      </div>
    );
  }

  const doneCount = teamTasks.filter((t) => t.status === 'done').length;
  const totalCount = teamTasks.length;
  const progressPercent = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
  const isLeader = team.leaderId === currentUserId;

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = { todo: [], doing: [], done: [] };
    for (const t of teamTasks) {
      grouped[t.status].push(t);
    }
    return grouped;
  }, [teamTasks]);

  function toggleAssignee(userId: string) {
    setNewTaskAssignees((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }

  function handleAddTask() {
    if (!newTaskTitle.trim()) return;
    addTask(team.id, {
      title: newTaskTitle.trim(),
      description: newTaskDesc.trim(),
      status: newTaskStatus,
      assigneeIds: newTaskAssignees,
      dueDate: newTaskDueDate || undefined,
    });
    setNewTaskTitle('');
    setNewTaskDesc('');
    setNewTaskStatus('todo');
    setNewTaskAssignees([]);
    setNewTaskDueDate('');
    setShowAddTask(false);
  }

  function handleSendMessage() {
    const content = chatInput.trim();
    if (!content) return;
    sendMessage(team.id, content);
    setChatInput('');
  }

  function handleCompleteProject() {
    completeTeam(team.id);
    setShowCompleteConfirm(false);
    navigate(`/evaluate/${team.id}`);
  }

  function isOverdue(dueDate?: string): boolean {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  }

  function groupMessagesByDate(msgs: typeof messages) {
    const groups: { date: string; items: typeof messages }[] = [];
    for (const msg of msgs) {
      const dateKey = formatDate(msg.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.date === dateKey) {
        last.items.push(msg);
      } else {
        groups.push({ date: dateKey, items: [msg] });
      }
    }
    return groups;
  }

  function getStatusBadge(status: Team['status']) {
    const map = {
      forming: {
        label: '组建中',
        className: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
      },
      active: {
        label: '进行中',
        className: 'bg-sky-500/15 border-sky-500/40 text-sky-300',
      },
      completed: {
        label: '已完成',
        className: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
      },
    };
    const cfg = map[status];
    return (
      <span className={cn('chip border', cfg.className)}>
        <Flag size={12} />
        {cfg.label}
      </span>
    );
  }

  const messageGroups = groupMessagesByDate(messages);

  return (
    <div className="min-h-screen bg-bg text-slate-100">
      <Navbar />

      <div className="h-[calc(100vh-72px)] flex flex-col">
        <div className="glass sticky top-0 z-10 border-b border-bg-border">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl font-bold text-white">{team.name}</h1>
                <SceneBadge scene={post.scene} size="sm" />
                {getStatusBadge(team.status)}
              </div>

              <div className="flex items-center -space-x-3">
                {team.memberIds.map((mid) => {
                  const user = users.find((u) => u.id === mid);
                  const isLeaderMember = mid === team.leaderId;
                  return (
                    <div key={mid} className="relative group">
                      <UserAvatar userId={mid} size="sm" />
                      {isLeaderMember && (
                        <div className="absolute -top-1 -right-1 text-base drop-shadow">
                          👑
                        </div>
                      )}
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-lg bg-bg-card border border-bg-border text-xs text-slate-200 whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-20 shadow-card">
                        {user?.nickname}
                        {isLeaderMember && ' (队长)'}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {isLeader && team.status !== 'completed' && (
                  <button
                    onClick={() => setShowCompleteConfirm(true)}
                    className="btn-danger"
                  >
                    🗓 标记项目完成
                  </button>
                )}
                <button
                  onClick={() => navigate(`/post/${post.id}`)}
                  className="btn-secondary"
                >
                  查看招募帖
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 小队信息展开区 */}
        <div className="max-w-[1600px] mx-auto w-full px-4 sm:px-6">
          <button
            onClick={() => setShowTeamInfo(!showTeamInfo)}
            className="w-full flex items-center justify-between py-3 text-sm text-slate-400 hover:text-slate-200 transition-colors"
          >
            <span className="flex items-center gap-2">
              <span className="text-lg">📋</span>
              小队基本信息
            </span>
            {showTeamInfo ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showTeamInfo && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4 animate-fade-in">
              {/* 小队目标 */}
              <div className="card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', post ? sceneColor(post.scene).bg : 'bg-brand-500/10')}>
                    <Target size={16} className={post ? sceneColor(post.scene).text : 'text-brand-400'} />
                  </div>
                  <h3 className="font-semibold text-white">🎯 小队目标</h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {team.goal || post.description.slice(0, 200)}
                </p>
                <Link
                  to={`/post/${post.id}`}
                  className="mt-3 inline-flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 transition-colors"
                >
                  查看完整招募帖 →
                </Link>
              </div>

              {/* 技能需求 */}
              <div className="card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-emerald-500/10 w-8 h-8 rounded-lg flex items-center justify-center">
                    <Sparkles size={16} className="text-emerald-400" />
                  </div>
                  <h3 className="font-semibold text-white">✨ 需要技能</h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(team.skillsRequired?.length > 0 ? team.skillsRequired : post.skillsRequired).map((skill) => (
                    <SkillTag key={skill} name={skill} size="sm" />
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  从招募帖同步而来
                </p>
              </div>

              {/* 成员来源 */}
              <div className="card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-sky-500/10 w-8 h-8 rounded-lg flex items-center justify-center">
                    <UserPlus size={16} className="text-sky-400" />
                  </div>
                  <h3 className="font-semibold text-white">👥 成员来源</h3>
                </div>
                <div className="space-y-2 max-h-[120px] overflow-y-auto pr-1">
                  {team.memberSources?.map((src) => {
                    const user = users.find((u) => u.id === src.userId);
                    if (!user) return null;
                    return (
                      <div key={src.userId} className="flex items-center gap-2 text-xs">
                        <UserAvatar userId={src.userId} size="xs" />
                        <div className="flex-1 min-w-0">
                          <div className="text-slate-200 font-medium flex items-center gap-1">
                            {user.nickname}
                            {src.userId === team.leaderId && <Crown size={10} className="text-amber-400" />}
                          </div>
                          <div className="text-slate-500 truncate">
                            {src.role || (src.fromApplication ? '申请加入' : '发起人')} · {relativeTime(src.joinedAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-5 p-4 overflow-hidden max-w-[1600px] mx-auto w-full">
          <div className="lg:col-span-3 card p-4 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <ClipboardList size={20} className="text-brand-400" />
                  📋 任务看板
                </h2>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-400">
                    <span className="text-emerald-400 font-semibold">{doneCount}</span>
                    <span className="text-slate-500"> / </span>
                    <span className="text-white font-medium">{totalCount}</span>
                  </span>
                  <div className="w-24 h-2 rounded-full bg-bg-border overflow-hidden">
                    <div
                      className="h-full bg-brand-gradient transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="text-brand-400 font-medium w-10">{progressPercent}%</span>
                </div>
              </div>
              <button onClick={() => setShowAddTask(true)} className="btn-primary">
                <Plus size={16} />
                新建任务
              </button>
            </div>

            <div className="flex-1 grid grid-cols-3 gap-3 overflow-hidden">
              {STATUS_COLUMNS.map((col) => (
                <div
                  key={col.key}
                  className={cn(
                    'flex flex-col rounded-xl border border-bg-border overflow-hidden',
                    col.bgColor
                  )}
                >
                  <div className="px-3 py-2.5 border-b border-bg-border flex items-center justify-between">
                    <span className={cn('font-semibold text-sm', col.titleColor)}>
                      {col.label}
                    </span>
                    <span className="chip bg-bg-card/80 border-bg-border text-slate-300 text-xs h-5 min-w-[22px] px-1.5">
                      {tasksByStatus[col.key].length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 overflow-y-auto p-2 flex-1 pr-1">
                    {tasksByStatus[col.key].length === 0 ? (
                      <div className="text-center py-8 text-slate-500 text-xs">暂无任务</div>
                    ) : (
                      tasksByStatus[col.key].map((task) => {
                        const flow = STATUS_FLOW[task.status];
                        return (
                          <div
                            key={task.id}
                            className="card p-3 hover:border-brand-400/40 transition-all"
                          >
                            <div className="font-medium text-sm text-white mb-1.5">
                              {task.title}
                            </div>
                            {task.description && (
                              <div className="text-xs text-slate-400 line-clamp-2 mb-3">
                                {task.description}
                              </div>
                            )}
                            {!task.description && <div className="mb-3" />}

                            {task.assigneeIds.length > 0 && (
                              <div className="flex -space-x-2 mb-2">
                                {task.assigneeIds.map((aid) => (
                                  <UserAvatar key={aid} userId={aid} size="xs" />
                                ))}
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2">
                              {task.dueDate ? (
                                <div
                                  className={cn(
                                    'flex items-center gap-1 text-xs',
                                    isOverdue(task.dueDate) && task.status !== 'done'
                                      ? 'text-red-400'
                                      : 'text-slate-400'
                                  )}
                                >
                                  <Calendar size={12} />
                                  {formatDate(task.dueDate)}
                                </div>
                              ) : (
                                <div />
                              )}

                              <div className="flex items-center gap-1">
                                <button
                                  disabled={!flow.prev}
                                  onClick={() =>
                                    flow.prev && moveTask(task.id, flow.prev)
                                  }
                                  className={cn(
                                    'h-7 w-7 rounded-lg flex items-center justify-center transition-colors',
                                    flow.prev
                                      ? 'bg-bg-card border border-bg-border text-slate-300 hover:border-brand-400/50 hover:text-brand-400'
                                      : 'bg-bg-border/50 text-slate-600 cursor-not-allowed'
                                  )}
                                >
                                  <ChevronLeft size={14} />
                                </button>
                                <button
                                  disabled={!flow.next}
                                  onClick={() =>
                                    flow.next && moveTask(task.id, flow.next)
                                  }
                                  className={cn(
                                    'h-7 w-7 rounded-lg flex items-center justify-center transition-colors',
                                    flow.next
                                      ? 'bg-bg-card border border-bg-border text-slate-300 hover:border-brand-400/50 hover:text-brand-400'
                                      : 'bg-bg-border/50 text-slate-600 cursor-not-allowed'
                                  )}
                                >
                                  <ChevronRight size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 card flex flex-col overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between border-b border-bg-border">
              <div className="flex items-center gap-2">
                <span className="text-lg">💬</span>
                <h2 className="font-semibold text-white">小队群聊</h2>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Users size={14} />
                {members.length} 人在线
              </div>
            </div>

            <div className="divider" />

            <div ref={chatListRef} className="flex-1 flex flex-col gap-3 overflow-y-auto p-4">
              {messageGroups.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                  <div className="text-4xl mb-3 opacity-50">💭</div>
                  <p className="text-sm">还没有消息，开始聊天吧～</p>
                </div>
              ) : (
                messageGroups.map((group, gi) => (
                  <div key={gi} className="flex flex-col gap-3">
                    <div className="text-xs text-slate-500 text-center my-1">
                      {group.date}
                    </div>
                    {group.items.map((msg) => {
                      const isMine = msg.senderId === currentUserId;
                      const sender = users.find((u) => u.id === msg.senderId);
                      return (
                        <div
                          key={msg.id}
                          className={cn(
                            'flex items-end gap-2',
                            isMine && 'flex-row-reverse'
                          )}
                        >
                          <UserAvatar userId={msg.senderId} size="xs" />
                          <div
                            className={cn(
                              'flex flex-col gap-1 max-w-[75%]',
                              isMine && 'items-end'
                            )}
                          >
                            {!isMine && (
                              <div className="text-xs text-slate-400 px-1">
                                {sender?.nickname}
                              </div>
                            )}
                            <div
                              className={cn(
                                'px-4 py-2',
                                isMine
                                  ? 'bg-brand-gradient text-white rounded-2xl rounded-br-sm'
                                  : 'bg-bg-hover text-slate-100 rounded-2xl rounded-bl-sm'
                              )}
                            >
                              <p className="text-sm whitespace-pre-wrap break-words">
                                {msg.content}
                              </p>
                            </div>
                            <div className="text-[10px] text-slate-500 px-1">
                              {relativeTime(msg.createdAt)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="p-3 border-t border-bg-border">
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder="输入消息..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  className="input-base flex-1"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!chatInput.trim()}
                  className="btn-primary"
                >
                  <Send size={16} />
                  发送
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={showAddTask}
        onClose={() => setShowAddTask(false)}
        title="新建任务"
        footer={
          <>
            <button onClick={() => setShowAddTask(false)} className="btn-secondary">
              取消
            </button>
            <button
              onClick={handleAddTask}
              disabled={!newTaskTitle.trim()}
              className="btn-primary"
            >
              <Check size={16} />
              创建
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <label className="label">任务标题 *</label>
            <input
              type="text"
              placeholder="输入任务标题..."
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              className="input-base"
            />
          </div>

          <div>
            <label className="label">任务描述</label>
            <textarea
              placeholder="详细描述任务内容（可选）"
              value={newTaskDesc}
              onChange={(e) => setNewTaskDesc(e.target.value)}
              rows={3}
              className="input-base resize-none"
            />
          </div>

          <div>
            <label className="label">状态</label>
            <div className="flex gap-2">
              {STATUS_COLUMNS.map((col) => (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => setNewTaskStatus(col.key)}
                  className={cn(
                    'flex-1 py-2.5 rounded-lg border text-sm font-medium transition-all',
                    newTaskStatus === col.key
                      ? cn(col.bgColor, col.titleColor, 'border-current')
                      : 'bg-bg-card border-bg-border text-slate-400 hover:text-slate-200'
                  )}
                >
                  {col.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label flex items-center gap-1.5">
              <Users size={14} />
              分配成员
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {members.map((m) => {
                if (!m) return null;
                const checked = newTaskAssignees.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleAssignee(m.id)}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2 rounded-lg border transition-all text-left',
                      checked
                        ? 'bg-brand-500/10 border-brand-500/50 text-white'
                        : 'bg-bg-card border-bg-border text-slate-300 hover:border-slate-500'
                    )}
                  >
                    <UserAvatar userId={m.id} size="xs" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm truncate flex items-center gap-1">
                        {m.nickname}
                        {m.id === team.leaderId && <Crown size={12} className="text-amber-400" />}
                      </div>
                    </div>
                    <div
                      className={cn(
                        'h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-all',
                        checked
                          ? 'bg-brand-500 border-brand-500'
                          : 'border-slate-500'
                      )}
                    >
                      {checked && <Check size={10} className="text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label flex items-center gap-1.5">
              <Calendar size={14} />
              截止日期（可选）
            </label>
            <input
              type="date"
              value={newTaskDueDate}
              onChange={(e) => setNewTaskDueDate(e.target.value)}
              className="input-base"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={showCompleteConfirm}
        onClose={() => setShowCompleteConfirm(false)}
        title="确认完成项目？"
        size="sm"
        footer={
          <>
            <button onClick={() => setShowCompleteConfirm(false)} className="btn-secondary">
              再想想
            </button>
            <button onClick={handleCompleteProject} className="btn-danger">
              <Check size={16} />
              确认完成
            </button>
          </>
        }
      >
        <div className="text-center py-4">
          <div className="text-5xl mb-4">🎉</div>
          <p className="text-slate-300 leading-relaxed">
            完成后将进入{' '}
            <span className="text-brand-400 font-medium">互评环节</span>
            ，你可以为每位队友的表现打分和评价，帮助大家共同成长～
          </p>
        </div>
      </Modal>
    </div>
  );
}
