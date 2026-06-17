
## 1. 架构设计

```mermaid
flowchart LR
    subgraph "前端 (React 18 + TypeScript)"
        A["UI 组件层<br>Pages + Components"]
        B["状态管理层<br>Zustand Stores"]
        C["路由层<br>React Router"]
        D["工具函数层<br>Hooks + Utils"]
    end
    
    subgraph "数据层"
        E["Mock 数据模块<br>src/mock/"]
        F["类型定义层<br>shared/types.ts"]
    end
    
    subgraph "样式层"
        G["Tailwind CSS 3<br>设计令牌系统"]
        H["全局样式<br>animations + themes"]
    end
    
    A --> C
    A --> B
    B --> E
    B --> F
    A --> G
    D --> F
    H --> G
```

---

## 2. 技术选型说明

| 层面 | 技术栈 | 说明 |
|------|--------|------|
| 框架 | React 18 + TypeScript | 类型安全的组件化开发 |
| 构建工具 | Vite 5 | 快速启动、HMR 热更新 |
| 路由 | React Router DOM 6 | 声明式路由、嵌套路由 |
| 状态管理 | Zustand | 轻量级、无样板代码、支持 persist |
| 样式 | Tailwind CSS 3 | 原子化 CSS，自定义设计令牌 |
| 图标 | Lucide React | 统一风格的线条图标库 |
| 后端 | 无（纯前端 Mock） | 使用 Zustand + Mock 数据模拟后端 |
| 数据持久化 | localStorage（通过 zustand persist） | 刷新不丢失数据 |

---

## 3. 路由定义

| 路由路径 | 页面组件 | 用途 |
|----------|----------|------|
| `/` | HomePage | 首页：招募帖广场 + 筛选 + 推荐 |
| `/create` | CreatePostPage | 发布招募帖表单页 |
| `/post/:id` | PostDetailPage | 招募帖详情：查看 + 申请 + 审核 |
| `/team/:id` | TeamSpacePage | 小队空间：任务板 + 聊天 |
| `/profile/:id?` | ProfilePage | 个人主页（无 ID 查看自己） |
| `/evaluate/:teamId` | EvaluatePage | 项目完成后互相评价页 |

---

## 4. API 定义（纯前端 Mock，无需后端）

所有"API"通过 Zustand Store + Mock 数据封装为 Action 方法调用，模拟异步延迟。

### 4.1 TypeScript 类型核心定义

```typescript
// shared/types.ts

export type SceneType = 'gaming' | 'sports' | 'startup' | 'competition' | 'other';

export interface Skill {
  id: string;
  name: string;
  category: string;
}

export interface User {
  id: string;
  nickname: string;
  avatar: string;
  city: string;
  bio: string;
  skills: string[];         // 技能名称数组
  rating: number;           // 平均评分 0-5
  ratingCount: number;      // 收到的评价数
  positiveRate: number;     // 好评率 0-100
  totalProjects: number;    // 参与项目总数
  completedProjects: number;
  createdAt: string;
}

export interface RecruitPost {
  id: string;
  scene: SceneType;
  title: string;
  description: string;
  city: string;
  skillsRequired: string[]; // 技能标签
  maxMembers: number;       // 包括发起人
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

export interface Team {
  id: string;
  postId: string;
  name: string;
  memberIds: string[];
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
  rating: number;           // 1-5
  tags: string[];           // e.g. ['靠谱', '沟通好']
  comment: string;
  createdAt: string;
}

export interface ProjectHistory {
  id: string;               // teamId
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
```

---

## 5. 服务端架构（不适用，纯前端 Mock）

本项目采用纯前端实现，所有数据通过 Zustand Store 管理并持久化到 localStorage，不使用后端服务。

---

## 6. 数据模型

### 6.1 实体关系图 (ER)

```mermaid
erDiagram
    User ||--o{ RecruitPost : "发布"
    User ||--o{ Application : "申请"
    RecruitPost ||--o{ Application : "收到"
    RecruitPost ||--o| Team : "生成"
    Team ||--|{ User : "成员"
    Team ||--o{ Task : "包含"
    Team ||--o{ ChatMessage : "产生"
    Team ||--o{ Review : "触发"
    User ||--o{ Review : "发出/收到"
    User ||--o{ ProjectHistory : "积累"
```

### 6.2 数据初始化（Mock 种子数据）

通过 `src/mock/seedData.ts` 初始化以下数据：
- **User**：8-10 个模拟用户（不同城市、不同技能组合、不同好评率）
- **Skill**：预置技能库（游戏类、运动类、创业类、参赛类各 8-10 个）
- **RecruitPost**：10-15 条招募帖（覆盖所有场景类型）
- **Application**：每个帖子 2-4 条申请
- **Team**：2-3 个已形成的小队（含任务和聊天消息）
- **Task**：每个小队 4-6 个任务（分布在三种状态）
- **ChatMessage**：每个小队 8-12 条聊天记录
- **Review**：部分用户收到的评价
- **WeeklyRecommend**：本周的推荐列表
