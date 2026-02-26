# Activity Calendar (活动日历)

Activity Calendar 是一款功能丰富的个人活动与时间追踪应用。提供从多视角观测日程、管理习惯打卡、以及进行专注时间计时的全方位体验。

## ✨ 主要功能 (Key Features)

- **多重视角浏览 (Multi-View Calendar)**
  - **月视图 (Month View):**
    - **日历模式:** 传统的日历展示，色彩区分不同活动。
    - **打卡追踪 (Habit Matrix):** 直观呈现当月各项习惯/活动的打卡状态（成功、漏打卡、计划中）。
    - **时长概览 (Duration Overview):** 以时间轴的形式跨越几天或几周展示中长期事件（支持列表展现和连续日历展现）。
  - **日视图 (Day View):**
    - **时间轴 (Timeline):** 以垂直时间线的方式列出当天的活动。
    - **打卡列表 (Checklist):** 简约的任务列表，便于快速勾选完成状态。
    - **时间表 (Schedule):** 类似 Outlook/Google Calendar 的块状时间表视图，可视化展示时间分配及冲突。

- **灵活的活动管理 (Event Management)**
  - 支持创建全天活动或特定时间段活动。
  - 为不同活动分配不同颜色以示区分。
  - 支持在日历视图中直接点击进行快速打卡和状态切换。
  - 独立的活动管理中心（List Todo），可集中查看、编辑、删除所有进行中或已完成的活动。

- **强大的专注计时器 (Focus Timer)**
  - 提供三种专注模式：
    - **番茄时钟 (Pomodoro):** 经典的设定时长，倒数自律。
    - **倒计时 (Countdown):** 自定义目标时长进行倒数。
    - **正计时 (Stopwatch):** 随意开启，记录直至手动停止的专注时间。
  - 支持关联专注记录至特定的活动/标签。
  - 防触碰与二次确认体验（取消和跳过休息等功能皆有弹窗防止误触）。
  - 不足3分钟的专注会被标记为"放弃"（Abandoned）并不计入核心统计，鼓励高质量专注。

- **详尽的数据统计 (Focus Statistics)**
  - 时段维度（日/周/月/年）切换，查看时间投入趋势图表。
  - 核心指标一目了然：累计专注时长、专注次数、单次最长、最长连续专注。
  - 按时完成率分析以及基于颜色的饼状图展示各大标签的时间占比分布。
  - 每日时段柱状图，直观展现您在24小时内哪些时段最为专注。

- **智能的偏好设置 (Smart Settings)**
  - 记忆用户视角的自定义默认项，包含：默认进入月视图还是日视图；各项子视图的默认打开模式等。所有设置均保存至本地，刷新不丢失。

## 🛠️ 技术栈 (Tech Stack)

该项目基于现代化的前端生态构建：

- **核心框架:** [React 19](https://react.dev/)
- **构建工具:** [Create React App (Webpack)](https://create-react-app.dev/) / TypeScript
- **样式与UI框架:**
  - [Tailwind CSS 3](https://tailwindcss.com/) - 原子化 CSS 框架，支持快速构建灵动、响应式的界面。
  - [Framer Motion](https://www.framer.com/motion/) - 强大的 React 物理形变和微动效动画库。
  - [Lucide React](https://lucide.dev/) - 美观且轻量的图标集合。
- **日期处理:** [date-fns](https://date-fns.org/) - 现代的 JavaScript 日期实用程序库。
- **状态管理:** React Hooks (`useState`, `useMemo`, `useCallback`, `useEffect`) 配合自定义 Hooks (如 `useEvents`, `useFocusHistory`) 及 `LocalStorage` 进行数据持久化。

## 🚀 快速开始 (Getting Started)

### 环境要求

- Node.js (推荐 v16+ 或 v18+)
- npm 或 yarn

### 安装步骤

1. 克隆进入项目目录:

   ```bash
   cd activity-calendar
   ```

2. 安装依赖包:

   ```bash
   npm install
   ```

3. 启动开发服务器:

   ```bash
   npm start
   ```

   _应用将在 `http://localhost:3000` 运行。_

4. 打包生产版本:
   ```bash
   npm run build
   ```

## 📝 约定与注意

- _项目大部分UI经过精细设计，使用了圆角、渐变、阴影以及基于 Framer Motion 的布局过渡动画体验，建议在现代主流浏览器下运行获取最佳体验。_
- _所有用户数据（事件、打卡记录、专注历史、设置项等）均通过 Web Storage (Local Storage) 保存在本地浏览器中，无需配置后端数据库即可开箱即用。_
