import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  User,
  RecruitPost,
  Application,
  Team,
  Task,
  ChatMessage,
  Review,
  WeeklyRecommend,
  Notification,
  ProjectHistory,
  SceneType,
} from '../../shared/types';
import {
  USERS,
  RECRUIT_POSTS,
  APPLICATIONS,
  TEAMS,
  TASKS,
  CHAT_MESSAGES,
  REVIEWS,
  WEEKLY_RECOMMEND,
  NOTIFICATIONS,
} from '../mock/seedData';
import { calcMatchScore, uid } from '../lib/utils';

interface AppState {
  currentUserId: string;
  users: User[];
  posts: RecruitPost[];
  applications: Application[];
  teams: Team[];
  tasks: Task[];
  chatMessages: ChatMessage[];
  reviews: Review[];
  weeklyRecommend: WeeklyRecommend;
  notifications: Notification[];

  getCurrentUser: () => User | undefined;
  getUserById: (id: string) => User | undefined;
  getPostById: (id: string) => RecruitPost | undefined;
  getTeamById: (id: string) => Team | undefined;
  getPostsByAuthor: (authorId: string) => RecruitPost[];
  getApplicationsByPost: (postId: string) => Application[];
  getApplicationsByApplicant: (applicantId: string) => Application[];
  getTeamsByMember: (userId: string) => Team[];
  getTasksByTeam: (teamId: string) => Task[];
  getChatByTeam: (teamId: string) => ChatMessage[];
  getReviewsForUser: (userId: string) => Review[];
  getReviewsByTeam: (teamId: string) => Review[];
  getProjectHistory: (userId: string) => ProjectHistory[];
  getUnreadCount: () => number;
  getRecommendedPosts: (userId: string, limit?: number) => { post: RecruitPost; score: number }[];

  createPost: (data: Omit<RecruitPost, 'id' | 'authorId' | 'status' | 'createdAt'>) => RecruitPost;
  applyToPost: (postId: string, introduction: string) => Application | null;
  reviewApplication: (applicationId: string, accept: boolean) => void;
  createTeamFromPost: (postId: string) => Team | null;
  moveTask: (taskId: string, status: Task['status']) => void;
  addTask: (teamId: string, data: Omit<Task, 'id' | 'teamId' | 'createdAt'>) => Task;
  sendMessage: (teamId: string, content: string) => ChatMessage;
  completeTeam: (teamId: string) => void;
  submitReview: (teamId: string, toUserId: string, rating: number, tags: string[], comment: string) => Review;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUserId: 'u_me',
      users: USERS,
      posts: RECRUIT_POSTS,
      applications: APPLICATIONS,
      teams: TEAMS,
      tasks: TASKS,
      chatMessages: CHAT_MESSAGES,
      reviews: REVIEWS,
      weeklyRecommend: WEEKLY_RECOMMEND,
      notifications: NOTIFICATIONS,

      getCurrentUser: () => get().users.find((u) => u.id === get().currentUserId),
      getUserById: (id) => get().users.find((u) => u.id === id),
      getPostById: (id) => get().posts.find((p) => p.id === id),
      getTeamById: (id) => get().teams.find((t) => t.id === id),
      getPostsByAuthor: (authorId) => get().posts.filter((p) => p.authorId === authorId),
      getApplicationsByPost: (postId) =>
        get()
          .applications.filter((a) => a.postId === postId)
          .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()),
      getApplicationsByApplicant: (applicantId) =>
        get()
          .applications.filter((a) => a.applicantId === applicantId)
          .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()),
      getTeamsByMember: (userId) =>
        get()
          .teams.filter((t) => t.memberIds.includes(userId))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      getTasksByTeam: (teamId) => get().tasks.filter((t) => t.teamId === teamId),
      getChatByTeam: (teamId) =>
        get()
          .chatMessages.filter((m) => m.teamId === teamId)
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
      getReviewsForUser: (userId) =>
        get()
          .reviews.filter((r) => r.toUserId === userId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      getReviewsByTeam: (teamId) => get().reviews.filter((r) => r.teamId === teamId),
      getProjectHistory: (userId) => {
        const state = get();
        const myTeams = state.teams.filter((t) => t.memberIds.includes(userId));
        const history: ProjectHistory[] = [];

        for (const team of myTeams) {
          const post = state.posts.find((p) => p.id === team.postId);
          if (!post) continue;
          history.push({
            id: team.id,
            postId: post.id,
            title: post.title,
            scene: post.scene,
            role: team.leaderId === userId ? 'leader' : 'member',
            status: team.status === 'completed' ? 'completed' : 'active',
            startDate: team.createdAt,
            endDate: team.completedAt,
          });
        }

        const myPosts = state.posts.filter((p) => p.authorId === userId && !myTeams.some((t) => t.postId === p.id));
        for (const post of myPosts) {
          history.push({
            id: `post_${post.id}`,
            postId: post.id,
            title: post.title,
            scene: post.scene,
            role: 'leader',
            status: post.status === 'completed' ? 'completed' : 'active',
            startDate: post.createdAt,
          });
        }

        const joinedPostIds = state.applications
          .filter((a) => a.applicantId === userId && a.status === 'accepted')
          .map((a) => a.postId);
        for (const pid of joinedPostIds) {
          if (history.some((h) => h.postId === pid)) continue;
          const post = state.posts.find((p) => p.id === pid);
          if (!post) continue;
          history.push({
            id: `app_${pid}`,
            postId: pid,
            title: post.title,
            scene: post.scene,
            role: 'member',
            status: post.status === 'completed' ? 'completed' : 'active',
            startDate: post.createdAt,
          });
        }

        return history.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
      },
      getUnreadCount: () => get().notifications.filter((n) => n.userId === get().currentUserId && !n.read).length,

      getRecommendedPosts: (userId, limit = 6) => {
        const state = get();
        const me = state.getUserById(userId);
        if (!me) return [];
        const scored = state.posts
          .filter((p) => p.authorId !== userId && (p.status === 'recruiting' || p.status === 'forming'))
          .map((post) => ({
            post,
            score: calcMatchScore(me.skills, post.skillsRequired) + (post.scene === 'startup' ? 10 : 0),
          }))
          .sort((a, b) => b.score - a.score);
        return limit ? scored.slice(0, limit) : scored;
      },

      createPost: (data) => {
        const newPost: RecruitPost = {
          ...data,
          id: uid('p'),
          authorId: get().currentUserId,
          status: 'recruiting',
          createdAt: new Date().toISOString(),
        };
        set({ posts: [newPost, ...get().posts] });
        return newPost;
      },

      applyToPost: (postId, introduction) => {
        const me = get().currentUserId;
        const existing = get().applications.find((a) => a.postId === postId && a.applicantId === me);
        if (existing) return null;
        const app: Application = {
          id: uid('a'),
          postId,
          applicantId: me,
          introduction,
          status: 'pending',
          appliedAt: new Date().toISOString(),
        };
        const post = get().getPostById(postId);
        const meUser = get().getCurrentUser();
        const notif: Notification = {
          id: uid('n'),
          userId: post?.authorId || '',
          type: 'application',
          title: '新的申请',
          content: `你的「${post?.title}」帖子收到了 ${meUser?.nickname} 的申请`,
          link: `/post/${postId}`,
          read: false,
          createdAt: new Date().toISOString(),
        };
        set({
          applications: [app, ...get().applications],
          notifications: post?.authorId ? [notif, ...get().notifications] : get().notifications,
        });
        return app;
      },

      reviewApplication: (applicationId, accept) => {
        const me = get().currentUserId;
        const app = get().applications.find((a) => a.id === applicationId);
        if (!app) return;
        const post = get().getPostById(app.postId);
        if (!post || post.authorId !== me) return;

        const updatedApp: Application = { ...app, status: accept ? 'accepted' : 'rejected', reviewedAt: new Date().toISOString() };
        const newApps = get().applications.map((a) => (a.id === applicationId ? updatedApp : a));

        let newTeams = get().teams;
        let teamId = get().teams.find((t) => t.postId === post.id)?.id;

        if (accept) {
          let team = get().teams.find((t) => t.postId === post.id);
          if (!team) {
            const now = new Date().toISOString();
            const allAccepted = newApps.filter(
              (a) => a.postId === post.id && a.status === 'accepted'
            );
            const memberSources: Team['memberSources'] = [
              { userId: post.authorId, role: '队长 / 发起人', joinedAt: now },
              ...allAccepted.map(a => ({
                userId: a.applicantId,
                fromApplication: a.id,
                role: '队员',
                joinedAt: a.reviewedAt || now
              })),
            ];
            team = {
              id: uid('t'),
              postId: post.id,
              name: `${post.title.slice(0, 12)}小队`,
              goal: post.description.slice(0, 200),
              skillsRequired: post.skillsRequired,
              memberIds: [post.authorId, ...allAccepted.map(a => a.applicantId)].filter(
                (v, i, a) => a.indexOf(v) === i
              ),
              memberSources,
              leaderId: post.authorId,
              status: 'active',
              createdAt: now,
            };
            newTeams = [team, ...newTeams];
          } else if (!team.memberIds.includes(app.applicantId)) {
            newTeams = newTeams.map((t) => {
              if (t.id !== team!.id) return t;
              return {
                ...t,
                memberIds: [...t.memberIds, app.applicantId],
                memberSources: [
                  ...t.memberSources,
                  {
                    userId: app.applicantId,
                    fromApplication: app.id,
                    role: '队员',
                    joinedAt: app.reviewedAt || new Date().toISOString(),
                  },
                ],
              };
            });
          }
          teamId = team?.id || teamId;
        }

        const applicantNotif: Notification = {
          id: uid('n'),
          userId: app.applicantId,
          type: accept ? 'accepted' : 'rejected',
          title: accept ? '🎉 申请通过啦' : '申请暂未通过',
          content: accept
            ? `你申请加入的「${post.title}」已被接受，快去小队空间看看吧！`
            : `很遗憾，你申请加入的「${post.title}」暂未通过`,
          link: accept && teamId ? `/team/${teamId}` : `/post/${post.id}`,
          read: false,
          createdAt: new Date().toISOString(),
        };

        const allMemberCount = newTeams.find((t) => t.postId === post.id)?.memberIds.length ||
          newApps.filter((a) => a.postId === post.id && a.status === 'accepted').length + 1;
        const newPosts = get().posts.map((p) =>
          p.id === post.id
            ? { ...p, status: allMemberCount >= p.maxMembers ? 'active' : p.status }
            : p
        );

        set({
          applications: newApps,
          teams: newTeams,
          posts: newPosts,
          notifications: [applicantNotif, ...get().notifications],
        });
      },

      createTeamFromPost: (postId) => {
        const state = get();
        const post = state.posts.find((p) => p.id === postId);
        if (!post || post.authorId !== state.currentUserId) return null;
        if (state.teams.some((t) => t.postId === postId)) {
          return state.teams.find((t) => t.postId === postId) || null;
        }
        const acceptedApplications = state.applications.filter(
          (a) => a.postId === postId && a.status === 'accepted'
        );
        const acceptedIds = acceptedApplications.map((a) => a.applicantId);

        const now = new Date().toISOString();
        const memberSources: Team['memberSources'] = [
          { userId: post.authorId, role: '队长 / 发起人', joinedAt: now },
          ...acceptedApplications.map((a) => ({
            userId: a.applicantId,
            fromApplication: a.id,
            role: '队员',
            joinedAt: a.reviewedAt || now,
          })),
        ];

        const team: Team = {
          id: uid('t'),
          postId,
          name: `${post.title.slice(0, 12)}小队`,
          goal: post.description.slice(0, 200),
          skillsRequired: post.skillsRequired,
          memberIds: [post.authorId, ...acceptedIds],
          memberSources,
          leaderId: post.authorId,
          status: 'active',
          createdAt: now,
        };
        set({
          teams: [team, ...state.teams],
          posts: state.posts.map((p) => (p.id === postId ? { ...p, status: 'active' as const } : p)),
        });
        return team;
      },

      moveTask: (taskId, status) => {
        set({ tasks: get().tasks.map((t) => (t.id === taskId ? { ...t, status } : t)) });
      },

      addTask: (teamId, data) => {
        const task: Task = {
          ...data,
          id: uid('tk'),
          teamId,
          createdAt: new Date().toISOString(),
        };
        set({ tasks: [task, ...get().tasks] });
        return task;
      },

      sendMessage: (teamId, content) => {
        const msg: ChatMessage = {
          id: uid('msg'),
          teamId,
          senderId: get().currentUserId,
          content,
          createdAt: new Date().toISOString(),
        };
        set({ chatMessages: [...get().chatMessages, msg] });
        return msg;
      },

      completeTeam: (teamId) => {
        const state = get();
        const team = state.teams.find((t) => t.id === teamId);
        if (!team || team.leaderId !== state.currentUserId) return;

        const completedAt = new Date().toISOString();
        const newTeams = state.teams.map((t) =>
          t.id === teamId ? { ...t, status: 'completed' as const, completedAt } : t
        );
        const post = state.posts.find((p) => p.id === team.postId);
        const newPosts = post
          ? state.posts.map((p) => (p.id === post.id ? { ...p, status: 'completed' as const } : p))
          : state.posts;

        const notifs: Notification[] = team.memberIds
          .filter((m) => m !== state.currentUserId)
          .map((m) => ({
            id: uid('n'),
            userId: m,
            type: 'review' as const,
            title: '🎯 项目完成啦',
            content: `「${team.name}」已完成，快去给队友们评价一下吧！`,
            link: `/evaluate/${teamId}`,
            read: false,
            createdAt: completedAt,
          }));

        set({
          teams: newTeams,
          posts: newPosts,
          notifications: [...notifs, ...state.notifications],
          users: state.users.map((u) => {
            if (!team.memberIds.includes(u.id)) return u;
            return {
              ...u,
              completedProjects: u.completedProjects + (team.status !== 'completed' ? 1 : 0),
            };
          }),
        });
      },

      submitReview: (teamId, toUserId, rating, tags, comment) => {
        const state = get();
        const me = state.currentUserId;
        const existing = state.reviews.find((r) => r.teamId === teamId && r.fromUserId === me && r.toUserId === toUserId);
        if (existing) return existing;
        const review: Review = {
          id: uid('r'),
          teamId,
          fromUserId: me,
          toUserId,
          rating,
          tags,
          comment,
          createdAt: new Date().toISOString(),
        };
        const newReviews = [review, ...state.reviews];
        const userReviews = newReviews.filter((r) => r.toUserId === toUserId);
        const avgRating = userReviews.reduce((s, r) => s + r.rating, 0) / userReviews.length;
        const positiveCount = userReviews.filter((r) => r.rating >= 4).length;
        const posRate = userReviews.length ? Math.round((positiveCount / userReviews.length) * 100) : 100;

        set({
          reviews: newReviews,
          users: state.users.map((u) =>
            u.id === toUserId
              ? { ...u, rating: +avgRating.toFixed(1), ratingCount: userReviews.length, positiveRate: posRate }
              : u
          ),
        });
        return review;
      },

      markNotificationRead: (id) => {
        set({ notifications: get().notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) });
      },

      markAllNotificationsRead: () => {
        const me = get().currentUserId;
        set({
          notifications: get().notifications.map((n) => (n.userId === me ? { ...n, read: true } : n)),
        });
      },
    }),
    {
      name: 'teamup-store',
      partialize: (state) => ({
        currentUserId: state.currentUserId,
        users: state.users,
        posts: state.posts,
        applications: state.applications,
        teams: state.teams,
        tasks: state.tasks,
        chatMessages: state.chatMessages,
        reviews: state.reviews,
        notifications: state.notifications,
      }),
    }
  )
);

export type { SceneType };
