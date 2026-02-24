import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useAnimation, PanInfo } from 'framer-motion';
import {
  Play, Tag, Link2, X, Plus, ChevronRight, Clock, Zap, Coffee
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
}> = ({ value, min, max, label, onChange, accentColor }) => {
  const ITEM_HEIGHT = 44; 
  const OPTION_COUNT = max - min + 1;
  const MAX_Y = 0;
  const MIN_Y = -(OPTION_COUNT - 1) * ITEM_HEIGHT;

  const y = useMotionValue(0);
  const controls = useAnimation();
  const wheelAccumulator = useRef(0);
  const lastWheelTime = useRef(0);

  const options = useMemo(() => 
    Array.from({ length: OPTION_COUNT }, (_, i) => min + i),
  [min, OPTION_COUNT]);

  // 同步外部 value 变更
  useEffect(() => {
    const targetY = -(value - min) * ITEM_HEIGHT;
    controls.start({
      y: targetY,
      transition: { type: 'spring', stiffness: 300, damping: 30 }
    });
  }, [value, min, ITEM_HEIGHT, controls]);

  // 修改当前选中值，内部防溢出
  const triggerChange = useCallback((newVal: number) => {
    let safeVal = Math.max(min, Math.min(max, newVal));
    if (safeVal !== value) {
      onChange(safeVal);
    }
  }, [min, max, value, onChange]);

  // 拖拽结束时进行吸附并计算新数据
  const handleDragEnd = (e: any, info: PanInfo) => {
    const currentY = y.get();
    // 加入抛掷初速度的影响预测最终落点
    const predictedY = currentY + info.velocity.y * 0.1;
    let targetY = Math.round(predictedY / ITEM_HEIGHT) * ITEM_HEIGHT;

    // 限制在上下界内
    targetY = Math.max(MIN_Y, Math.min(MAX_Y, targetY));
    
    // 反推 Index 与 Value
    const index = Math.abs(targetY / ITEM_HEIGHT);
    const newValue = min + index;
    triggerChange(newValue);

    controls.start({
      y: targetY,
      transition: { type: 'spring', stiffness: 300, damping: 30 }
    });
  };

  const wheelContainerRef = useRef<HTMLDivElement>(null);

  // 处理滚轮事件（带有简单的防翻转与缓动累计逻辑避免一次滚两格，并且阻止默认页面滚动）
  useEffect(() => {
    const el = wheelContainerRef.current;
    if (!el) return;

    const handleWheelNative = (e: WheelEvent) => {
      e.preventDefault(); // 阻止浏览器默认滚动页面

      const now = Date.now();
      // 简单的防抖：清除 100 毫秒前的蓄力池，以免手滑累加过长
      if (now - lastWheelTime.current > 100) {
        wheelAccumulator.current = 0;
      }
      lastWheelTime.current = now;

      // 根据 Mac 触控板或者普通滚轮的不同，微调一下灵敏度叠加
      const step = Math.sign(e.deltaY) * (Math.abs(e.deltaY) < 10 ? 0.3 : 1);
      wheelAccumulator.current += step;

      // 若累加阈值大于一定幅度则判断滚动一格
      if (Math.abs(wheelAccumulator.current) >= 1) {
        const dir = Math.sign(wheelAccumulator.current);
        triggerChange(value + dir);
        wheelAccumulator.current = 0; // 消耗掉该次动作
      }
    };

    el.addEventListener('wheel', handleWheelNative, { passive: false });
    return () => el.removeEventListener('wheel', handleWheelNative);
  }, [value, triggerChange]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div 
        ref={wheelContainerRef}
        className="relative w-16 h-[132px] overflow-hidden rounded-xl bg-gray-50/50 shadow-inner group select-none touch-none"
        style={{ border: `1.5px solid ${accentColor}30` }}
      >
        {/* 选择框的高亮背景区 */}
        <div 
          className="absolute top-1/2 left-0 right-0 -translate-y-1/2 pointer-events-none z-10"
          style={{ 
            height: ITEM_HEIGHT, 
            background: `linear-gradient(135deg, ${accentColor}1A, ${accentColor}25)`,
            borderTop: `1px solid ${accentColor}20`,
            borderBottom: `1px solid ${accentColor}20`
          }}
        />
        
        {/* 拖拽运动容器 */}
        <motion.div
          className="absolute left-0 right-0 cursor-grab active:cursor-grabbing flex flex-col items-center"
          style={{ 
            y,
            // 上下各留半个显示区域的高度，使得第一项和最后一项能顶到居中位置
            paddingTop: ITEM_HEIGHT,
            paddingBottom: ITEM_HEIGHT 
          }}
          drag="y"
          // 防止拖得过远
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
                className="flex items-center justify-center transition-all duration-200 ease-out"
                style={{ 
                  height: ITEM_HEIGHT,
                  fontSize: isSelected ? '1.5rem' : '1.25rem',
                  fontWeight: isSelected ? 'bold' : '600',
                  color: isSelected ? accentColor : '#cbd5e1',
                  opacity: isSelected ? 1 : 0.6,
                }}
              >
                {String(opt).padStart(2, '0')}
              </div>
            );
          })}
        </motion.div>
      </div>
      <span className="text-xs text-gray-400 font-medium">{label}</span>
    </div>
  );
};

/** 时间选择器（时:分:秒） */
const TimePicker: React.FC<{
  value: TimeParts;
  onChange: (v: TimeParts) => void;
  accentColor: string;
  icon: React.ReactNode;
  title: string;
}> = ({ value, onChange, accentColor, icon, title }) => {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
      {/* 标题 */}
      <div className="flex items-center gap-2 mb-4">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${accentColor}15`, color: accentColor }}
        >
          {icon}
        </div>
        <span className="text-sm font-semibold text-gray-700">{title}</span>
      </div>

      {/* 时:分:秒 滚轮 */}
      <div className="flex items-center justify-center gap-2">
        <NumberWheel
          value={value.hours}
          min={0}
          max={23}
          label="时"
          onChange={(h) => onChange({ ...value, hours: h })}
          accentColor={accentColor}
        />
        <span className="text-xl font-bold text-gray-300 mt-[-24px]">:</span>
        <NumberWheel
          value={value.minutes}
          min={0}
          max={59}
          label="分"
          onChange={(m) => onChange({ ...value, minutes: m })}
          accentColor={accentColor}
        />
        <span className="text-xl font-bold text-gray-300 mt-[-24px]">:</span>
        <NumberWheel
          value={value.seconds}
          min={0}
          max={59}
          label="秒"
          onChange={(s) => onChange({ ...value, seconds: s })}
          accentColor={accentColor}
        />
      </div>
    </div>
  );
};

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

  const handleRemoveCustomTag = useCallback((tag: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customTags.filter((t) => t !== tag);
    setCustomTags(updated);
    saveCustomTags(updated);
    if (selectedTag === tag) onSelectTag(null);
  }, [customTags, selectedTag, onSelectTag]);

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-amber-50 text-amber-500">
          <Tag className="w-4 h-4" />
        </div>
        <span className="text-sm font-semibold text-gray-700">专注标签</span>
        <span className="text-xs text-gray-400 ml-auto">可选</span>
      </div>

      <div className="flex gap-2 flex-wrap">
        {allTags.map((tag) => {
          const isCustom = !DEFAULT_TAGS.includes(tag);
          const isActive = selectedTag === tag;
          return (
            <motion.button
              key={tag}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectTag(isActive ? null : tag)}
              className={`group relative px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25'
                  : 'bg-gray-50 text-gray-600 border border-gray-150 hover:border-amber-200 hover:text-amber-600'
              }`}
            >
              {tag}
              {isCustom && !isActive && (
                <span
                  onClick={(e) => handleRemoveCustomTag(tag, e)}
                  className="absolute -top-1 -right-1 w-4 h-4 bg-gray-300 hover:bg-red-400 text-white rounded-full items-center justify-center text-[10px] hidden group-hover:flex cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </span>
              )}
            </motion.button>
          );
        })}

        {/* 添加自定义标签按钮 */}
        <AnimatePresence>
          {inputVisible ? (
            <motion.div
              key="input"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              className="flex items-center gap-1"
            >
              <input
                autoFocus
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustomTag();
                  if (e.key === 'Escape') { setInputVisible(false); setInputValue(''); }
                }}
                placeholder="输入标签"
                className="w-20 px-2 py-1.5 text-xs rounded-full border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/30 bg-amber-50/50"
                maxLength={10}
              />
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleAddCustomTag}
                className="w-6 h-6 flex items-center justify-center rounded-full bg-amber-500 text-white cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </motion.button>
            </motion.div>
          ) : (
            <motion.button
              key="add-btn"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setInputVisible(true)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold border border-dashed border-gray-300 text-gray-400 hover:border-amber-400 hover:text-amber-500 transition-all cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              自定义
            </motion.button>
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

  if (events.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-violet-50 text-violet-500">
          <Link2 className="w-4 h-4" />
        </div>
        <span className="text-sm font-semibold text-gray-700">关联活动</span>
        <span className="text-xs text-gray-400 ml-auto">可选 · ≥3分钟自动打卡</span>
      </div>

      {/* 已选择的活动 / 展开按钮 */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => setExpanded(!expanded)}
        className={`w-full px-4 py-3 rounded-xl text-sm text-left flex items-center justify-between transition-all cursor-pointer ${
          selectedEvent
            ? 'bg-violet-50 border border-violet-200 text-violet-700'
            : 'bg-gray-50 border border-gray-150 text-gray-500 hover:border-violet-200'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {selectedEvent && (
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: selectedEvent.color }}
            />
          )}
          <span className="truncate">
            {selectedEvent ? selectedEvent.title : '选择今日活动（可选）'}
          </span>
        </div>
        <ChevronRight
          className={`w-4 h-4 flex-shrink-0 transition-transform ${expanded ? 'rotate-90' : ''}`}
        />
      </motion.button>

      {/* 活动列表 */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
              {/* 取消选择 */}
              {selectedId && (
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { onSelect(null); setExpanded(false); }}
                  className="w-full px-3 py-2 rounded-lg text-xs text-gray-400 hover:bg-gray-50 text-left cursor-pointer"
                >
                  不关联活动
                </motion.button>
              )}
              {events.map((event) => (
                <motion.button
                  key={event.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { onSelect(event.id); setExpanded(false); }}
                  className={`w-full px-3 py-2.5 rounded-lg text-sm text-left flex items-center gap-2 transition-colors cursor-pointer ${
                    event.id === selectedId
                      ? 'bg-violet-100 text-violet-700 font-medium'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: event.color }}
                  />
                  <span className="truncate">{event.title}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ==================== 主组件 ====================

const FocusSettings: React.FC<FocusSettingsProps> = ({ onStart, todayTotalSeconds, todayEvents = [] }) => {
  const [mode, setMode] = useState<'pomodoro' | 'countdown' | 'stopwatch'>('pomodoro');
  const [workTime, setWorkTime] = useState<TimeParts>({ hours: 0, minutes: 25, seconds: 0 });
  const [restTime, setRestTime] = useState<TimeParts>({ hours: 0, minutes: 5, seconds: 0 });
  const [activePreset, setActivePreset] = useState<number | null>(1); // 默认选中"标准"
  const [selectedTag, setSelectedTag] = useState<string | null>('自律');
  const [linkedActivityId, setLinkedActivityId] = useState<string | null>(null);

  // 今日已专注时长显示
  const todayDisplay = useMemo(() => formatDurationDisplay(todayTotalSeconds), [todayTotalSeconds]);

  // 总秒数（用于禁用开始按钮）
  const workSeconds = useMemo(() => toSeconds(workTime), [workTime]);

  /** 选择预设 */
  const handlePreset = useCallback((index: number) => {
    const preset = PRESETS[index];
    setWorkTime(preset.work);
    setRestTime(preset.rest);
    setActivePreset(index);
  }, []);

  /** 自定义修改（清除预设选中状态） */
  const handleWorkChange = useCallback((v: TimeParts) => {
    setWorkTime(v);
    setActivePreset(null);
  }, []);

  const handleRestChange = useCallback((v: TimeParts) => {
    setRestTime(v);
    setActivePreset(null);
  }, []);

  /** 开始 */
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

  return (
    <div className="flex flex-col items-center gap-6">
      {/* 今日专注统计 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full bg-gradient-to-br from-slate-50 to-blue-50/50 rounded-2xl p-5 flex items-center gap-4 border border-slate-100"
      >
        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
          <Clock className="w-6 h-6 text-white" />
        </div>
        <div>
          <p className="text-xs text-slate-500 font-medium">今日已专注</p>
          <p className="text-xl font-bold text-slate-800">{todayDisplay}</p>
        </div>
      </motion.div>

      {/* 模式选择器 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full flex p-1 bg-gray-100 rounded-xl"
      >
        {[
          { id: 'pomodoro', label: '番茄时钟' },
          { id: 'countdown', label: '倒计时' },
          { id: 'stopwatch', label: '正计时' },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id as any)}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
              mode === m.id
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            {m.label}
          </button>
        ))}
      </motion.div>

      {/* 标签选择器 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="w-full"
      >
        <TagSelector selectedTag={selectedTag} onSelectTag={setSelectedTag} />
      </motion.div>

      {/* 预设模板（非正计时显示） */}
      <AnimatePresence initial={false}>
        {mode !== 'stopwatch' && (
          <motion.div
            key="presets"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="w-full overflow-hidden"
          >
            <p className="text-xs text-gray-400 font-medium mb-2 px-1">快速选择</p>
            <div className="flex gap-2 flex-wrap pb-2">
              {PRESETS.map((preset, i) => (
                <motion.button
                  key={i}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handlePreset(i)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                    activePreset === i
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25'
                      : 'bg-white text-gray-600 border border-gray-150 hover:border-blue-200 hover:text-blue-600 shadow-sm'
                  }`}
                >
                  {preset.label}
                  <span className={`block text-[10px] mt-0.5 ${activePreset === i ? 'text-blue-100' : 'text-gray-400'}`}>
                    {preset.work.minutes || preset.work.hours * 60}分{mode === 'pomodoro' && `+${preset.rest.minutes}分`}
                  </span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 专注时长选择器（非正计时） */}
      <AnimatePresence initial={false}>
        {mode !== 'stopwatch' && (
          <motion.div
            key="work-time"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="w-full overflow-hidden"
          >
            <div className="pb-4">
              <TimePicker
                value={workTime}
                onChange={handleWorkChange}
                accentColor="#3b82f6"
                icon={<Zap className="w-4 h-4" />}
                title="专注时长"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 休息时长选择器（仅番茄钟） */}
      <AnimatePresence initial={false}>
        {mode === 'pomodoro' && (
          <motion.div
            key="rest-time"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="w-full overflow-hidden"
          >
            <div className="pb-4">
              <TimePicker
                value={restTime}
                onChange={handleRestChange}
                accentColor="#22c55e"
                icon={<Coffee className="w-4 h-4" />}
                title="休息时长"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 活动关联 */}
      {todayEvents.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.11 }}
          className="w-full"
        >
          <ActivityLinker
            events={todayEvents}
            selectedId={linkedActivityId}
            onSelect={setLinkedActivityId}
          />
        </motion.div>
      )}

      {/* 开始按钮 */}
      <motion.button
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleStart}
        disabled={mode !== 'stopwatch' && workSeconds === 0}
        className={`w-full py-4 flex items-center justify-center gap-3 text-lg font-bold rounded-2xl shadow-xl transition-all duration-300 cursor-pointer ${
          (mode === 'stopwatch' || workSeconds > 0)
            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-blue-500/30 hover:shadow-blue-500/50'
            : 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
        }`}
      >
        <Play className="w-5 h-5" />
        开始专注
      </motion.button>
    </div>
  );
};

export default FocusSettings;
