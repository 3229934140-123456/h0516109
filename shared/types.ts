export type SceneType = 'gaming' | 'sports' | 'startup' | 'competition' | 'other';

export const SCENE_META: Record<SceneType, { label: string; emoji: string; color: string; gradient: string }> = {
  gaming: { label: '游戏开黑', emoji: '🎮', color: 'text-violet-300', gradient: 'from-violet-600 to-fuchsia-500' },
  sports: { label: '运动约伴', emoji: '⚽', color: 'text-emerald-300', gradient: 'from-emerald-500 to-teal-400' },
  startup: { label: '创业合伙', emoji: '🚀', color: 'text-amber-300', gradient: 'from-amber-500 to-orange-400' },
  competition: { label: '赛事参赛', emoji: '🏆', color: 'text-sky-300', gradient: 'from-sky-500 to-cyan-400' },
  other: { label: '其他组队', emoji: '✨', color: 'text-slate-300', gradient: 'from-slate-500 to-slate-400' },
};

export const REVIEW_TAGS = ['靠谱', '准时', '沟通好', '技术强', '有领导力', '积极主动', '创意满满', '耐心细致'];

export interface Skill {
  id: string;
  name: string;
  category: SceneType | 'general';
}

export interface User {
  id: string;
  nickname: string;
  avatar: string;
  city: string;
  bio: string;
  skills: string[];
  rating: number;
  ratingCount: number;
  positiveRate: number;
  totalProjects: number;
  completedProjects: number;
  createdAt: string;
}

export interface RecruitPost {
  id: string;
  scene: SceneType;
  title: string;
  description: string;
  city: string;
  skillsRequired: string[];
  maxMembers: number;
  deadline: string;
  authorId: string;
  status: 'recruiting' | 'forming' | 'active' | 'completed';
  createdAt: string;
}

export interface Application {
  id: string;
  postId: string;
  applicantId: string;
  introduction: string;
  status: 'pending' | 'accepted' | 'rejected';
  appliedAt: string;
  reviewedAt?: string;
}

export interface TeamMemberSource {
  userId: string;
  fromApplication?: string;
  role?: string;
  joinedAt: string;
}

export interface Team {
  id: string;
  postId: string;
  name: string;
  goal: string;
  skillsRequired: string[];
  memberIds: string[];
  memberSources: TeamMemberSource[];
  leaderId: string;
  status: 'forming' | 'active' | 'completed';
  createdAt: string;
  completedAt?: string;
}

export interface Task {
  id: string;
  teamId: string;
  title: string;
  description: string;
  status: 'todo' | 'doing' | 'done';
  assigneeIds: string[];
  dueDate?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  teamId: string;
  senderId: string;
  content: string;
  createdAt: string;
}

export interface Review {
  id: string;
  teamId: string;
  fromUserId: string;
  toUserId: string;
  rating: number;
  tags: string[];
  comment: string;
  createdAt: string;
}

export interface ProjectHistory {
  id: string;
  postId: string;
  title: string;
  scene: SceneType;
  role: 'leader' | 'member';
  status: 'active' | 'completed';
  startDate: string;
  endDate?: string;
}

export interface WeeklyRecommend {
  weekStart: string;
  postIds: string[];
  reason: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'application' | 'accepted' | 'rejected' | 'team' | 'review' | 'weekly';
  title: string;
  content: string;
  link?: string;
  read: boolean;
  createdAt: string;
}
