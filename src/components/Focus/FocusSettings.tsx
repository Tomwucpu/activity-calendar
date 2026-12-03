import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useAnimation, PanInfo } from 'framer-motion';
import {
  Play, Tag, Link2, X, Plus, ChevronRight, Clock, Zap, Coffee, Timer
} from 'lucide-react';
import { CalendarEvent } from '../../types';

// ==================== 类型定义 ====================

interface FocusSettingsProps {
  onStart: (mode: 'pomodoro' | 'countdown' | 'stopwatch', workSeconds: number, restSeconds: number, tag?: string, linkedActivityId?: string) => void;
  todayTotalSeconds: number;
  todayEvents?: CalendarEvent[];
}

/** 时间选择器数值（时:分:秒） */
interface TimeParts {
  hours: number;
  minutes: number;
  seconds: number;
}

// ==================== 常量 ====================

const CUSTOM_TAGS_KEY = 'focus_custom_tags';

/** 预设标签 */
const DEFAULT_TAGS = ['自律', '工作', '学习', '阅读', '写作', '编程', '思考'];

const FOCUS_MODES = [
  { id: 'pomodoro', label: '番茄时钟' },
  { id: 'countdown', label: '倒计时' },
  { id: 'stopwatch', label: '正计时' },
] as const;

// ==================== 工具函数 ====================

/** 格式化秒数为可读时长 */
function formatDurationDisplay(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0 && m > 0) return `${h}小时${m}分钟`;
  if (h > 0) return `${h}小时`;
  if (m > 0 && s > 0) return `${m}分${s}秒`;
  if (m > 0) return `${m}分钟`;
  return `${s}秒`;
}

/** 格式化 TimeParts 为简短文本 */
function formatTimePartsShort(tp: TimeParts): string {
  const total = tp.hours * 3600 + tp.minutes * 60 + tp.seconds;
  return formatDurationDisplay(total);
}

/** 将 TimeParts 转换为总秒数 */
function toSeconds(tp: TimeParts): number {
  return tp.hours * 3600 + tp.minutes * 60 + tp.seconds;
}

/** 加载自定义标签 */
function loadCustomTags(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TAGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** 保存自定义标签 */
function saveCustomTags(tags: string[]): void {
  localStorage.setItem(CUSTOM_TAGS_KEY, JSON.stringify(tags));
}

// ==================== 预设模板 ====================

const PRESETS = [
  { label: '短冲刺', work: { hours: 0, minutes: 15, seconds: 0 }, rest: { hours: 0, minutes: 3, seconds: 0 } },
  { label: '标准', work: { hours: 0, minutes: 25, seconds: 0 }, rest: { hours: 0, minutes: 5, seconds: 0 } },
  { label: '深度', work: { hours: 0, minutes: 45, seconds: 0 }, rest: { hours: 0, minutes: 10, seconds: 0 } },
  { label: '超长', work: { hours: 1, minutes: 0, seconds: 0 }, rest: { hours: 0, minutes: 15, seconds: 0 } },
  { label: '马拉松', work: { hours: 2, minutes: 0, seconds: 0 }, rest: { hours: 0, minutes: 20, seconds: 0 } },
];

// ==================== 时间滚轮组件 ====================

/** 单列数字滚轮 (Framer Motion 弹性拖拽版) */
const NumberWheel: React.FC<{
  value: number;
  min: number;
  max: number;
  label: string;
  onChange: (v: number) => void;
  accentColor: string;
  compact?: boolean;
}> = ({ value, min, max, label, onChange, accentColor, compact = false }) => {
  const ITEM_HEIGHT = 42;
  const OPTION_COUNT = max - min + 1;
  const MAX_Y = 0;
  const MIN_Y = -(OPTION_COUNT - 1) * ITEM_HEIGHT;

  const y = useMotionValue(0);
  const controls = useAnimation();
  const wheelAccumulator = useRef(0);
  const lastWheelTime = useRef(0);

  const options = useMemo(
    () => Array.from({ length: OPTION_COUNT }, (_, i) => min + i),
    [min, OPTION_COUNT]
  );

  useEffect(() => {
    const targetY = -(value - min) * ITEM_HEIGHT;
    controls.start({
      y: targetY,
      transition: { type: 'spring', stiffness: 300, damping: 30 },
    });
  }, [value, min, ITEM_HEIGHT, controls]);

  const triggerChange = useCallback(
    (newVal: number) => {
      const safeVal = Math.max(min, Math.min(max, newVal));
      if (safeVal !== value) {
        onChange(safeVal);
      }
    },
    [min, max, value, onChange]
  );

  const handleDragEnd = (_e: any, info: PanInfo) => {
    const currentY = y.get();
    const predictedY = currentY + info.velocity.y * 0.1;
    let targetY = Math.round(predictedY / ITEM_HEIGHT) * ITEM_HEIGHT;
    targetY = Math.max(MIN_Y, Math.min(MAX_Y, targetY));

    const index = Math.abs(targetY / ITEM_HEIGHT);
    const newValue = min + index;
    triggerChange(newValue);

    controls.start({
      y: targetY,
      transition: { type: 'spring', stiffness: 300, damping: 30 },
    });
  };

  const wheelContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wheelContainerRef.current;
    if (!el) return;

    const handleWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const now = Date.now();
      if (now - lastWheelTime.current > 100) {
        wheelAccumulator.current = 0;
      }
      lastWheelTime.current = now;

      const step = Math.sign(e.deltaY) * (Math.abs(e.deltaY) < 10 ? 0.3 : 1);
      wheelAccumulator.current += step;

      if (Math.abs(wheelAccumulator.current) >= 1) {
        const dir = Math.sign(wheelAccumulator.current);
        triggerChange(value + dir);
        wheelAccumulator.current = 0;
      }
    };

    el.addEventListener('wheel', handleWheelNative, { passive: false });
    return () => el.removeEventListener('wheel', handleWheelNative);
  }, [value, triggerChange]);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        ref={wheelContainerRef}
        className={`relative ${
          compact ? 'w-14 sm:w-[52px] xl:w-14' : 'w-16 sm:w-[72px]'
        } h-[126px] overflow-hidden rounded-xl bg-gray-50/90 border border-gray-200/80 select-none touch-none`}
      >
        <div
          className="absolute top-1/2 left-0 right-0 -translate-y-1/2 pointer-events-none z-10 border-y"
          style={{
            height: ITEM_HEIGHT,
            backgroundColor: `${accentColor}0D`,
            borderColor: `${accentColor}26`,
          }}
        />

        <motion.div
          className="absolute left-0 right-0 cursor-grab active:cursor-grabbing flex flex-col items-center"
          style={{
            y,
            paddingTop: ITEM_HEIGHT,
            paddingBottom: ITEM_HEIGHT,
          }}
          drag="y"
          dragConstraints={{ top: MIN_Y, bottom: MAX_Y }}
          dragElastic={0.2}
          onDragEnd={handleDragEnd}
          animate={controls}
        >
          {options.map((opt) => {
            const isSelected = opt === value;
            return (
              <div
                key={opt}
                className="flex items-center justify-center tabular-nums transition-colors duration-150"
                style={{
                  height: ITEM_HEIGHT,
                  fontSize: isSelected ? '1.25rem' : '1rem',
                  fontWeight: isSelected ? 600 : 500,
                  color: isSelected ? accentColor : '#94a3b8',
                  opacity: isSelected ? 1 : 0.6,
                }}
              >
                {String(opt).padStart(2, '0')}
              </div>
            );
          })}
        </motion.div>
      </div>
      <span className="text-[11px] text-gray-500 font-medium">{label}</span>
    </div>
  );
};

/** 时:分:秒 三列滚轮组（无嵌套外框） */
const WheelGroup: React.FC<{
  value: TimeParts;
  onChange: (v: TimeParts) => void;
  accentColor: string;
  compact?: boolean;
}> = ({ value, onChange, accentColor, compact = false }) => (
  <div className={`flex items-center justify-center ${compact ? 'gap-1.5' : 'gap-2.5'}`}>
    <NumberWheel
      value={value.hours}
      min={0}
      max={23}
      label="时"
      onChange={(h) => onChange({ ...value, hours: h })}
      accentColor={accentColor}
      compact={compact}
    />
    <span className="text-base font-semibold text-gray-300 -mt-5 select-none">:</span>
    <NumberWheel
      value={value.minutes}
      min={0}
      max={59}
      label="分"
      onChange={(m) => onChange({ ...value, minutes: m })}
      accentColor={accentColor}
      compact={compact}
    />
    <span className="text-base font-semibold text-gray-300 -mt-5 select-none">:</span>
    <NumberWheel
      value={value.seconds}
      min={0}
      max={59}
      label="秒"
      onChange={(s) => onChange({ ...value, seconds: s })}
      accentColor={accentColor}
      compact={compact}
    />
  </div>
);

// ==================== 标签选择器组件 ====================

const TagSelector: React.FC<{
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
}> = ({ selectedTag, onSelectTag }) => {
  const [customTags, setCustomTags] = useState<string[]>(() => loadCustomTags());
  const [inputVisible, setInputVisible] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const allTags = useMemo(() => [...DEFAULT_TAGS, ...customTags], [customTags]);

  const handleAddCustomTag = useCallback(() => {
    const tag = inputValue.trim();
    if (!tag || allTags.includes(tag)) {
      setInputValue('');
      setInputVisible(false);
      return;
    }
    const updated = [...customTags, tag];
    setCustomTags(updated);
    saveCustomTags(updated);
    onSelectTag(tag);
    setInputValue('');
    setInputVisible(false);
  }, [inputValue, allTags, customTags, onSelectTag]);

  const handleRemoveCustomTag = useCallback(
    (tag: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const updated = customTags.filter((t) => t !== tag);
      setCustomTags(updated);
      saveCustomTags(updated);
      if (selectedTag === tag) onSelectTag(null);
    },
    [customTags, selectedTag, onSelectTag]
  );

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5 text-gray-700">
          <Tag className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-xs font-medium">专注标签</span>
        </div>
        <span className="text-xs text-gray-400">可选</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {allTags.map((tag) => {
          const isCustom = !DEFAULT_TAGS.includes(tag);
          const isActive = selectedTag === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectTag(isActive ? null : tag)}
              aria-pressed={isActive}
              className={`group inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
                isActive
                  ? 'bg-gray-900 text-white border border-gray-900'
                  : 'bg-gray-50/80 text-gray-600 border border-gray-200/90 hover:bg-gray-100 hover:border-gray-300 hover:text-gray-900'
              }`}
            >
              <span>{tag}</span>
              {isCustom && (
                <span
                  role="button"
                  aria-label={`删除标签 ${tag}`}
                  onClick={(e) => handleRemoveCustomTag(tag, e)}
                  className={`inline-flex items-center justify-center rounded p-0.5 transition-colors ${
                    isActive
                      ? 'text-gray-400 hover:text-white'
                      : 'text-gray-400 hover:text-red-500'
                  }`}
                >
                  <X className="w-3 h-3" />
                </span>
              )}
            </button>
          );
        })}

        <AnimatePresence mode="wait">
          {inputVisible ? (
            <motion.div
              key="input"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="inline-flex items-center gap-1.5"
            >
              <input
                autoFocus
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustomTag();
                  if (e.key === 'Escape') {
                    setInputVisible(false);
                    setInputValue('');
                  }
                }}
                placeholder="输入标签"
                className="w-24 min-h-[36px] px-2.5 py-1.5 text-[13px] rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                maxLength={10}
              />
              <button
                type="button"
                onClick={handleAddCustomTag}
                aria-label="确认添加标签"
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-gray-900 text-white hover:bg-gray-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </motion.div>
          ) : (
            <button
              key="add-btn"
              type="button"
              onClick={() => setInputVisible(true)}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-[13px] font-medium border border-dashed border-gray-300 text-gray-500 hover:border-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-colors duration-150 cursor-pointer inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
            >
              <Plus className="w-3.5 h-3.5" />
              自定义
            </button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// ==================== 活动关联组件 ====================

const ActivityLinker: React.FC<{
  events: CalendarEvent[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}> = ({ events, selectedId, onSelect }) => {
  const [expanded, setExpanded] = useState(false);
  const selectedEvent = events.find((e) => e.id === selectedId);

  if (events.length === 0) {
    return (
      <div className="bg-white rounded-2xl px-4 py-3.5 border border-gray-200/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-gray-600">
          <Link2 className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-xs font-medium">关联今日日程</span>
        </div>
        <span className="text-xs text-gray-400">今日暂无活动</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5 text-gray-700">
          <Link2 className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-xs font-medium">关联今日日程</span>
        </div>
        <span className="text-xs text-gray-400">≥3分钟自动打卡</span>
      </div>

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm text-left flex items-center justify-between transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
          selectedEvent
            ? 'bg-primary-50/70 border border-primary-200 text-primary-800 font-medium'
            : 'bg-gray-50/80 border border-gray-200/90 text-gray-500 hover:border-gray-300 hover:text-gray-700'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {selectedEvent && (
            <div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: selectedEvent.color }}
            />
          )}
          <span className="truncate">
            {selectedEvent ? selectedEvent.title : '选择今日活动（可选）'}
          </span>
        </div>
        <ChevronRight
          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-150 ${
            expanded ? 'rotate-90' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="mt-2 space-y-1 max-h-44 overflow-y-auto">
              {selectedId && (
                <button
                  type="button"
                  onClick={() => {
                    onSelect(null);
                    setExpanded(false);
                  }}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg text-xs text-gray-500 hover:bg-gray-50 text-left cursor-pointer transition-colors"
                >
                  不关联活动
                </button>
              )}
              {events.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => {
                    onSelect(event.id);
                    setExpanded(false);
                  }}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-lg text-sm text-left flex items-center gap-2 transition-colors cursor-pointer ${
                    event.id === selectedId
                      ? 'bg-primary-50 text-primary-700 font-medium'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: event.color }}
                  />
                  <span className="truncate">{event.title}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ==================== 主组件 ====================

const FocusSettings: React.FC<FocusSettingsProps> = ({
  onStart,
  todayTotalSeconds,
  todayEvents = [],
}) => {
  const [mode, setMode] = useState<'pomodoro' | 'countdown' | 'stopwatch'>('pomodoro');
  const [workTime, setWorkTime] = useState<TimeParts>({ hours: 0, minutes: 25, seconds: 0 });
  const [restTime, setRestTime] = useState<TimeParts>({ hours: 0, minutes: 5, seconds: 0 });
  const [activePreset, setActivePreset] = useState<number | null>(1);
  const [selectedTag, setSelectedTag] = useState<string | null>('自律');
  const [linkedActivityId, setLinkedActivityId] = useState<string | null>(null);
  // 移动端番茄钟滚轮切换（避免在手机窄屏垂直堆叠两个三列滚轮导致页面过长）
  const [mobileWheelTab, setMobileWheelTab] = useState<'work' | 'rest'>('work');

  const todayDisplay = useMemo(
    () => formatDurationDisplay(todayTotalSeconds),
    [todayTotalSeconds]
  );

  const workSeconds = useMemo(() => toSeconds(workTime), [workTime]);
  const canStart = mode === 'stopwatch' || workSeconds > 0;

  const handlePreset = useCallback((index: number) => {
    const preset = PRESETS[index];
    setWorkTime(preset.work);
    setRestTime(preset.rest);
    setActivePreset(index);
  }, []);

  const handleWorkChange = useCallback((v: TimeParts) => {
    setWorkTime(v);
    setActivePreset(null);
  }, []);

  const handleRestChange = useCallback((v: TimeParts) => {
    setRestTime(v);
    setActivePreset(null);
  }, []);

  const handleStart = useCallback(() => {
    if (mode === 'stopwatch') {
      onStart('stopwatch', 0, 0, selectedTag || undefined, linkedActivityId || undefined);
    } else if (mode === 'countdown') {
      const ws = toSeconds(workTime);
      if (ws > 0) onStart('countdown', ws, 0, selectedTag || undefined, linkedActivityId || undefined);
    } else {
      const ws = toSeconds(workTime);
      const rs = toSeconds(restTime);
      if (ws > 0) onStart('pomodoro', ws, rs, selectedTag || undefined, linkedActivityId || undefined);
    }
  }, [mode, workTime, restTime, onStart, selectedTag, linkedActivityId]);

  const sessionSummary = useMemo(() => {
    if (mode === 'stopwatch') return '正计时 · 自由时长';
    if (mode === 'countdown') return `倒计时 · ${formatTimePartsShort(workTime)}`;
    return `番茄钟 · ${formatTimePartsShort(workTime)}专注 + ${formatTimePartsShort(restTime)}休息`;
  }, [mode, workTime, restTime]);

  return (
    <div className="w-full max-w-xl lg:max-w-none mx-auto flex flex-col gap-4 sm:gap-5">
      {/* 顶部控制栏：移动端上下排列，平板/桌面端左右对齐 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* 模式切换分段器 */}
        <div
          role="tablist"
          aria-label="专注模式"
          className="w-full sm:w-80 grid grid-cols-3 p-1 bg-gray-200/70 rounded-xl order-2 sm:order-1"
        >
          {FOCUS_MODES.map((m) => {
            const isActive = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setMode(m.id)}
                className={`relative min-h-[40px] sm:min-h-[36px] py-1.5 text-sm font-medium rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
                  isActive ? 'text-gray-900' : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="focusModeIndicator"
                    className="absolute inset-0 bg-white rounded-lg shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    transition={{ type: 'spring', damping: 28, stiffness: 340 }}
                  />
                )}
                <span className="relative z-10">{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* 今日专注统计状态条 */}
        <div className="w-full sm:w-auto bg-white rounded-xl border border-gray-200/80 px-4 py-2.5 flex items-center justify-between sm:justify-end gap-4 order-1 sm:order-2">
          <div className="flex items-center gap-2 text-gray-500">
            <Clock className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="text-xs sm:text-sm font-medium">今日已专注</span>
          </div>
          <div className="flex items-center gap-1.5">
            {todayTotalSeconds > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-primary-500" aria-hidden="true" />
            )}
            <span
              className={`text-sm sm:text-base font-semibold tabular-nums ${
                todayTotalSeconds > 0 ? 'text-gray-900' : 'text-gray-400'
              }`}
            >
              {todayDisplay}
            </span>
          </div>
        </div>
      </div>

      {/* 主体双栏工作区：手机/小平板单栏，桌面端 lg 12栅格双栏 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* 左栏 (lg:col-span-7)：时间与节奏配置 */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait" initial={false}>
            {mode !== 'stopwatch' ? (
              <motion.div
                key="timed-panel"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="bg-white rounded-2xl border border-gray-200/80 p-4 sm:p-5 flex flex-col gap-5"
              >
                {/* 快速选择：手机端 3 列大触控区，sm 及以上 5 列等宽单行 */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-medium text-gray-600">快速选择</span>
                    {activePreset === null && (
                      <span className="text-[11px] text-primary-600 font-medium">自定义时长</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {PRESETS.map((preset, i) => {
                      const isActive = activePreset === i;
                      const workMinutes = preset.work.minutes || preset.work.hours * 60;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handlePreset(i)}
                          aria-pressed={isActive}
                          className={`min-h-[52px] py-2 px-2 rounded-xl text-center border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
                            isActive
                              ? 'bg-primary-50/90 border-primary-500 text-primary-700 ring-1 ring-primary-500/15'
                              : 'bg-gray-50/50 text-gray-700 border-gray-200/90 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <span className="block text-xs font-semibold truncate">{preset.label}</span>
                          <span
                            className={`block text-[11px] tabular-nums mt-0.5 whitespace-nowrap ${
                              isActive ? 'text-primary-600/85' : 'text-gray-400'
                            }`}
                          >
                            {workMinutes}
                            {mode === 'pomodoro' ? `+${preset.rest.minutes}分` : '分'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 分隔线 + 滚轮微调区 */}
                <div className="border-t border-gray-100 pt-4">
                  {mode === 'pomodoro' ? (
                    <>
                      {/* 手机端 (< sm)：标签切换单个宽敞滚轮，避免双滚轮叠高挤占视口 */}
                      <div className="sm:hidden">
                        <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl mb-4">
                          <button
                            type="button"
                            onClick={() => setMobileWheelTab('work')}
                            className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                              mobileWheelTab === 'work'
                                ? 'bg-white text-primary-700 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                                : 'text-gray-500'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1">
                              <Zap className="w-3.5 h-3.5 text-primary-600" />
                              专注
                            </span>
                            <span className="tabular-nums font-semibold">
                              {formatTimePartsShort(workTime)}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMobileWheelTab('rest')}
                            className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                              mobileWheelTab === 'rest'
                                ? 'bg-white text-emerald-700 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                                : 'text-gray-500'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1">
                              <Coffee className="w-3.5 h-3.5 text-emerald-600" />
                              休息
                            </span>
                            <span className="tabular-nums font-semibold">
                              {formatTimePartsShort(restTime)}
                            </span>
                          </button>
                        </div>

                        {mobileWheelTab === 'work' ? (
                          <WheelGroup
                            value={workTime}
                            onChange={handleWorkChange}
                            accentColor="#2563eb"
                          />
                        ) : (
                          <WheelGroup
                            value={restTime}
                            onChange={handleRestChange}
                            accentColor="#16a34a"
                          />
                        )}
                      </div>

                      {/* 平板与桌面端 (sm+)：专注时长与休息时长左右并排展示，一目了然 */}
                      <div className="hidden sm:grid sm:grid-cols-2 sm:gap-4 sm:divide-x sm:divide-gray-100">
                        <div>
                          <div className="flex items-center justify-between mb-3 px-1">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
                              <Zap className="w-3.5 h-3.5 text-primary-600" />
                              专注时长
                            </span>
                            <span className="text-xs font-semibold text-primary-600 tabular-nums">
                              {formatTimePartsShort(workTime)}
                            </span>
                          </div>
                          <WheelGroup
                            value={workTime}
                            onChange={handleWorkChange}
                            accentColor="#2563eb"
                            compact
                          />
                        </div>

                        <div className="sm:pl-4">
                          <div className="flex items-center justify-between mb-3 px-1">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
                              <Coffee className="w-3.5 h-3.5 text-emerald-600" />
                              休息时长
                            </span>
                            <span className="text-xs font-semibold text-emerald-600 tabular-nums">
                              {formatTimePartsShort(restTime)}
                            </span>
                          </div>
                          <WheelGroup
                            value={restTime}
                            onChange={handleRestChange}
                            accentColor="#16a34a"
                            compact
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    /* 倒计时模式：单组居中滚轮 */
                    <div>
                      <div className="flex items-center justify-between mb-3 px-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
                          <Zap className="w-3.5 h-3.5 text-primary-600" />
                          专注时长
                        </span>
                        <span className="text-xs font-semibold text-primary-600 tabular-nums">
                          {formatTimePartsShort(workTime)}
                        </span>
                      </div>
                      <WheelGroup
                        value={workTime}
                        onChange={handleWorkChange}
                        accentColor="#2563eb"
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              /* 正计时模式：保持双栏视觉平衡的就绪面板 */
              <motion.div
                key="stopwatch-panel"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="bg-white rounded-2xl border border-gray-200/80 p-6 sm:p-10 flex flex-col items-center justify-center text-center min-h-[220px] lg:min-h-[304px]"
              >
                <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center mb-3">
                  <Timer className="w-5 h-5" />
                </div>
                <p className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight tabular-nums mb-2">
                  00:00
                </p>
                <p className="text-sm font-medium text-gray-700 mb-1">自由正向计时</p>
                <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
                  不设固定上限，按当前心流节奏持续计时。单次满 3 分钟将自动记入统计与关联打卡。
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 右栏 (lg:col-span-5)：标签、日程关联与启动动作 */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <TagSelector selectedTag={selectedTag} onSelectTag={setSelectedTag} />

          <ActivityLinker
            events={todayEvents}
            selectedId={linkedActivityId}
            onSelect={setLinkedActivityId}
          />

          {/* 启动摘要与主按钮 */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
              <span className="truncate tabular-nums">{sessionSummary}</span>
              <span className="shrink-0 font-medium text-gray-700">
                {selectedTag ? `#${selectedTag}` : '无标签'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleStart}
              disabled={!canStart}
              className={`w-full min-h-[48px] py-3 flex items-center justify-center gap-2 text-base font-semibold rounded-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
                canStart
                  ? 'bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white shadow-sm cursor-pointer'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              开始专注
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FocusSettings;
