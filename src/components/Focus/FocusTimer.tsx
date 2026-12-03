import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Pause,
  Play,
  Square,
  Flame,
  SkipForward,
  Maximize2,
  Minimize2,
  Tag,
  Link2,
  CheckCircle2,
  Clock,
  Timer,
  Hourglass,
  AlertCircle,
} from 'lucide-react';
import type { FocusPhase, FocusSessionStats } from '../../hooks/useFocusTimer';
import type { CalendarEvent } from '../../types';

// ==================== 类型定义 ====================

interface FocusTimerProps {
  phase: FocusPhase;
  timeLeft: number;
  totalDuration: number;
  pauseDuration: number;
  sessionStats: FocusSessionStats;
  phaseBeforePause: 'working' | 'resting' | null;
  linkedActivity?: CalendarEvent;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onSkipRest: () => void;
}

type ConfirmType = 'stop' | 'skip' | null;
type VisualState = 'working' | 'resting' | 'paused';

// ==================== 常量与主题配置 ====================

const MIN_VALID_SECONDS = 180;

const MODE_META: Record<
  FocusSessionStats['mode'],
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  pomodoro: { label: '番茄时钟', icon: Flame },
  countdown: { label: '倒计时', icon: Hourglass },
  stopwatch: { label: '正计时', icon: Timer },
};

interface PhaseTheme {
  stroke: string;
  trackLight: string;
  trackDark: string;
  tickActive: string;
  tickInactiveLight: string;
  tickInactiveDark: string;
  badgeLight: string;
  badgeDark: string;
  dotColor: string;
  accentTextLight: string;
  accentTextDark: string;
  zenGlow: string;
}

const PHASE_THEMES: Record<VisualState, PhaseTheme> = {
  working: {
    stroke: '#2563eb',
    trackLight: '#e2e8f0',
    trackDark: 'rgba(148, 163, 184, 0.16)',
    tickActive: '#2563eb',
    tickInactiveLight: '#cbd5e1',
    tickInactiveDark: 'rgba(148, 163, 184, 0.24)',
    badgeLight: 'bg-primary-50 text-primary-700 border-primary-200/80',
    badgeDark: 'bg-primary-500/15 text-primary-300 border-primary-400/25',
    dotColor: 'bg-primary-600',
    accentTextLight: 'text-primary-600',
    accentTextDark: 'text-primary-400',
    zenGlow: 'radial-gradient(circle at 50% 38%, rgba(37, 99, 235, 0.16), transparent 62%)',
  },
  resting: {
    stroke: '#059669',
    trackLight: '#e2e8f0',
    trackDark: 'rgba(148, 163, 184, 0.16)',
    tickActive: '#059669',
    tickInactiveLight: '#cbd5e1',
    tickInactiveDark: 'rgba(148, 163, 184, 0.24)',
    badgeLight: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    badgeDark: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    dotColor: 'bg-emerald-600',
    accentTextLight: 'text-emerald-600',
    accentTextDark: 'text-emerald-400',
    zenGlow: 'radial-gradient(circle at 50% 38%, rgba(5, 150, 105, 0.16), transparent 62%)',
  },
  paused: {
    stroke: '#d97706',
    trackLight: '#e2e8f0',
    trackDark: 'rgba(148, 163, 184, 0.16)',
    tickActive: '#d97706',
    tickInactiveLight: '#cbd5e1',
    tickInactiveDark: 'rgba(148, 163, 184, 0.24)',
    badgeLight: 'bg-amber-50 text-amber-800 border-amber-200/90',
    badgeDark: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
    dotColor: 'bg-amber-500',
    accentTextLight: 'text-amber-700',
    accentTextDark: 'text-amber-300',
    zenGlow: 'radial-gradient(circle at 50% 38%, rgba(217, 119, 6, 0.12), transparent 62%)',
  },
};

// ==================== 工具函数 ====================

/** 格式化秒数为 HH:MM:SS 或 MM:SS */
function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** 格式化时长为可读中文文本 */
function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  if (safe === 0) return '0秒';
  if (safe < 60) return `${safe}秒`;
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  let result = '';
  if (h > 0) result += `${h}小时`;
  if (m > 0) result += `${m}分`;
  if (s > 0 && h === 0) result += `${s}秒`;
  return result;
}

/** 格式化时钟点 HH:mm */
function formatClockTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

// ==================== 精密刻度计时盘组件 ====================

interface ChronometerDialProps {
  progress: number; // 0 ~ 1
  visualState: VisualState;
  isStopwatch: boolean;
  skipTransition: boolean;
  isZen: boolean;
  formattedTime: string;
  phaseLabel: string;
  roundBadge?: string;
  subStatusText: string;
  isPaused: boolean;
  reducedMotion: boolean;
}

const DIAL_SIZE = 320;
const DIAL_CENTER = DIAL_SIZE / 2;
const RING_RADIUS = 128;
const RING_STROKE = 6;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TICK_COUNT = 60;

// 预计算 60 个刻度线的静态几何坐标，避免每秒重算三角函数
const DIAL_TICKS = Array.from({ length: TICK_COUNT }, (_, i) => {
  const angleRad = ((i / TICK_COUNT) * 360 - 90) * (Math.PI / 180);
  const isMajor = i % 5 === 0;
  const outerR = 148;
  const innerR = isMajor ? 139 : 143;
  return {
    index: i,
    isMajor,
    x1: DIAL_CENTER + innerR * Math.cos(angleRad),
    y1: DIAL_CENTER + innerR * Math.sin(angleRad),
    x2: DIAL_CENTER + outerR * Math.cos(angleRad),
    y2: DIAL_CENTER + outerR * Math.sin(angleRad),
  };
});

const ChronometerDial: React.FC<ChronometerDialProps> = ({
  progress,
  visualState,
  isStopwatch,
  skipTransition,
  isZen,
  formattedTime,
  phaseLabel,
  roundBadge,
  subStatusText,
  isPaused,
  reducedMotion,
}) => {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - clampedProgress);
  const theme = PHASE_THEMES[visualState];

  // 指示器圆点沿进度弧末端精确运行
  const indicatorAngle = (clampedProgress * 360 - 90) * (Math.PI / 180);
  const indicatorX = DIAL_CENTER + RING_RADIUS * Math.cos(indicatorAngle);
  const indicatorY = DIAL_CENTER + RING_RADIUS * Math.sin(indicatorAngle);

  const activeTickThreshold = Math.floor(clampedProgress * TICK_COUNT);
  const isLongTime = formattedTime.length > 5; // HH:MM:SS
  const useSmoothTransition = !skipTransition && !reducedMotion;

  return (
    <div
      className={`relative mx-auto flex items-center justify-center select-none ${
        isZen
          ? 'w-[288px] h-[288px] sm:w-[356px] sm:h-[356px]'
          : 'w-[264px] h-[264px] sm:w-[316px] sm:h-[316px]'
      }`}
    >
      <svg
        viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
        className="w-full h-full overflow-visible"
        role="img"
        aria-label={`${phaseLabel}，${isStopwatch ? '已计时' : '剩余'} ${formattedTime}`}
      >
        {/* 内部浅凹表盘底面 */}
        <circle
          cx={DIAL_CENTER}
          cy={DIAL_CENTER}
          r={RING_RADIUS - 12}
          fill={isZen ? 'rgba(15, 23, 42, 0.55)' : '#f8fafc'}
          stroke={isZen ? 'rgba(148, 163, 184, 0.12)' : '#f1f5f9'}
          strokeWidth={1}
        />

        {/* 外圈 60 精密刻度 */}
        <g aria-hidden="true">
          {DIAL_TICKS.map((tick) => {
            const isLit = clampedProgress > 0 && tick.index <= activeTickThreshold;
            const strokeColor = isLit
              ? theme.tickActive
              : isZen
              ? theme.tickInactiveDark
              : theme.tickInactiveLight;
            return (
              <line
                key={tick.index}
                x1={tick.x1}
                y1={tick.y1}
                x2={tick.x2}
                y2={tick.y2}
                stroke={strokeColor}
                strokeWidth={tick.isMajor ? 2 : 1.25}
                strokeLinecap="round"
                opacity={isLit ? (tick.isMajor ? 0.95 : 0.65) : tick.isMajor ? 0.8 : 0.45}
                style={{
                  transition: reducedMotion ? 'none' : 'stroke 240ms ease, opacity 240ms ease',
                }}
              />
            );
          })}
        </g>

        {/* 底层轨道环 */}
        <circle
          cx={DIAL_CENTER}
          cy={DIAL_CENTER}
          r={RING_RADIUS}
          fill="none"
          stroke={isZen ? theme.trackDark : theme.trackLight}
          strokeWidth={RING_STROKE}
        />

        {/* 动态进度弧 */}
        <circle
          cx={DIAL_CENTER}
          cy={DIAL_CENTER}
          r={RING_RADIUS}
          fill="none"
          stroke={theme.stroke}
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${DIAL_CENTER} ${DIAL_CENTER})`}
          style={{
            transition: useSmoothTransition
              ? 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1), stroke 260ms ease'
              : 'stroke 260ms ease',
          }}
        />

        {/* 进度弧末端定位珠 */}
        {clampedProgress > 0 && (
          <g
            style={{
              transition: useSmoothTransition ? 'opacity 200ms ease' : 'none',
            }}
          >
            <circle
              cx={indicatorX}
              cy={indicatorY}
              r={6.5}
              fill={isZen ? '#0b1120' : '#ffffff'}
              stroke={theme.stroke}
              strokeWidth={3}
            />
          </g>
        )}
      </svg>

      {/* 表盘中心读数区 */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        {/* 上部状态指示 */}
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium mb-3 transition-colors duration-200 ${
            isZen ? theme.badgeDark : theme.badgeLight
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${theme.dotColor} ${
              !isPaused && !reducedMotion ? 'animate-pulse' : ''
            }`}
            aria-hidden="true"
          />
          <span>{phaseLabel}</span>
          {roundBadge && (
            <>
              <span className="opacity-40" aria-hidden="true">
                /
              </span>
              <span className="tabular-nums">{roundBadge}</span>
            </>
          )}
        </div>

        {/* 核心数字读数：严格等宽数字，避免跳动 */}
        <div
          aria-live="off"
          className={`font-semibold tabular-nums tracking-[-0.03em] leading-none transition-colors duration-200 ${
            isLongTime
              ? isZen
                ? 'text-[2.45rem] sm:text-[3.1rem]'
                : 'text-[2.2rem] sm:text-[2.75rem]'
              : isZen
              ? 'text-[3.4rem] sm:text-[4.25rem]'
              : 'text-[3.1rem] sm:text-[3.85rem]'
          } ${
            isPaused
              ? isZen
                ? 'text-slate-300'
                : 'text-slate-500'
              : isZen
              ? 'text-white'
              : 'text-slate-900'
          }`}
        >
          {formattedTime}
        </div>

        {/* 底部辅助状态（预计完成时间 / 暂停时长 / 达标状态） */}
        <div
          className={`mt-3 text-xs sm:text-[13px] font-medium tabular-nums min-h-[20px] flex items-center justify-center gap-1.5 ${
            isPaused
              ? isZen
                ? 'text-amber-300'
                : 'text-amber-700'
              : isZen
              ? 'text-slate-400'
              : 'text-slate-500'
          }`}
        >
          {isPaused && (
            <motion.span
              animate={reducedMotion ? undefined : { opacity: [0.45, 1, 0.45] }}
              transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
              className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
              aria-hidden="true"
            />
          )}
          <span>{subStatusText}</span>
        </div>
      </div>
    </div>
  );
};

// ==================== 确认对话框（Fixed 定位，永不裁切） ====================

const ConfirmDialog: React.FC<{
  visible: boolean;
  title: string;
  message: string;
  hint?: string;
  confirmLabel: string;
  variant: 'danger' | 'warning';
  isZen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ visible, title, message, hint, confirmLabel, variant, isZen, onConfirm, onCancel }) => (
  <AnimatePresence>
    {visible && (
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="focus-confirm-title"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      >
        <div
          className={`absolute inset-0 backdrop-blur-[2px] ${
            isZen ? 'bg-slate-950/75' : 'bg-slate-900/35'
          }`}
          onClick={onCancel}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className={`relative w-full max-w-sm rounded-2xl p-6 border ${
            isZen
              ? 'bg-slate-900 border-slate-700/80 text-slate-100 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)]'
              : 'bg-white border-gray-200/90 text-gray-900 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.18)]'
          }`}
        >
          <div className="flex items-start gap-3 mb-4">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                variant === 'danger'
                  ? isZen
                    ? 'bg-red-500/15 text-red-400'
                    : 'bg-red-50 text-red-600'
                  : isZen
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'bg-amber-50 text-amber-600'
              }`}
            >
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="focus-confirm-title"
                className={`text-base font-semibold ${isZen ? 'text-white' : 'text-gray-900'}`}
              >
                {title}
              </h3>
              <p
                className={`mt-1 text-sm leading-relaxed ${
                  isZen ? 'text-slate-300' : 'text-gray-600'
                }`}
              >
                {message}
              </p>
            </div>
          </div>

          {hint && (
            <div
              className={`mb-5 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                isZen
                  ? 'bg-slate-800/80 border-slate-700/70 text-slate-300'
                  : 'bg-gray-50 border-gray-200/80 text-gray-600'
              }`}
            >
              {hint}
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
                isZen
                  ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              继续当前阶段
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
                variant === 'danger'
                  ? 'bg-red-600 hover:bg-red-700 active:bg-red-800 focus-visible:ring-red-500/50'
                  : 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 focus-visible:ring-amber-500/50'
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

// ==================== 主组件 ====================

const FocusTimer: React.FC<FocusTimerProps> = ({
  phase,
  timeLeft,
  totalDuration,
  pauseDuration,
  sessionStats,
  phaseBeforePause,
  linkedActivity,
  onPause,
  onResume,
  onStop,
  onSkipRest,
}) => {
  const reducedMotion = Boolean(useReducedMotion());
  const [confirmType, setConfirmType] = useState<ConfirmType>(null);
  const [isZen, setIsZen] = useState(false);

  const isPaused = phase === 'paused';
  const effectivePhase = isPaused ? phaseBeforePause || 'working' : phase;
  const isResting = effectivePhase === 'resting';
  const isStopwatch = sessionStats.mode === 'stopwatch';
  const isPomodoro = sessionStats.mode === 'pomodoro';
  const showSkip = phase === 'resting';
  const isShortSession = sessionStats.totalWorkSeconds < MIN_VALID_SECONDS;

  const visualState: VisualState = isPaused
    ? 'paused'
    : isResting
    ? 'resting'
    : 'working';

  const modeMeta = MODE_META[sessionStats.mode];
  const ModeIcon = modeMeta.icon;

  // 稳定计算当前阶段预计结束时刻（仅在阶段切换/恢复时锚定，不随每秒 interval 抖动）
  const phaseEndTimeRef = useRef<Date | null>(null);
  const prevAnchorKeyRef = useRef<string>('');

  const estimatedEndStr = useMemo(() => {
    if (isStopwatch || isPaused || timeLeft <= 0) {
      prevAnchorKeyRef.current = '';
      phaseEndTimeRef.current = null;
      return null;
    }
    const anchorKey = `${phase}-${totalDuration}-${sessionStats.completedRounds}`;
    if (prevAnchorKeyRef.current !== anchorKey || !phaseEndTimeRef.current) {
      prevAnchorKeyRef.current = anchorKey;
      phaseEndTimeRef.current = new Date(Date.now() + timeLeft * 1000);
    }
    return formatClockTime(phaseEndTimeRef.current);
  }, [isStopwatch, isPaused, phase, totalDuration, sessionStats.completedRounds, timeLeft]);

  // 进度比例计算：倒计时/番茄钟按总时长进度，正计时按 60 秒精密表盘循环走针
  const { progress, skipTransition } = useMemo(() => {
    if (isStopwatch) {
      const secInMin = timeLeft % 60;
      const isWrap = timeLeft > 0 && secInMin === 0;
      return {
        progress: secInMin / 60,
        skipTransition: isWrap,
      };
    }
    if (totalDuration <= 0) {
      return { progress: 0, skipTransition: false };
    }
    return {
      progress: Math.max(0, Math.min(1, (totalDuration - timeLeft) / totalDuration)),
      skipTransition: false,
    };
  }, [isStopwatch, timeLeft, totalDuration]);

  const progressPercent = useMemo(() => {
    if (isStopwatch || totalDuration <= 0) return 0;
    return Math.min(100, Math.round(((totalDuration - timeLeft) / totalDuration) * 100));
  }, [isStopwatch, totalDuration, timeLeft]);

  // 阶段标题
  const phaseLabel = useMemo(() => {
    if (isPaused) return isResting ? '休息已暂停' : '专注已暂停';
    if (isResting) return '休息中';
    return isStopwatch ? '正计时中' : '专注中';
  }, [isPaused, isResting, isStopwatch]);

  const roundBadge = isPomodoro ? `第 ${sessionStats.completedRounds + 1} 轮` : undefined;
  const formattedTime = useMemo(() => formatCountdown(timeLeft), [timeLeft]);

  // 表盘下方辅助提示文案
  const subStatusText = useMemo(() => {
    if (isPaused) {
      return `已暂停 ${formatDuration(pauseDuration)}`;
    }
    if (isStopwatch) {
      if (isShortSession) {
        const remain = MIN_VALID_SECONDS - sessionStats.totalWorkSeconds;
        return `再专注 ${formatCountdown(remain)} 即可保存记录`;
      }
      return '已满 3 分钟，可随时结束保存';
    }
    if (estimatedEndStr) {
      return isResting ? `预计 ${estimatedEndStr} 结束休息` : `预计 ${estimatedEndStr} 结束专注`;
    }
    return isResting ? '放松片刻，准备下一轮' : '保持当前节奏';
  }, [isPaused, pauseDuration, isStopwatch, isShortSession, sessionStats.totalWorkSeconds, estimatedEndStr, isResting]);

  // 同步浏览器标签页标题，切出页面也能随时瞥见进度
  useEffect(() => {
    const prevTitle = document.title;
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    document.title = `${formattedTime} · ${phaseLabel} - 活动日历`;
  }, [formattedTime, phaseLabel]);

  // 键盘快捷键：Space 暂停/继续，Esc 关闭确认窗或退出沉浸模式
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (confirmType) {
          setConfirmType(null);
        } else if (isZen) {
          setIsZen(false);
        }
        return;
      }

      if (e.code === 'Space' && !confirmType) {
        e.preventDefault();
        if (isPaused) {
          onResume();
        } else {
          onPause();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmType, isZen, isPaused, onPause, onResume]);

  // 沉浸模式锁定底层页面滚动
  useEffect(() => {
    if (!isZen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isZen]);

  const handleStopClick = useCallback(() => setConfirmType('stop'), []);
  const handleStopConfirm = useCallback(() => {
    setConfirmType(null);
    setIsZen(false);
    onStop();
  }, [onStop]);

  const handleSkipClick = useCallback(() => setConfirmType('skip'), []);
  const handleSkipConfirm = useCallback(() => {
    setConfirmType(null);
    onSkipRest();
  }, [onSkipRest]);

  const handleCancelConfirm = useCallback(() => setConfirmType(null), []);

  // 有效记录（3 分钟门槛）进度
  const validProgress = Math.min(100, Math.round((sessionStats.totalWorkSeconds / MIN_VALID_SECONDS) * 100));

  // 开始时刻文本
  const startClockText = useMemo(
    () => (sessionStats.startTime ? formatClockTime(sessionStats.startTime) : '--:--'),
    [sessionStats.startTime]
  );

  // 主按钮样式：暂停态使用主题强调色鼓励恢复；运行态沉稳低干扰
  const primaryButtonClass = useMemo(() => {
    if (isPaused) {
      return isResting
        ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-sm'
        : 'bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white shadow-sm';
    }
    if (isZen) {
      return 'bg-white text-slate-900 hover:bg-slate-100 active:bg-slate-200';
    }
    return 'bg-gray-900 hover:bg-gray-800 active:bg-gray-950 text-white';
  }, [isPaused, isResting, isZen]);

  // 底部遥测数据栏按模式动态适配，不展示无意义的空指标
  const telemetryItems = useMemo(() => {
    if (isPomodoro) {
      return [
        {
          label: '已专注',
          value: formatDuration(sessionStats.totalWorkSeconds),
          accent: isZen ? 'text-primary-400' : 'text-primary-600',
        },
        {
          label: '已休息',
          value: formatDuration(sessionStats.totalRestSeconds),
          accent: isZen ? 'text-emerald-400' : 'text-emerald-600',
        },
        {
          label: '阶段进度',
          value: `${progressPercent}%`,
          accent: isZen ? 'text-white' : 'text-gray-900',
        },
        {
          label: '完成轮次',
          value: `${sessionStats.completedRounds} 轮`,
          accent: isZen ? 'text-white' : 'text-gray-900',
        },
      ];
    }

    if (isStopwatch) {
      return [
        {
          label: '开始于',
          value: startClockText,
          accent: isZen ? 'text-white' : 'text-gray-900',
        },
        {
          label: '累计暂停',
          value: formatDuration(sessionStats.totalPauseSeconds + (isPaused ? pauseDuration : 0)),
          accent: isZen ? 'text-slate-200' : 'text-gray-700',
        },
        {
          label: '记录状态',
          value: isShortSession ? `${validProgress}%` : '已达标',
          accent: isShortSession
            ? isZen
              ? 'text-amber-300'
              : 'text-amber-700'
            : isZen
            ? 'text-emerald-400'
            : 'text-emerald-600',
        },
      ];
    }

    // 倒计时模式
    return [
      {
        label: '已专注',
        value: formatDuration(sessionStats.totalWorkSeconds),
        accent: isZen ? 'text-primary-400' : 'text-primary-600',
      },
      {
        label: '目标时长',
        value: formatDuration(sessionStats.targetWorkSeconds ?? totalDuration),
        accent: isZen ? 'text-slate-200' : 'text-gray-800',
      },
      {
        label: '完成进度',
        value: `${progressPercent}%`,
        accent: isZen ? 'text-white' : 'text-gray-900',
      },
    ];
  }, [
    isPomodoro,
    isStopwatch,
    isZen,
    sessionStats.totalWorkSeconds,
    sessionStats.totalRestSeconds,
    sessionStats.totalPauseSeconds,
    sessionStats.completedRounds,
    sessionStats.targetWorkSeconds,
    progressPercent,
    startClockText,
    isPaused,
    pauseDuration,
    isShortSession,
    validProgress,
    totalDuration,
  ]);

  const stageContent = (
    <div
      className={
        isZen
          ? 'relative w-full max-w-2xl mx-auto flex flex-col justify-between min-h-screen px-5 sm:px-8 py-6 sm:py-9'
          : 'bg-white rounded-3xl border border-gray-200/85 shadow-[0_14px_38px_-20px_rgba(15,23,42,0.12)] overflow-hidden'
      }
    >
      {/* 顶部会话上下文栏 */}
      <div
        className={`flex items-center justify-between gap-3 ${
          isZen
            ? 'pb-4 border-b border-slate-800/80'
            : 'px-5 sm:px-7 py-3.5 border-b border-gray-100 bg-gray-50/40'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {/* 模式标识 */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 ${
              isZen
                ? 'bg-slate-800/90 text-slate-200 border border-slate-700/70'
                : 'bg-white text-gray-700 border border-gray-200/90'
            }`}
          >
            <ModeIcon className="w-3.5 h-3.5 text-primary-500" />
            {modeMeta.label}
          </span>

          {/* 专注标签 */}
          {sessionStats.tag && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 ${
                isZen
                  ? 'bg-slate-800/70 text-slate-300 border border-slate-700/60'
                  : 'bg-gray-100/90 text-gray-700'
              }`}
            >
              <Tag className="w-3 h-3 opacity-70" />
              {sessionStats.tag}
            </span>
          )}

          {/* 关联今日日程 */}
          {linkedActivity && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium max-w-[180px] sm:max-w-[240px] ${
                isZen
                  ? 'bg-slate-800/70 text-slate-200 border border-slate-700/60'
                  : 'bg-primary-50/70 text-primary-800 border border-primary-200/70'
              }`}
              title={`关联日程：${linkedActivity.title}`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: linkedActivity.color }}
                aria-hidden="true"
              />
              <Link2 className="w-3 h-3 opacity-60 shrink-0" />
              <span className="truncate">{linkedActivity.title}</span>
            </span>
          )}
        </div>

        {/* 沉浸模式切换 */}
        <button
          type="button"
          onClick={() => setIsZen((prev) => !prev)}
          aria-label={isZen ? '退出沉浸模式' : '进入沉浸模式'}
          title={isZen ? '退出沉浸模式 (Esc)' : '进入沉浸模式'}
          className={`shrink-0 min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
            isZen
              ? 'bg-slate-800/90 text-slate-200 hover:bg-slate-700 border border-slate-700/80'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60'
          }`}
        >
          {isZen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span>退出沉浸</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">沉浸模式</span>
            </>
          )}
        </button>
      </div>

      {/* 核心计时盘 + 操作区 */}
      <div
        className={`flex flex-col items-center justify-center ${
          isZen ? 'my-auto py-8 sm:py-10' : 'px-5 sm:px-8 pt-7 pb-6 sm:pt-9 sm:pb-8'
        }`}
      >
        <ChronometerDial
          progress={progress}
          visualState={visualState}
          isStopwatch={isStopwatch}
          skipTransition={skipTransition}
          isZen={isZen}
          formattedTime={formattedTime}
          phaseLabel={phaseLabel}
          roundBadge={roundBadge}
          subStatusText={subStatusText}
          isPaused={isPaused}
          reducedMotion={reducedMotion}
        />

        {/* 有效记录达标微提示条（未满 3 分钟时显示，满后平稳切换为已达标） */}
        <div className="mt-5 w-full max-w-[260px]">
          {isShortSession ? (
            <div className="flex flex-col gap-1.5">
              <div
                className={`flex items-center justify-between text-[11px] font-medium tabular-nums ${
                  isZen ? 'text-slate-400' : 'text-gray-500'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  满 3 分钟自动计入统计
                </span>
                <span>{validProgress}%</span>
              </div>
              <div
                className={`h-1 w-full rounded-full overflow-hidden ${
                  isZen ? 'bg-slate-800' : 'bg-gray-100'
                }`}
              >
                <div
                  className="h-full rounded-full bg-primary-500 transition-[width] duration-500 ease-out"
                  style={{ width: `${validProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <div
              className={`flex items-center justify-center gap-1.5 text-xs font-medium ${
                isZen ? 'text-emerald-400/90' : 'text-emerald-700'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {linkedActivity
                  ? '已达有效时长，结束将自动同步打卡'
                  : '已达有效时长，本次记录将被保存'}
              </span>
            </div>
          )}
        </div>

        {/* 极简图标控制栏（无文字提示，保留 aria-label 与悬停 title） */}
        <div className="mt-7 flex items-center justify-center gap-4 w-full">
          {/* 主操作：暂停 / 继续 */}
          <button
            type="button"
            onClick={isPaused ? onResume : onPause}
            aria-label={isPaused ? (isResting ? '继续休息' : '继续专注') : isResting ? '暂停休息' : '暂停专注'}
            title={isPaused ? '继续 (Space)' : '暂停 (Space)'}
            className={`w-14 h-14 rounded-full inline-flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${primaryButtonClass}`}
          >
            {isPaused ? (
              <Play className="w-5 h-5 translate-x-[1px] fill-current" />
            ) : (
              <Pause className="w-5 h-5" />
            )}
          </button>

          {/* 次操作：放弃 / 结束（克制中性，hover 时显现警示色） */}
          <button
            type="button"
            onClick={handleStopClick}
            aria-label={isShortSession ? '放弃本次专注' : '结束并保存专注'}
            title={isShortSession ? '放弃' : '结束'}
            className={`w-14 h-14 rounded-full inline-flex items-center justify-center border transition-all duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 ${
              isZen
                ? 'border-slate-700/90 bg-slate-900/70 text-slate-300 hover:border-red-500/50 hover:text-red-300 hover:bg-red-500/10'
                : 'border-gray-200 bg-white text-gray-500 hover:border-red-200 hover:text-red-600 hover:bg-red-50/60'
            }`}
          >
            <Square className="w-[18px] h-[18px] fill-current" />
          </button>

          {/* 条件操作：跳过休息（仅在休息阶段平滑出现） */}
          <AnimatePresence>
            {showSkip && (
              <motion.button
                key="skip-rest"
                type="button"
                initial={reducedMotion ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.16 }}
                onClick={handleSkipClick}
                aria-label="跳过休息"
                title="跳过休息"
                className={`w-14 h-14 rounded-full inline-flex items-center justify-center border transition-all duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                  isZen
                    ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100/80'
                }`}
              >
                <SkipForward className="w-5 h-5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 底部自适应实时遥测栏 */}
      <div
        className={`grid ${
          telemetryItems.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
        } ${
          isZen
            ? 'border-t border-slate-800/80 pt-4 gap-3'
            : 'border-t border-gray-200/75 bg-gray-200/70 gap-px'
        }`}
      >
        {telemetryItems.map((item) => (
          <div
            key={item.label}
            className={`flex flex-col items-center justify-center text-center ${
              isZen ? 'py-2 px-2' : 'bg-gray-50/90 py-3.5 px-3'
            }`}
          >
            <span
              className={`text-sm sm:text-[15px] font-semibold tabular-nums ${item.accent}`}
            >
              {item.value}
            </span>
            <span
              className={`mt-0.5 text-[11px] font-medium ${
                isZen ? 'text-slate-400' : 'text-gray-500'
              }`}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <>
      {isZen ? (
        <motion.div
          key="zen-stage"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-[#0b1120] text-slate-100 overflow-y-auto"
          style={{ backgroundImage: PHASE_THEMES[visualState].zenGlow }}
        >
          {stageContent}
        </motion.div>
      ) : (
        <div className="w-full">{stageContent}</div>
      )}

      {/* 结束 / 放弃确认对话框 */}
      <ConfirmDialog
        visible={confirmType === 'stop'}
        title={isShortSession ? '放弃本次专注？' : '结束并保存本次专注？'}
        message={
          isShortSession
            ? `当前仅专注 ${formatDuration(sessionStats.totalWorkSeconds)}，未满 3 分钟将不会计入今日统计。`
            : `已累计专注 ${formatDuration(sessionStats.totalWorkSeconds)}，结束后将立即保存本次记录。`
        }
        hint={
          isShortSession
            ? `还差 ${formatDuration(MIN_VALID_SECONDS - sessionStats.totalWorkSeconds)} 即可达标并自动保存。`
            : linkedActivity
            ? `已关联今日日程「${linkedActivity.title}」，结束后将自动完成打卡。`
            : undefined
        }
        confirmLabel={isShortSession ? '确认放弃' : '结束并保存'}
        variant="danger"
        isZen={isZen}
        onConfirm={handleStopConfirm}
        onCancel={handleCancelConfirm}
      />

      {/* 跳过休息确认对话框 */}
      <ConfirmDialog
        visible={confirmType === 'skip'}
        title="跳过剩余休息时间？"
        message="跳过后将直接进入下一轮专注计时。"
        confirmLabel="立即开始下一轮"
        variant="warning"
        isZen={isZen}
        onConfirm={handleSkipConfirm}
        onCancel={handleCancelConfirm}
      />
    </>
  );
};

export default FocusTimer;
