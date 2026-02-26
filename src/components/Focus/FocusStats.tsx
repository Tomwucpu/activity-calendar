import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, ChevronRight, X, Target, Award,
  Activity, Tag, BarChart2, PieChart, TrendingUp, TrendingDown,
  Layers, Zap, Coffee, Calendar as CalendarIcon
} from 'lucide-react';
import type { FocusHistoryRecord } from '../../hooks/useFocusHistory';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays, subWeeks, subMonths, subYears, format, eachDayOfInterval, isSameDay } from 'date-fns';

// ==================== 工具函数 ====================

function fmtDuration(seconds: number): string {
  if (seconds === 0) return '0秒';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0 && m > 0) return `${h}小时${m}分`;
  if (h > 0) return `${h}小时`;
  if (m > 0) return `${m}分钟`;
  return `${seconds}秒`;
}

// 颜色映射
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f43f5e'];

// ==================== 组件属性 ====================

interface FocusStatsProps {
  records: FocusHistoryRecord[];
  onClose: () => void;
}

type ViewMode = 'day' | 'week' | 'month' | 'year';

// ==================== 主组件 ====================

const FocusStats: React.FC<FocusStatsProps> = ({ records, onClose }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('day');
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [showAllTags, setShowAllTags] = useState(false);

  // ========== 日期范围计算 ==========

  const { periodStart, periodEnd, prevPeriodStart, prevPeriodEnd, dateLabel, isCurrentPeriod } = useMemo(() => {
    let pStart: Date, pEnd: Date, prevStart: Date, prevEnd: Date, label: string;
    const now = new Date();

    if (viewMode === 'day') {
      pStart = currentDate;
      pEnd = currentDate;
      prevStart = subDays(currentDate, 1);
      prevEnd = subDays(currentDate, 1);
      label = isSameDay(currentDate, now) ? '今天' : format(currentDate, 'yyyy-MM-dd');
    } else if (viewMode === 'week') {
      pStart = startOfWeek(currentDate, { weekStartsOn: 1 });
      pEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
      prevStart = subWeeks(pStart, 1);
      prevEnd = subWeeks(pEnd, 1);
      label = `${format(pStart, 'MM/dd')} - ${format(pEnd, 'MM/dd')}`;
    } else if (viewMode === 'month') {
      pStart = startOfMonth(currentDate);
      pEnd = endOfMonth(currentDate);
      prevStart = subMonths(pStart, 1);
      prevEnd = endOfMonth(prevStart);
      label = format(currentDate, 'yyyy年MM月');
    } else { // year
      pStart = startOfYear(currentDate);
      pEnd = endOfYear(currentDate);
      prevStart = subYears(pStart, 1);
      prevEnd = endOfYear(prevStart);
      label = format(currentDate, 'yyyy年');
    }

    // 判断是否在当前期
    let isCurrent = false;
    if (viewMode === 'day') isCurrent = isSameDay(currentDate, now);
    else if (viewMode === 'week') isCurrent = now >= pStart && now <= pEnd;
    else if (viewMode === 'month') isCurrent = currentDate.getMonth() === now.getMonth() && currentDate.getFullYear() === now.getFullYear();
    else isCurrent = currentDate.getFullYear() === now.getFullYear();

    return {
      periodStart: pStart,
      periodEnd: pEnd,
      prevPeriodStart: prevStart,
      prevPeriodEnd: prevEnd,
      dateLabel: label,
      isCurrentPeriod: isCurrent
    };
  }, [currentDate, viewMode]);

  const pStartStr = format(periodStart, 'yyyy-MM-dd');
  const pEndStr = format(periodEnd, 'yyyy-MM-dd');
  const prevStartStr = format(prevPeriodStart, 'yyyy-MM-dd');
  const prevEndStr = format(prevPeriodEnd, 'yyyy-MM-dd');

  // ========== 数据计算 ==========

  const {
    totalSeconds,
    prevTotalSeconds,
    sessionCount,
    maxSession,
    avgSession,
    onTimeCount,
    earlyCount,
    prevOnTimeRate,
    tagStats,
    timeDistribution,
    distributionLabels,
    continuousDuration,
    earliestTime,
    latestTime,
    modePref,
  } = useMemo(() => {
    // 基础过滤
    const finishedOnly = records.filter(r => r.status === 'finished');
    
    // 获取当期与前一期的记录
    const currentList = finishedOnly.filter(r => {
      const d = r.startTime.substring(0, 10);
      return d >= pStartStr && d <= pEndStr;
    });
    
    const prevList = finishedOnly.filter(r => {
      const d = r.startTime.substring(0, 10);
      return d >= prevStartStr && d <= prevEndStr;
    });

    // 核心指标
    const tTotal = currentList.reduce((sum, r) => sum + r.totalWorkSeconds, 0);
    const yTotal = prevList.reduce((sum, r) => sum + r.totalWorkSeconds, 0);
    const count = currentList.length;
    const maxS = currentList.length > 0 ? Math.max(...currentList.map(r => r.totalWorkSeconds)) : 0;
    const avgS = count > 0 ? Math.floor(tTotal / count) : 0;

    // 完成状态（提前 vs 按时）
    const onTime = currentList.filter(r => r.isCompletedOnTime).length;
    const early = currentList.filter(r => r.isCompletedOnTime === false).length; 
    const pOnTime = prevList.filter(r => r.isCompletedOnTime).length;
    const pRate = prevList.length > 0 ? (pOnTime / prevList.length) * 100 : 0;

    // 标签统计
    const tMap: Record<string, number> = {};
    currentList.forEach(r => {
      const t = r.tag || '无标签';
      tMap[t] = (tMap[t] || 0) + r.totalWorkSeconds;
    });
    const tagList = Object.entries(tMap)
      .map(([name, dur]) => ({ name, duration: dur, percent: dur / tTotal }))
      .sort((a, b) => b.duration - a.duration);

    // 时段分布
    let distLabels: string[] = [];
    let distData: number[] = [];

    if (viewMode === 'day') {
      distData = Array(24).fill(0);
      distLabels = Array.from({length: 24}, (_, i) => `${i}:00`);
      currentList.forEach(r => {
        const startH = new Date(r.startTime).getHours();
        distData[startH] += Math.floor(r.totalWorkSeconds / 60); 
      });
    } else if (viewMode === 'week') {
      distData = Array(7).fill(0);
      distLabels = ['一', '二', '三', '四', '五', '六', '日'];
      currentList.forEach(r => {
        let dayOfWeek = new Date(r.startTime).getDay(); // 0 is Sunday
        dayOfWeek = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // 0 is Monday
        distData[dayOfWeek] += Math.floor(r.totalWorkSeconds / 60);
      });
    } else if (viewMode === 'month') {
      const daysInMonth = eachDayOfInterval({ start: periodStart, end: periodEnd });
      distData = Array(daysInMonth.length).fill(0);
      distLabels = daysInMonth.map(d => format(d, 'd'));
      currentList.forEach(r => {
        const d = new Date(r.startTime).getDate() - 1;
        if (d >= 0 && d < distData.length) {
          distData[d] += Math.floor(r.totalWorkSeconds / 60);
        }
      });
    } else { // year
      distData = Array(12).fill(0);
      distLabels = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
      currentList.forEach(r => {
        const monthStr = r.startTime.substring(5, 7);
        const month = parseInt(monthStr, 10) - 1;
        if (month >= 0 && month < 12) {
          distData[month] += Math.floor(r.totalWorkSeconds / 60);
        }
      });
    }

    // 连续专注时长
    let maxContinuous = 0;
    if (currentList.length > 0) {
      const sorted = [...currentList].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
      let currentSeq = sorted[0].totalWorkSeconds;
      let lastEnd = new Date(sorted[0].endTime).getTime();
      maxContinuous = currentSeq;

      for (let i = 1; i < sorted.length; i++) {
        const startT = new Date(sorted[i].startTime).getTime();
        const gapMins = (startT - lastEnd) / 60000;
        if (gapMins <= 15) {
          currentSeq += sorted[i].totalWorkSeconds;
        } else {
          currentSeq = sorted[i].totalWorkSeconds;
        }
        lastEnd = new Date(sorted[i].endTime).getTime();
        if (currentSeq > maxContinuous) maxContinuous = currentSeq;
      }
    }

    // 最早最晚
    let earliest = '--:--';
    let latest = '--:--';
    if (currentList.length > 0) {
      const sortedByStart = [...currentList].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
      const first = new Date(sortedByStart[0].startTime);
      earliest = viewMode === 'day' ? format(first, 'HH:mm') : format(first, 'yyyy-MM-dd HH:mm');
      
      const sortedByEnd = [...currentList].sort((a, b) => new Date(a.endTime).getTime() - new Date(b.endTime).getTime());
      const last = new Date(sortedByEnd[sortedByEnd.length - 1].endTime);
      latest = viewMode === 'day' ? format(last, 'HH:mm') : format(last, 'yyyy-MM-dd HH:mm');
    }

    // 模式偏好
    const modeCounts = { pomodoro: 0, countdown: 0, stopwatch: 0 };
    currentList.forEach(r => {
      if (r.mode) modeCounts[r.mode]++;
      else modeCounts.pomodoro++; // fallback
    });
    let topMode = '无记录';
    let maxM = 0;
    if (modeCounts.pomodoro > maxM) { maxM = modeCounts.pomodoro; topMode = '番茄时钟'; }
    if (modeCounts.countdown > maxM) { maxM = modeCounts.countdown; topMode = '倒计时'; }
    if (modeCounts.stopwatch > maxM) { maxM = modeCounts.stopwatch; topMode = '正计时'; }

    return {
      totalSeconds: tTotal,
      prevTotalSeconds: yTotal,
      sessionCount: count,
      maxSession: maxS,
      avgSession: avgS,
      onTimeCount: onTime,
      earlyCount: early,
      prevOnTimeRate: pRate,
      tagStats: tagList,
      timeDistribution: distData,
      distributionLabels: distLabels,
      continuousDuration: maxContinuous,
      earliestTime: earliest,
      latestTime: latest,
      modePref: maxM > 0 ? topMode : '无记录',
    };
  }, [records, viewMode, pStartStr, pEndStr, prevStartStr, prevEndStr, periodStart, periodEnd]);

  // ========== UI 辅助变量 ==========

  const totalCompleted = onTimeCount + earlyCount;
  const currentRate = totalCompleted > 0 ? (onTimeCount / totalCompleted) * 100 : 0;
  
  const diffTotal = totalSeconds - prevTotalSeconds;
  const isTotalUp = diffTotal >= 0;
  
  const diffRate = currentRate - prevOnTimeRate;
  const isRateUp = diffRate >= 0;

  // ========== 动作 ==========

  const handlePrev = () => {
    if (viewMode === 'day') setCurrentDate(subDays(currentDate, 1));
    else if (viewMode === 'week') setCurrentDate(subWeeks(currentDate, 1));
    else if (viewMode === 'month') setCurrentDate(subMonths(currentDate, 1));
    else setCurrentDate(subYears(currentDate, 1));
  };
  
  const handleNext = () => {
    if (viewMode === 'day') setCurrentDate(subDays(currentDate, -1));
    else if (viewMode === 'week') setCurrentDate(subWeeks(currentDate, -1));
    else if (viewMode === 'month') setCurrentDate(subMonths(currentDate, -1));
    else setCurrentDate(subYears(currentDate, -1));
  };

  const handleModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    setCurrentDate(new Date()); 
  };

  // ========== 渲染图表 ==========

  // ========== 渲染图表 ==========
  
  const TABS: { id: ViewMode; label: string }[] = [
    { id: 'day', label: '日' },
    { id: 'week', label: '周' },
    { id: 'month', label: '月' },
    { id: 'year', label: '年' },
  ];

  return (
    <div className="w-full h-full bg-gray-50 flex flex-col shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="shrink-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 py-4 flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-blue-500" />
          专注统计
        </h2>
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onClose} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-500 transition-colors">
          <X className="w-5 h-5" />
        </motion.button>
      </div>

      <div className="flex-1 overflow-y-auto pb-20">
        <div className="p-5 space-y-6 max-w-lg mx-auto">
          
          {/* 模式切换 */}
          <div className="bg-gray-200/50 p-1 rounded-xl flex relative w-full mb-2">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleModeChange(tab.id)}
                className={`relative flex-1 py-1.5 text-sm font-medium z-10 transition-colors duration-300 ${
                  viewMode === tab.id ? 'text-gray-800' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {viewMode === tab.id && (
                  <motion.div
                    layoutId="activeTabBadge"
                    className="absolute inset-0 bg-white rounded-lg shadow-sm border border-gray-200/50"
                    initial={false}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                )}
                <span className="relative z-20">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* 日期选择 */}
          <div className="flex items-center justify-between bg-white rounded-2xl p-2 shadow-sm border border-gray-100 transition-transform active:scale-[0.99]">
            <button onClick={handlePrev} className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 text-center font-semibold text-gray-700 select-none flex items-center justify-center gap-2">
              <CalendarIcon className="w-4 h-4 text-blue-500/70" />
              {dateLabel}
            </div>
            <button onClick={handleNext} disabled={isCurrentPeriod} className={`p-2 rounded-xl transition-colors ${isCurrentPeriod ? 'text-gray-200 cursor-not-allowed' : 'text-gray-400 hover:text-blue-500 hover:bg-blue-50'}`}>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* 核心指标 2x2 网格 */}
          <div className="grid grid-cols-2 gap-3">
            {/* 累计时长 */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 p-4 rounded-2xl cursor-default hover:shadow-md transition-shadow">
              <div className="text-sm font-medium text-blue-600 mb-1">累计专注</div>
              <div className="text-2xl font-bold text-blue-900 mb-2">{fmtDuration(totalSeconds)}</div>
              <div className={`text-xs flex items-center gap-1 ${isTotalUp ? 'text-green-600' : 'text-amber-600'}`}>
                {isTotalUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                与上一期比 {isTotalUp ? '多' : '少'} {fmtDuration(Math.abs(diffTotal))}
              </div>
            </div>
            
            {/* 专注次数 */}
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 p-4 rounded-2xl cursor-default hover:shadow-md transition-shadow">
              <div className="text-sm font-medium text-emerald-600 mb-1">专注次数</div>
              <div className="text-2xl font-bold text-emerald-900 mb-2">{sessionCount} <span className="text-sm font-normal">次</span></div>
              <div className="text-xs text-emerald-600/70 flex items-center gap-1">
                 平均 {fmtDuration(avgSession)} / 次
              </div>
            </div>
            
            {/* 最长单次 */}
            <div className="bg-white border border-gray-150 p-4 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
              <div className="text-sm font-medium text-gray-500 mb-1">单次最长</div>
              <div className="text-xl font-bold text-gray-800">{fmtDuration(maxSession)}</div>
            </div>
            
            {/* 连续专注 */}
            <div className="bg-white border border-gray-150 p-4 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
              <div className="text-sm font-medium text-gray-500 mb-1">最长连续专注</div>
              <div className="text-xl font-bold text-gray-800">{fmtDuration(continuousDuration)}</div>
            </div>
          </div>

          {/* 专注真实完成率 */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-150 relative overflow-hidden group">
            <div className="flex justify-between items-end mb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Target className="w-4 h-4 text-rose-500" />
                  <span className="text-sm font-bold text-gray-700">专注真实完成率</span>
                </div>
                <div className="text-3xl font-extrabold text-gray-800">{currentRate.toFixed(0)}<span className="text-lg text-gray-400">%</span></div>
              </div>
              <div className={`text-sm flex items-center gap-1 ${isRateUp ? 'text-green-500' : 'text-amber-500'}`}>
                {isRateUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                {Math.abs(diffRate).toFixed(1)}% vs 上一期
              </div>
            </div>

            <div className="h-4 bg-gray-100 rounded-full overflow-hidden flex transform transition-transform group-hover:scale-[1.02]">
              {totalCompleted > 0 && (
                <>
                  <motion.div initial={{ width: 0 }} animate={{ width: `${currentRate}%` }} transition={{ duration: 1, type: "spring" }} className="bg-gradient-to-r from-rose-400 to-rose-500 h-full" />
                  <motion.div initial={{ width: 0 }} animate={{ width: `${100 - currentRate}%` }} transition={{ duration: 1, type: "spring" }} className="bg-rose-200 h-full" />
                </>
              )}
              {totalCompleted === 0 && <div className="w-full bg-gray-100" />}
            </div>
            <div className="flex justify-between mt-2 text-xs text-gray-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500"></span> 按时完成 {onTimeCount}次</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-200"></span> 提前完成 {earlyCount}次</span>
            </div>
          </div>

          {/* 属性展示 2列*/}
          {['day', 'week', 'month', 'year'].includes(viewMode) && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white p-3 rounded-xl flex items-center gap-3 border border-gray-150 cursor-default hover:shadow-sm transition-shadow">
                <div className="bg-indigo-100 p-2 rounded-lg text-indigo-500"><Tag className="w-4 h-4" /></div>
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">最多专注标签</p>
                  <p className="text-sm font-bold text-gray-700 truncate max-w-[80px]">{tagStats[0]?.name || '暂无'}</p>
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl flex items-center gap-3 border border-gray-150 cursor-default hover:shadow-sm transition-shadow">
                <div className="bg-orange-100 p-2 rounded-lg text-orange-500"><Layers className="w-4 h-4" /></div>
                <div>
                  <p className="text-[10px] text-gray-400 font-medium">模式偏好</p>
                  <p className="text-sm font-bold text-gray-700">{modePref}</p>
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl flex items-center gap-3 border border-gray-150 cursor-default hover:shadow-sm transition-shadow">
                <div className="bg-cyan-100 p-2 rounded-lg text-cyan-500"><Zap className="w-4 h-4" /></div>
                <div className="min-w-0">
                  <p className="text-[10px] text-gray-400 font-medium">最早开始</p>
                  <p className={`font-bold text-gray-700 truncate ${earliestTime.length > 5 ? 'text-xs tracking-tight' : 'text-sm'}`}>{earliestTime}</p>
                </div>
              </div>
              <div className="bg-white p-3 rounded-xl flex items-center gap-3 border border-gray-150 cursor-default hover:shadow-sm transition-shadow">
                <div className="bg-purple-100 p-2 rounded-lg text-purple-500"><Coffee className="w-4 h-4" /></div>
                <div className="min-w-0">
                  <p className="text-[10px] text-gray-400 font-medium">最晚结束</p>
                  <p className={`font-bold text-gray-700 truncate ${latestTime.length > 5 ? 'text-xs tracking-tight' : 'text-sm'}`}>{latestTime}</p>
                </div>
              </div>
            </div>
          )}

          {/* 标签占比分布 */}
          {tagStats.length > 0 && (
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-150">
              <div className="flex items-center gap-2 mb-6">
                <PieChart className="w-4 h-4 text-indigo-500" />
                <span className="text-sm font-bold text-gray-700">标签占比分布</span>
              </div>

              <div className="flex flex-col items-center">
                {/* Pie Chart SVG */}
                <div className="relative w-40 h-40 mb-6 drop-shadow-md hover:scale-105 transition-transform duration-300">
                  <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                    {(() => {
                      let currentPiePercent = 0;
                      const CIRCUMFERENCE = 157.08; // 2 * PI * r(25)
                      return tagStats.map((tag, i) => {
                        const strokeDasharray = `${tag.percent * CIRCUMFERENCE} ${CIRCUMFERENCE}`; 
                        const strokeDashoffset = -(currentPiePercent * CIRCUMFERENCE);
                        currentPiePercent += tag.percent;
                        return (
                          <circle
                            key={tag.name}
                            cx="50" cy="50" r="25"
                            fill="transparent"
                            stroke={COLORS[i % COLORS.length]}
                            strokeWidth="50"
                            strokeDasharray={strokeDasharray}
                            strokeDashoffset={strokeDashoffset}
                            className="transition-all duration-500 ease-out hover:opacity-80 cursor-pointer"
                          />
                        );
                      });
                    })()}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white rounded-full m-8 shadow-inner">
                    <span className="text-xs text-gray-400">总计</span>
                    <span className="text-sm font-bold text-gray-700 truncate max-w-[80px] text-center">{fmtDuration(totalSeconds)}</span>
                  </div>
                </div>

                {/* 标签列表 */}
                <div className="w-full space-y-3">
                  <AnimatePresence>
                    {tagStats.slice(0, showAllTags ? tagStats.length : Math.min(3, tagStats.length)).map((tag, i) => (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        key={tag.name} 
                        className="flex flex-col gap-1 overflow-hidden"
                      >
                        <div className="flex justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                            <span className="font-medium text-gray-700 truncate max-w-[120px]">{tag.name}</span>
                            {i === 0 && <Award className="w-3 h-3 text-amber-500 ml-1 shrink-0" />}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-gray-800 shrink-0">{fmtDuration(tag.duration)}</span>
                            <span className="w-10 text-right text-gray-400 text-xs shrink-0">{(tag.percent * 100).toFixed(1)}%</span>
                          </div>
                        </div>
                        {/* 细横条 */}
                        <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }} animate={{ width: `${tag.percent * 100}%` }}
                            transition={{ duration: 0.8, delay: i * 0.1 }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: COLORS[i % COLORS.length] }}
                          />
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {tagStats.length > 3 && (
                    <button onClick={() => setShowAllTags(!showAllTags)} className="w-full py-2 text-xs font-medium text-blue-500 hover:bg-blue-50 rounded-lg transition-colors mt-2">
                      {showAllTags ? '收起排名' : '查看全部排名'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 动态时间段分布图 */}
          {(() => {
            const maxMins = Math.max(...timeDistribution, 1);
            const activeMins = timeDistribution.filter(m => m > 0);
            const avgMins = activeMins.length > 0 ? (activeMins.reduce((a, b) => a + b, 0) / activeMins.length) : 0;
            const avgHeightPercent = (maxMins > 0) ? (avgMins / maxMins) * 100 : 0;
            
            return (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-150 relative cursor-default">
                <div className="flex items-center gap-2 mb-6">
                  <Activity className="w-4 h-4 text-teal-500" />
                  <span className="text-sm font-bold text-gray-700">
                    {viewMode === 'day' ? '24h 专注时段分布' : 
                     viewMode === 'week' ? '本周专注分布' : 
                     viewMode === 'month' ? '本月专注分布' : '全年专注分布'} (分钟)
                  </span>
                </div>
                
                <div className="flex">
                  {/* Y Axis */}
                  <div className="flex flex-col justify-between items-end text-[10px] text-gray-400 font-medium select-none pr-3 pb-[1px]" style={{ height: '140px' }}>
                    <span className="leading-none">{maxMins}</span>
                    <span className="leading-none">{Math.round(maxMins / 2)}</span>
                    <span className="leading-none">0</span>
                  </div>
                  
                  {/* Chart Area */}
                  <div className="flex-1 flex flex-col min-w-0">
                    {/* Bars Container */}
                    <div className="h-[140px] flex items-end justify-between gap-[1px] sm:gap-[2px] relative border-b border-gray-100">
                      {/* Average Line */}
                      {avgMins > 0 && (
                        <div 
                          className="absolute left-0 right-0 border-t border-dashed border-teal-500/50 pointer-events-none z-10 flex"
                          style={{ bottom: `${avgHeightPercent}%` }}
                        >
                           <span className="absolute bottom-1 left-1 text-[9px] sm:text-[10px] text-teal-600 bg-white/90 px-1 py-0.5 font-medium rounded shadow-sm border border-teal-100 whitespace-nowrap">
                             均 {Math.round(avgMins)}
                           </span>
                        </div>
                      )}
                      
                      {timeDistribution.map((mins, idx) => {
                        const heightPercent = (mins / maxMins) * 100;
                        return (
                          <div key={idx} className="group flex flex-col items-center flex-1 h-full justify-end relative">
                            {/* Tooltip */}
                            {mins > 0 && (
                              <div className="opacity-0 group-hover:opacity-100 absolute -top-10 bg-gray-900 text-white text-[10px] py-1 px-2 rounded pointer-events-none whitespace-nowrap z-20 shadow-lg transition-opacity flex flex-col items-center">
                                <span className="text-gray-300 mx-1">{distributionLabels[idx]}</span>
                                <span className="font-bold">{mins} min</span>
                              </div>
                            )}
                            <motion.div 
                              key={`${viewMode}-${idx}`}
                              initial={{ height: 0 }} 
                              animate={{ height: `${heightPercent}%` }} 
                              transition={{ duration: 0.6, type: "spring", bounce: 0.2 }}
                              className="w-full bg-teal-400 rounded-t-sm group-hover:bg-teal-500 transition-colors cursor-pointer"
                              style={{ minHeight: mins > 0 ? '2px' : '0' }}
                            />
                          </div>
                        );
                      })}
                    </div>
                    
                    {/* X Axis Labels */}
                    <div className="flex items-start justify-between gap-[1px] sm:gap-[2px] mt-2 h-4">
                      {timeDistribution.map((mins, idx) => {
                        let showLabel = true;
                        if (viewMode === 'day' && idx % 4 !== 0) showLabel = false;
                        if (viewMode === 'month' && parseInt(distributionLabels[idx]) % 5 !== 0 && idx !== 0 && idx !== timeDistribution.length - 1) showLabel = false;
                        return (
                          <div key={`label-${idx}`} className="flex-1 flex justify-center">
                            <span className="text-[8px] sm:text-[10px] text-gray-400 whitespace-nowrap overflow-visible">
                              {showLabel ? distributionLabels[idx] : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

        </div>
      </div>
    </div>
  );
};

export default FocusStats;
