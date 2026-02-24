import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Timer, Clock3, RotateCcw, Hourglass, History } from 'lucide-react';
import { useFocusTimer } from '../../hooks/useFocusTimer';
import { useFocusHistory } from '../../hooks/useFocusHistory';
import { CalendarEvent } from '../../types';
import { formatDate, isEventOnDate } from '../../utils/dateUtils';
import FocusSettings from './FocusSettings';
import FocusTimerView from './FocusTimer';
import FocusCongrats from './FocusCongrats';
import FocusHistoryView from './FocusHistory';
import FocusStats from './FocusStats';
import { BarChart2 } from 'lucide-react';

// ==================== 类型定义 ====================

interface FocusPageProps {
  onBack: () => void;
  events: CalendarEvent[];
  onCheckIn: (eventId: string, date: string) => void;
}

// ==================== 放弃专注界面 ====================

/** 格式化秒数为可读时长 */
function fmtDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}分${s}秒` : `${m}分钟`;
}

const FocusAbandoned: React.FC<{
  totalWorkSeconds: number;
  onReset: () => void;
}> = ({ totalWorkSeconds, onReset }) => (
  <div className="flex flex-col items-center gap-6">
    {/* 沙漏图标 */}
    <motion.div
      initial={{ scale: 0, rotate: -30 }}
      animate={{ scale: [0, 1.15, 1], rotate: [-30, 5, 0] }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="relative"
    >
      <div className="w-24 h-24 bg-gradient-to-br from-slate-200 to-slate-300 rounded-full flex items-center justify-center shadow-xl shadow-slate-300/40">
        <Hourglass className="w-11 h-11 text-slate-500" />
      </div>
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0, 0.3] }}
        transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
        className="absolute inset-0 bg-slate-300/20 rounded-full"
      />
    </motion.div>

    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="text-center"
    >
      <h2 className="text-xl font-bold text-slate-700 mb-1">本次专注未记录</h2>
      <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
        仅专注了 <span className="font-semibold text-slate-500">{fmtDuration(totalWorkSeconds)}</span>，
        不足 3 分钟未记入今日统计
      </p>
    </motion.div>

    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35 }}
      className="w-full max-w-xs bg-gradient-to-br from-amber-50/80 to-orange-50/60 rounded-2xl p-5 border border-amber-100/80 text-center"
    >
      <div className="flex items-center justify-center gap-2 text-amber-600 mb-2">
        <Clock3 className="w-4 h-4" />
        <span className="text-xs font-semibold">小提示</span>
      </div>
      <p className="text-sm text-amber-700/80 leading-relaxed">
        持续专注 3 分钟以上才会记录哦，<br />下次试试坚持更久吧 💪
      </p>
    </motion.div>

    <motion.button
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={onReset}
      className="w-full max-w-xs py-3 flex items-center justify-center gap-2 bg-gradient-to-r from-slate-600 to-slate-700 text-white font-bold rounded-2xl shadow-xl shadow-slate-500/20 hover:shadow-slate-500/40 transition-all duration-300 cursor-pointer"
    >
      <RotateCcw className="w-5 h-5" />
      再试一次
    </motion.button>
  </div>
);

// ==================== 主组件 ====================

const FocusPage: React.FC<FocusPageProps> = ({ onBack, events, onCheckIn }) => {
  const {
    phase,
    timeLeft,
    totalDuration,
    pauseDuration,
    sessionStats,
    todayTotalSeconds,
    phaseBeforePause,
    start,
    pause,
    resume,
    stop,
    skipRest,
    reset,
  } = useFocusTimer();

  const { records, addRecord, deleteRecord, clearAll } = useFocusHistory();

  // UI 状态
  const [autoCheckedIn, setAutoCheckedIn] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const prevPhaseRef = useRef(phase);

  // 今日活动列表
  const todayEvents = useMemo(() => {
    const today = formatDate(new Date());
    return events.filter((e) => isEventOnDate(e, today));
  }, [events]);

  // 关联活动对象
  const linkedActivity = useMemo(() => {
    if (!sessionStats.linkedActivityId) return undefined;
    return events.find((e) => e.id === sessionStats.linkedActivityId);
  }, [events, sessionStats.linkedActivityId]);

  // 监听专注完成 → 自动打卡 + 记录历史
  useEffect(() => {
    const prev = prevPhaseRef.current;
    if (prev !== 'finished' && prev !== 'abandoned' &&
        (phase === 'finished' || phase === 'abandoned')) {
      // 记录到历史
      if (sessionStats.startTime && sessionStats.endTime) {
        addRecord({
          startTime: sessionStats.startTime.toISOString(),
          endTime: sessionStats.endTime.toISOString(),
          totalWorkSeconds: sessionStats.totalWorkSeconds,
          totalRestSeconds: sessionStats.totalRestSeconds,
          totalPauseSeconds: sessionStats.totalPauseSeconds,
          completedRounds: sessionStats.completedRounds,
          mode: sessionStats.mode,
          isCompletedOnTime: sessionStats.isCompletedOnTime,
          targetWorkSeconds: sessionStats.targetWorkSeconds,
          tag: sessionStats.tag,
          linkedActivityId: sessionStats.linkedActivityId,
          linkedActivityTitle: linkedActivity?.title,
          status: (phase === 'finished' && sessionStats.isCompletedOnTime !== false) ? 'finished' : 'abandoned',
        });
      }

      // 自动打卡
      if (phase === 'finished') {
        const { totalWorkSeconds, linkedActivityId } = sessionStats;
        if (linkedActivityId && totalWorkSeconds >= 180) {
          const today = formatDate(new Date());
          onCheckIn(linkedActivityId, today);
          setAutoCheckedIn(true);
        } else {
          setAutoCheckedIn(false);
        }
      } else {
        setAutoCheckedIn(false);
      }
    }
    prevPhaseRef.current = phase;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // 重置
  const handleReset = () => {
    setAutoCheckedIn(false);
    reset();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* 顶部导航 */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onBack}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </motion.button>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center">
                  <Timer className="w-4 h-4 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900">专注</h1>
              </div>
            </div>

            {/* 历史记录/统计按钮 */}
            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => { setShowStats(!showStats); setShowHistory(false); }}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  showStats
                    ? 'bg-blue-100 text-blue-600'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
                title="数据统计"
              >
                <BarChart2 className="w-5 h-5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => { setShowHistory(!showHistory); setShowStats(false); }}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  showHistory
                    ? 'bg-blue-100 text-blue-600'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
                title="历史记录"
              >
                <History className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </motion.header>

        {/* 主内容区 */}
        <main className="flex justify-center">
          <div className="w-full max-w-md">
            <AnimatePresence mode="wait">
              {/* 历史记录面板 */}
              {showHistory ? (
                <motion.div
                  key="history"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <FocusHistoryView
                    records={records}
                    onDelete={deleteRecord}
                    onClearAll={clearAll}
                    onClose={() => setShowHistory(false)}
                  />
                </motion.div>
              ) : (
                <>
                  {/* 空闲状态 → 设置界面 */}
                  {phase === 'idle' && (
                    <motion.div
                      key="settings"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <FocusSettings
                        onStart={start}
                        todayTotalSeconds={todayTotalSeconds}
                        todayEvents={todayEvents}
                      />
                    </motion.div>
                  )}

                  {/* 工作/休息/暂停状态 → 计时器界面 */}
                  {(phase === 'working' || phase === 'resting' || phase === 'paused') && (
                    <motion.div
                      key="timer"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                    >
                      <FocusTimerView
                        phase={phase}
                        timeLeft={timeLeft}
                        totalDuration={totalDuration}
                        pauseDuration={pauseDuration}
                        sessionStats={sessionStats}
                        phaseBeforePause={phaseBeforePause}
                        onPause={pause}
                        onResume={resume}
                        onStop={stop}
                        onSkipRest={skipRest}
                      />
                    </motion.div>
                  )}

                  {/* 完成状态 → 祝贺界面 */}
                  {phase === 'finished' && (
                    <motion.div
                      key="congrats"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                    >
                      <FocusCongrats
                        sessionStats={sessionStats}
                        todayTotalSeconds={todayTotalSeconds}
                        onReset={handleReset}
                        tag={sessionStats.tag}
                        linkedActivity={linkedActivity}
                        autoCheckedIn={autoCheckedIn}
                      />
                    </motion.div>
                  )}

                  {/* 放弃状态 → 未达标提示界面 */}
                  {phase === 'abandoned' && (
                    <motion.div
                      key="abandoned"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                    >
                      <FocusAbandoned
                        totalWorkSeconds={sessionStats.totalWorkSeconds}
                        onReset={handleReset}
                      />
                    </motion.div>
                  )}
                </>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* 独立渲染的统计面板：右侧滑入，左侧滑出 */}
      <AnimatePresence>
        {showStats && (
          <motion.div
            key="stats-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-[100]"
          >
            <FocusStats
              records={records}
              onClose={() => setShowStats(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FocusPage;
