import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play, Square, Coffee, Brain, SkipForward, X, Check } from 'lucide-react';
import type { FocusPhase, FocusSessionStats } from '../../hooks/useFocusTimer';

// ==================== 类型定义 ====================

interface FocusTimerProps {
  phase: FocusPhase;
  timeLeft: number;
  totalDuration: number;
  pauseDuration: number;
  sessionStats: FocusSessionStats;
  phaseBeforePause: 'working' | 'resting' | null;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onSkipRest: () => void;
}

/** 确认弹窗类型 */
type ConfirmType = 'stop' | 'skip' | null;

// ==================== 工具函数 ====================

/** 格式化秒数为 HH:MM:SS 或 MM:SS */
function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** 格式化时长为可读文本 */
function formatDuration(seconds: number): string {
  if (seconds === 0) return '0秒';
  if (seconds < 60) return `${seconds}秒`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  let result = '';
  if (h > 0) result += `${h}小时`;
  if (m > 0) result += `${m}分`;
  if (s > 0) result += `${s}秒`;
  return result;
}

// ==================== 环形进度条组件 ====================

const CircularProgress: React.FC<{
  progress: number;
  phase: FocusPhase;
  phaseBeforePause: 'working' | 'resting' | null;
}> = ({ progress, phase, phaseBeforePause }) => {
  const radius = 140;
  const strokeWidth = 8;
  const normalizedRadius = radius - strokeWidth;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - progress * circumference;

  const effectivePhase = phase === 'paused' ? phaseBeforePause : phase;
  const strokeColor = effectivePhase === 'resting' ? '#22c55e' : '#3b82f6';
  const glowColor = effectivePhase === 'resting' ? 'rgba(34, 197, 94, 0.3)' : 'rgba(59, 130, 246, 0.3)';

  return (
    <svg width={radius * 2} height={radius * 2} className="transform -rotate-90">
      <circle stroke="#e5e7eb" fill="transparent" strokeWidth={strokeWidth}
        r={normalizedRadius} cx={radius} cy={radius} />
      <circle stroke={strokeColor} fill="transparent" strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={strokeDashoffset}
        r={normalizedRadius} cx={radius} cy={radius}
        style={{
          transition: 'stroke-dashoffset 0.5s ease-in-out',
          filter: `drop-shadow(0 0 6px ${glowColor})`,
        }}
      />
    </svg>
  );
};

// ==================== 确认浮层组件 ====================

/** 半透明确认弹出层 */
const ConfirmOverlay: React.FC<{
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  confirmColor: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ visible, title, message, confirmLabel, confirmColor, onConfirm, onCancel }) => (
  <AnimatePresence>
    {visible && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="absolute inset-0 z-50 flex items-center justify-center"
      >
        {/* 遮罩层 */}
        <div className="absolute inset-0 bg-white/70 backdrop-blur-sm rounded-3xl" onClick={onCancel} />

        {/* 确认卡片 */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 10 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="relative bg-white rounded-2xl shadow-2xl shadow-gray-300/40 p-6 mx-6 max-w-xs w-full border border-gray-100"
        >
          {/* 标题 */}
          <h3 className="text-base font-bold text-gray-900 text-center mb-1">{title}</h3>
          <p className="text-sm text-gray-500 text-center mb-5">{message}</p>

          {/* 按钮组 */}
          <div className="flex gap-3">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={onCancel}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-sm font-semibold hover:bg-gray-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              取消
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={onConfirm}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors cursor-pointer ${confirmColor}`}
            >
              <Check className="w-4 h-4" />
              {confirmLabel}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

// ==================== 统一控制按钮 ====================

const ControlButton: React.FC<{
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  colorClass: string;
}> = ({ onClick, icon, label, colorClass }) => (
  <motion.button
    whileHover={{ scale: 1.08 }}
    whileTap={{ scale: 0.92 }}
    onClick={onClick}
    className={`w-14 h-14 flex items-center justify-center rounded-full shadow-lg transition-shadow cursor-pointer ${colorClass}`}
    aria-label={label}
    title={label}
  >
    {icon}
  </motion.button>
);

// ==================== 主组件 ====================

const FocusTimer: React.FC<FocusTimerProps> = ({
  phase, timeLeft, totalDuration, pauseDuration, sessionStats,
  phaseBeforePause, onPause, onResume, onStop, onSkipRest,
}) => {
  // 确认弹窗状态
  const [confirmType, setConfirmType] = useState<ConfirmType>(null);

  // 进度比例
  const progress = useMemo(() => {
    if (totalDuration === 0) return 0;
    return (totalDuration - timeLeft) / totalDuration;
  }, [timeLeft, totalDuration]);

  // 阶段标签
  const phaseLabel = useMemo(() => {
    if (phase === 'paused') return phaseBeforePause === 'resting' ? '休息暂停中' : '专注暂停中';
    if (phase === 'working') return '专注中';
    if (phase === 'resting') return '休息中';
    return '';
  }, [phase, phaseBeforePause]);

  const effectivePhase = phase === 'paused' ? phaseBeforePause : phase;
  const isResting = effectivePhase === 'resting';
  const showSkip = phase === 'resting';

  // 确认终止
  const handleStopClick = useCallback(() => setConfirmType('stop'), []);
  const handleStopConfirm = useCallback(() => { setConfirmType(null); onStop(); }, [onStop]);

  // 确认跳过
  const handleSkipClick = useCallback(() => setConfirmType('skip'), []);
  const handleSkipConfirm = useCallback(() => { setConfirmType(null); onSkipRest(); }, [onSkipRest]);

  // 取消确认
  const handleCancel = useCallback(() => setConfirmType(null), []);

  // 是否不足 3 分钟
  const isShortSession = sessionStats.totalWorkSeconds < 180;

  return (
    <div className="relative flex flex-col items-center gap-6">
      {/* 阶段标签 */}
      <motion.div
        key={phaseLabel}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold ${
          isResting
            ? 'bg-green-50 text-green-700 border border-green-200'
            : 'bg-blue-50 text-blue-700 border border-blue-200'
        }`}
      >
        {isResting ? <Coffee className="w-4 h-4" /> : <Brain className="w-4 h-4" />}
        {phaseLabel}
      </motion.div>

      {/* 环形进度条 + 倒计时 */}
      <div className="relative flex items-center justify-center">
        <CircularProgress progress={progress} phase={phase} phaseBeforePause={phaseBeforePause} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            key={timeLeft}
            className={`text-5xl font-mono font-bold ${isResting ? 'text-green-700' : 'text-gray-900'}`}
          >
            {formatCountdown(timeLeft)}
          </motion.span>

          {/* 暂停提示 */}
          {phase === 'paused' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="mt-2 text-amber-600 text-sm font-medium"
            >
              已暂停 {formatDuration(pauseDuration)}
            </motion.div>
          )}

          {/* 轮次 */}
          {sessionStats.completedRounds > 0 && (
            <div className="mt-2 text-xs text-gray-400">已完成 {sessionStats.completedRounds} 轮</div>
          )}
        </div>
      </div>

      {/* 控制按钮 */}
      <div className="flex items-center gap-5">
        {/* 暂停/恢复 */}
        {phase === 'paused' ? (
          <ControlButton onClick={onResume} icon={<Play className="w-6 h-6 ml-0.5" />} label="恢复"
            colorClass="bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-blue-500/30 hover:shadow-blue-500/50" />
        ) : (
          <ControlButton onClick={onPause} icon={<Pause className="w-6 h-6" />} label="暂停"
            colorClass={isResting
              ? 'bg-gradient-to-br from-green-500 to-green-600 text-white shadow-green-500/30 hover:shadow-green-500/50'
              : 'bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-blue-500/30 hover:shadow-blue-500/50'
            } />
        )}

        {/* 终止（点击后弹出确认） */}
        <ControlButton onClick={handleStopClick} icon={<Square className="w-5 h-5" />} label="终止"
          colorClass="bg-gradient-to-br from-red-400 to-red-500 text-white shadow-red-400/30 hover:shadow-red-500/50" />

        {/* 跳过休息（仅休息阶段，点击后弹出确认） */}
        <AnimatePresence>
          {showSkip && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, width: 0 }}
              animate={{ opacity: 1, scale: 1, width: 'auto' }}
              exit={{ opacity: 0, scale: 0.5, width: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ControlButton onClick={handleSkipClick} icon={<SkipForward className="w-5 h-5" />} label="跳过休息"
                colorClass="bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-amber-400/30 hover:shadow-amber-500/50" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 底部统计 */}
      <div className="flex gap-4 text-center text-xs text-gray-500 mt-2">
        <div>
          <p className="font-semibold text-blue-600 text-sm">{formatDuration(sessionStats.totalWorkSeconds)}</p>
          <p>专注</p>
        </div>
        <div className="w-px bg-gray-200" />
        <div>
          <p className="font-semibold text-green-600 text-sm">{formatDuration(sessionStats.totalRestSeconds)}</p>
          <p>休息</p>
        </div>
        <div className="w-px bg-gray-200" />
        <div>
          <p className="font-semibold text-gray-700 text-sm">{formatDuration(sessionStats.totalWorkSeconds + sessionStats.totalRestSeconds)}</p>
          <p>总时长</p>
        </div>
        <div className="w-px bg-gray-200" />
        <div>
          <p className="font-semibold text-gray-700 text-sm">{sessionStats.completedRounds}</p>
          <p>轮次</p>
        </div>
      </div>

      {/* ========== 确认浮层 ========== */}

      {/* 终止确认 */}
      <ConfirmOverlay
        visible={confirmType === 'stop'}
        title={isShortSession ? '专注时长不足' : '结束本次专注'}
        message={isShortSession
          ? `已专注 ${formatDuration(sessionStats.totalWorkSeconds)}，不足3分钟将不会记录本次专注。`
          : '确定要结束当前的专注吗？已记录的时间将会保留。'
        }
        confirmLabel={isShortSession ? '确认放弃' : '确认结束'}
        confirmColor="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
        onConfirm={handleStopConfirm}
        onCancel={handleCancel}
      />

      {/* 跳过确认 */}
      <ConfirmOverlay
        visible={confirmType === 'skip'}
        title="跳过本次休息"
        message="确定要跳过休息时间，直接开始下一轮专注吗？"
        confirmLabel="跳过休息"
        confirmColor="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700"
        onConfirm={handleSkipConfirm}
        onCancel={handleCancel}
      />
    </div>
  );
};

export default FocusTimer;
