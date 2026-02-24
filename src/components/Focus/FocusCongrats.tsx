import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Clock, Calendar, Timer, ArrowRight, RotateCcw, Coffee, Tag, Link2, CheckCircle2 } from 'lucide-react';
import type { FocusSessionStats } from '../../hooks/useFocusTimer';
import type { CalendarEvent } from '../../types';

// ==================== 类型定义 ====================

interface FocusCongratsProps {
  sessionStats: FocusSessionStats;
  todayTotalSeconds: number;
  onReset: () => void;
  tag?: string;
  linkedActivity?: CalendarEvent;
  autoCheckedIn?: boolean;
}

// ==================== 工具函数 ====================

/** 格式化日期为 YYYY年MM月DD日 HH:mm:ss */
function formatFullDateTime(date: Date): string {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return `${y}年${mo}月${d}日 ${h}:${mi}:${s}`;
}

/** 格式化秒数为可读时长 */
function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  let result = '';
  if (h > 0) result += `${h}小时`;
  if (m > 0) result += `${m}分钟`;
  if (s > 0) result += `${s}秒`;
  return result;
}

// ==================== 烟花/庆祝粒子组件 ====================

const Confetti: React.FC = () => {
  // 生成随机粒子
  const particles = useMemo(() => {
    return Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 0.5,
      duration: 1.5 + Math.random() * 1,
      color: ['#3b82f6', '#22c55e', '#eab308', '#ef4444', '#a855f7', '#ec4899'][
        Math.floor(Math.random() * 6)
      ],
      size: 4 + Math.random() * 6,
    }));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map(p => (
        <motion.div
          key={p.id}
          initial={{ y: -20, x: `${p.x}%`, opacity: 1, scale: 0 }}
          animate={{
            y: '120%',
            opacity: [1, 1, 0],
            scale: [0, 1, 0.5],
            rotate: [0, 360],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: 'easeOut',
          }}
          className="absolute rounded-full"
          style={{
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
};

// ==================== 主组件 ====================

const FocusCongrats: React.FC<FocusCongratsProps> = ({
  sessionStats,
  todayTotalSeconds,
  onReset,
  tag,
  linkedActivity,
  autoCheckedIn,
}) => {
  // 格式化时间
  const startTimeStr = sessionStats.startTime
    ? formatFullDateTime(sessionStats.startTime)
    : '--';
  const endTimeStr = sessionStats.endTime
    ? formatFullDateTime(sessionStats.endTime)
    : '--';
  const actualFocusStr = formatDuration(sessionStats.totalWorkSeconds);
  const todayTotalStr = formatDuration(todayTotalSeconds);

  return (
    <div className="relative flex flex-col items-center gap-6">
      {/* 庆祝粒子效果 */}
      <Confetti />

      {/* 奖杯图标 */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: [0, 1.2, 1] }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="relative"
      >
        <div className={`w-24 h-24 rounded-full flex items-center justify-center shadow-2xl ${
          sessionStats.isCompletedOnTime === false 
            ? 'bg-gradient-to-br from-slate-400 to-slate-500 shadow-slate-400/40' 
            : 'bg-gradient-to-br from-amber-400 to-orange-500 shadow-amber-400/40'
        }`}>
          <Trophy className="w-12 h-12 text-white" />
        </div>
        {/* 发光效果 */}
        <motion.div
          animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className={`absolute inset-0 rounded-full ${
            sessionStats.isCompletedOnTime === false ? 'bg-slate-400/20' : 'bg-amber-400/20'
          }`}
        />
      </motion.div>

      {/* 祝贺标题 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="text-center"
      >
        <h2 className={`text-2xl font-bold mb-1 ${sessionStats.isCompletedOnTime === false ? 'text-amber-600' : 'text-gray-900'}`}>
          {sessionStats.isCompletedOnTime === false ? '⌛ 提前结束' : '🎉 太棒了！'}
        </h2>
        <p className="text-gray-500">
          {sessionStats.isCompletedOnTime === false ? '未达到设定的目标时长' : '你完成了一次高效的专注时段'}
        </p>
      </motion.div>

      {/* 标签、模式与活动关联信息 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="w-full max-w-sm flex flex-wrap items-center justify-center gap-2"
      >
        {/* 模式标签 */}
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-sm">
          {sessionStats.mode === 'pomodoro' ? '番茄时钟' : sessionStats.mode === 'countdown' ? '倒计时' : '正计时'}
        </span>
        {tag && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm">
              <Tag className="w-3 h-3" />
              {tag}
            </span>
          )}
          {linkedActivity && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-sm">
              <Link2 className="w-3 h-3" />
              {linkedActivity.title}
            </span>
          )}
          {autoCheckedIn && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-sm">
              <CheckCircle2 className="w-3 h-3" />
              已自动打卡
            </span>
          )}
        </motion.div>

      {/* 时间区间卡片 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="w-full max-w-sm bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-5 border border-blue-100"
      >
        <div className="flex items-center gap-2 text-sm text-blue-600 font-medium mb-3">
          <Calendar className="w-4 h-4" />
          专注时段
        </div>
        <div className="flex items-center gap-3 text-sm">
          <div className="flex-1 text-center">
            <p className="text-xs text-gray-400 mb-1">开始</p>
            <p className="font-semibold text-gray-800 text-xs">{startTimeStr}</p>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
          <div className="flex-1 text-center">
            <p className="text-xs text-gray-400 mb-1">结束</p>
            <p className="font-semibold text-gray-800 text-xs">{endTimeStr}</p>
          </div>
        </div>
      </motion.div>

      {/* 统计数据网格 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="w-full max-w-sm space-y-3"
      >
        {/* 总专注时长（突出显示） */}
        <div className="bg-gradient-to-br from-slate-50 to-gray-100 rounded-xl p-4 border border-slate-200 text-center">
          <div className="flex items-center justify-center gap-1 text-slate-600 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-xs font-medium">总专注时长</span>
          </div>
          <p className="text-xl font-bold text-slate-800">
            {formatDuration(sessionStats.totalWorkSeconds + sessionStats.totalRestSeconds)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* 实际专注时长 */}
          <div className={`bg-gradient-to-br from-primary-50 to-blue-50 rounded-xl p-4 border border-primary-100 ${sessionStats.isCompletedOnTime === false && sessionStats.targetWorkSeconds ? 'text-left col-span-2' : 'text-center'}`}>
            <div className={`flex items-center gap-1 text-primary-600 mb-2 ${sessionStats.isCompletedOnTime === false && sessionStats.targetWorkSeconds ? 'justify-start' : 'justify-center'}`}>
              <Timer className="w-4 h-4" />
              <span className="text-xs font-medium">专注时长</span>
            </div>
            
            {sessionStats.isCompletedOnTime === false && sessionStats.targetWorkSeconds ? (() => {
               const target = sessionStats.targetWorkSeconds;
               const current = sessionStats.totalWorkSeconds;
               const remaining = Math.max(0, target - current);
               const progress = Math.min(100, Math.round((current / target) * 100));
               
               return (
                 <div className="flex flex-col gap-2">
                   <div className="flex items-end justify-between">
                     <p className="text-2xl font-bold text-primary-700">{actualFocusStr}</p>
                     <p className="text-sm font-semibold text-primary-600 bg-primary-100/50 px-2 py-0.5 rounded-md">完成 {progress}%</p>
                   </div>
                   
                   {/* Progress Bar */}
                   <div className="w-full h-2 bg-primary-100 rounded-full overflow-hidden">
                     <motion.div 
                       initial={{ width: 0 }}
                       animate={{ width: `${progress}%` }}
                       transition={{ duration: 1, ease: 'easeOut' }}
                       className="h-full bg-primary-500 rounded-full"
                     />
                   </div>
                   
                   <div className="flex justify-between text-[11px] text-primary-500/80 mt-1 font-medium">
                     <span>目标: {formatDuration(target)}</span>
                     <span>还差: {formatDuration(remaining)}</span>
                   </div>
                 </div>
               );
            })() : (
              <p className="text-lg font-bold text-primary-700">{actualFocusStr}</p>
            )}
          </div>

          {/* 休息时长 */}
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-100 text-center">
            <div className="flex items-center justify-center gap-1 text-green-600 mb-2">
              <Coffee className="w-4 h-4" />
              <span className="text-xs font-medium">休息时长</span>
            </div>
            <p className="text-lg font-bold text-green-700">
              {formatDuration(sessionStats.totalRestSeconds)}
            </p>
          </div>

          {/* 今日累计 */}
          <div className="bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl p-4 border border-purple-100 text-center">
            <div className="flex items-center justify-center gap-1 text-purple-600 mb-2">
              <Clock className="w-4 h-4" />
              <span className="text-xs font-medium">今日累计</span>
            </div>
            <p className="text-lg font-bold text-purple-700">{todayTotalStr}</p>
          </div>

          {/* 完成轮次 */}
          {sessionStats.mode !== 'countdown' && sessionStats.mode !== 'stopwatch' && (
            <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl p-4 border border-amber-100 text-center">
              <div className="flex items-center justify-center gap-1 text-amber-600 mb-2">
                <Trophy className="w-4 h-4" />
                <span className="text-xs font-medium">完成轮次</span>
              </div>
              <p className="text-lg font-bold text-amber-700">{sessionStats.completedRounds} 轮</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* 返回按钮 */}
      <motion.button
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={onReset}
        className="w-full max-w-sm py-3 flex items-center justify-center gap-2 bg-gradient-to-r from-primary-600 to-primary-500 text-white font-bold rounded-2xl shadow-xl shadow-primary-500/30 hover:shadow-primary-500/50 transition-all duration-300"
      >
        <RotateCcw className="w-5 h-5" />
        再来一次
      </motion.button>
    </div>
  );
};

export default FocusCongrats;
