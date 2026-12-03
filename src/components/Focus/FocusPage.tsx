import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Timer, Clock3, RotateCcw, Hourglass, History, BarChart2 } from 'lucide-react';
import { useFocusTimer } from '../../hooks/useFocusTimer';
import { useFocusHistory } from '../../hooks/useFocusHistory';
import { CalendarEvent } from '../../types';
import { formatDate, isEventOnDate } from '../../utils/dateUtils';
import FocusSettings from './FocusSettings';
import FocusTimerView from './FocusTimer';
import FocusCongrats from './FocusCongrats';
import FocusHistoryView from './FocusHistory';
import FocusStats from './FocusStats';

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
  <div className="w-full max-w-md mx-auto bg-white rounded-2xl border border-gray-200/80 p-6 sm:p-8 flex flex-col items-center text-center gap-5">
    <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-500">
      <Hourglass className="w-7 h-7" />
    </div>

    <div>
      <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-1.5">本次专注未记录</h2>
      <p className="text-sm text-gray-500 leading-relaxed">
        本次仅专注 <span className="font-semibold text-gray-800 tabular-nums">{fmtDuration(totalWorkSeconds)}</span>，
        未满 3 分钟不计入今日统计。
      </p>
    </div>

    <div className="w-full bg-amber-50/70 rounded-xl px-4 py-3 border border-amber-200/70 flex items-start gap-2.5 text-left">
      <Clock3 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
      <p className="text-xs text-amber-800 leading-relaxed">
        单次持续专注满 3 分钟后会自动保存记录，若关联了今日日程也会同步完成打卡。
      </p>
    </div>

    <button
      type="button"
      onClick={onReset}
      className="w-full min-h-[46px] py-3 flex items-center justify-center gap-2 bg-gray-900 hover:bg-gray-800 active:bg-gray-950 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
    >
      <RotateCcw className="w-4 h-4" />
      重新开始
    </button>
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
    if (
      prev !== 'finished' &&
      prev !== 'abandoned' &&
      (phase === 'finished' || phase === 'abandoned')
    ) {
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
          status:
            phase === 'finished' && sessionStats.isCompletedOnTime !== false
              ? 'finished'
              : 'abandoned',
        });
      }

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

  const handleReset = () => {
    setAutoCheckedIn(false);
    reset();
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-8 pb-6">
        {/* 顶部导航：与主体同宽对齐，手机端紧凑触控区，桌面端带文字标签 */}
        <header className="mb-5 sm:mb-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onBack}
                aria-label="返回日历"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-gray-600 hover:bg-gray-200/70 hover:text-gray-900 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <Timer className="w-5 h-5 text-primary-600 shrink-0" />
                <h1 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">专注</h1>
              </div>
            </div>

            {/* 统计与历史记录按钮 */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowStats(!showStats);
                  setShowHistory(false);
                }}
                aria-label="数据统计"
                aria-pressed={showStats}
                className={`min-h-[40px] px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
                  showStats
                    ? 'bg-primary-50 text-primary-700 border border-primary-200/80'
                    : 'text-gray-600 hover:bg-gray-200/70 hover:text-gray-900'
                }`}
                title="数据统计"
              >
                <BarChart2 className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                <span className="hidden sm:inline">统计</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowHistory(!showHistory);
                  setShowStats(false);
                }}
                aria-label="历史记录"
                aria-pressed={showHistory}
                className={`min-h-[40px] px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
                  showHistory
                    ? 'bg-primary-50 text-primary-700 border border-primary-200/80'
                    : 'text-gray-600 hover:bg-gray-200/70 hover:text-gray-900'
                }`}
                title="历史记录"
              >
                <History className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                <span className="hidden sm:inline">记录</span>
              </button>
            </div>
          </div>
        </header>

        {/* 主内容区 */}
        <main>
          <AnimatePresence mode="wait">
            {showHistory ? (
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
                className="w-full max-w-3xl mx-auto"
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
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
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
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.18 }}
                    className="w-full max-w-2xl mx-auto"
                  >
                    <FocusTimerView
                      phase={phase}
                      timeLeft={timeLeft}
                      totalDuration={totalDuration}
                      pauseDuration={pauseDuration}
                      sessionStats={sessionStats}
                      phaseBeforePause={phaseBeforePause}
                      linkedActivity={linkedActivity}
                      onPause={pause}
                      onResume={resume}
                      onStop={stop}
                      onSkipRest={skipRest}
                    />
                  </motion.div>
                )}

                {/* 完成状态 → 总结界面 */}
                {phase === 'finished' && (
                  <motion.div
                    key="congrats"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.18 }}
                    className="w-full max-w-xl mx-auto"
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
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.18 }}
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
        </main>
      </div>

      {/* 独立渲染的统计面板 */}
      <AnimatePresence>
        {showStats && (
          <motion.div
            key="stats-panel"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed inset-0 z-[100]"
          >
            <FocusStats records={records} onClose={() => setShowStats(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FocusPage;
