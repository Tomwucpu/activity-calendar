import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { differenceInDays, addDays, addMonths, addYears, parseISO, startOfDay, isSameDay } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { CalendarEvent, EventCategory, EVENT_COLORS, CATEGORY_LABELS, CATEGORY_COLORS } from '../../types';
import { formatDate } from '../../utils/dateUtils';
import { Clock, Calendar as CalendarIcon, Target } from 'lucide-react';

interface EventFormProps {
  onSubmit: (event: Omit<CalendarEvent, 'id'>) => void;
  onCancel: () => void;
  initialData?: CalendarEvent;
  defaultDate?: Date;
}

const QUICK_TARGETS = [
  { label: '21天', action: (start: Date) => addDays(start, 20) },
  { label: '1个月', action: (start: Date) => addDays(addMonths(start, 1), -1) },
  { label: '3个月', action: (start: Date) => addDays(addMonths(start, 3), -1) },
  { label: '半年', action: (start: Date) => addDays(addMonths(start, 6), -1) },
  { label: '1年', action: (start: Date) => addDays(addYears(start, 1), -1) },
  { label: '无期限', action: () => parseISO('2099-12-31') }, // Use a far future date for "no deadline"
];

const EventForm: React.FC<EventFormProps> = ({
  onSubmit,
  onCancel,
  initialData,
  defaultDate,
}) => {
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [date, setDate] = useState(
    initialData?.date || (defaultDate ? formatDate(defaultDate) : formatDate(new Date()))
  );
  const [endDate, setEndDate] = useState(initialData?.endDate || '');
  const [isMultiDay, setIsMultiDay] = useState(!!initialData?.endDate);
  
  // New state for All-day selection
  const [isAllDay, setIsAllDay] = useState(!initialData?.startTime);
  const [startTime, setStartTime] = useState(initialData?.startTime || '09:00');
  const [endTime, setEndTime] = useState(initialData?.endTime || '10:00');
  
  const [color, setColor] = useState(initialData?.color || EVENT_COLORS[0].value);
  const [category, setCategory] = useState<EventCategory>(initialData?.category || 'work');

  // Helper functions for date context
  const getRelativeDateText = (dateStr: string) => {
    if (!dateStr) return '';
    const targetDate = startOfDay(parseISO(dateStr));
    const today = startOfDay(new Date());
    const diff = differenceInDays(targetDate, today);

    if (diff === 0) return '今天';
    if (diff === 1) return '明天';
    if (diff === 2) return '后天';
    if (diff === -1) return '昨天';
    if (diff === -2) return '前天';
    
    return diff > 0 ? `${diff} 天后` : `${Math.abs(diff)} 天前`;
  };

  const getDurationText = (startStr: string, endStr: string) => {
    if (!startStr || !endStr) return '';
    const start = startOfDay(parseISO(startStr));
    const end = startOfDay(parseISO(endStr));
    const diff = differenceInDays(end, start) + 1; // Inclusive duration
    
    if (diff <= 0) return '日期无效';
    if (endStr === '2099-12-31') return '持续：无限制';
    return `持续：${diff} 天`;
  };

  const handleQuickTarget = (calculateDate: (start: Date) => Date) => {
    if (!date) return;
    const startDate = parseISO(date);
    const calculatedEndDate = calculateDate(startDate);
    
    setIsMultiDay(true);
    setEndDate(formatDate(calculatedEndDate));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      date,
      endDate: isMultiDay && endDate ? endDate : undefined,
      startTime: isAllDay ? undefined : startTime,
      endTime: isAllDay ? undefined : endTime,
      color,
      category,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Title & Description Section */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            活动标题 *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="输入活动标题，例如：早起打卡"
            className="input-field shadow-sm"
            required
            autoFocus
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            描述
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="添加活动细节或目标..."
            className="input-field resize-none shadow-sm"
            rows={2}
          />
        </div>
      </div>
      
      <hr className="border-gray-100" />

      {/* Date & Time Section */}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-primary-500" />
            日期安排
          </label>
          
          <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-lg border border-gray-100 transition-colors">
            <input
              type="checkbox"
              id="multiDay"
              checked={isMultiDay}
              onChange={(e) => {
                setIsMultiDay(e.target.checked);
                if (!e.target.checked) setEndDate('');
              }}
              className="w-4 h-4 text-primary-600 rounded border-gray-300 focus:ring-primary-500 cursor-pointer"
            />
            <label htmlFor="multiDay" className="text-sm font-medium text-gray-700 cursor-pointer pr-1">
              设定持续目标 (多日)
            </label>
          </div>
        </div>

        {/* Date Inputs */}
        <div className={isMultiDay ? 'grid grid-cols-2 gap-4' : 'grid grid-cols-1'}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              开始日期 *
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                // Adjust endDate if it's before the new start date
                if (isMultiDay && endDate && e.target.value > endDate) {
                  setEndDate(e.target.value);
                }
              }}
              className="input-field"
              required
            />
            {date && (
              <p className="mt-1 text-xs text-gray-500 pl-1 font-medium select-none">
                {getRelativeDateText(date)}
              </p>
            )}
          </div>
          
          {isMultiDay && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="relative"
            >
              <label className="block text-sm font-medium text-gray-700 mb-1">
                结束日期 *
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={date} // Prevent picking an end date before start date
                className={`input-field ${endDate === '2099-12-31' ? 'text-primary-600 font-bold bg-primary-50' : ''}`}
                required={isMultiDay}
              />
              {endDate && (
                <p className={`mt-1 text-xs pl-1 font-bold select-none ${endDate === '2099-12-31' ? 'text-primary-600' : 'text-primary-500'}`}>
                  {getDurationText(date, endDate)}
                </p>
              )}
            </motion.div>
          )}
        </div>

        {/* Quick Targets (Only visible when multi-day logic can be applied) */}
        <div className="bg-gray-50/80 rounded-xl p-3 border border-gray-100/80">
          <label className="block text-[11px] font-bold tracking-wider text-gray-400 uppercase mb-2 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" /> 快捷目标
          </label>
          <div className="flex flex-wrap gap-2">
            {QUICK_TARGETS.map((target) => (
              <button
                key={target.label}
                type="button"
                onClick={() => handleQuickTarget(target.action)}
                className="px-2.5 py-1 text-xs font-medium bg-white text-gray-600 border border-gray-200 rounded text-center hover:bg-primary-50 hover:text-primary-600 hover:border-primary-200 transition-all active:scale-95"
              >
                {target.label}
              </button>
            ))}
          </div>
        </div>

        {/* Time Selector */}
        <div className="pt-2">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary-500" />
              时间段
            </label>
            
            {/* All-Day Toggle */}
            <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200 shadow-inner">
              <button
                type="button"
                onClick={() => setIsAllDay(true)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                  isAllDay ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                全天
              </button>
              <button
                type="button"
                onClick={() => setIsAllDay(false)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                  !isAllDay ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                自定义时间
              </button>
            </div>
          </div>

          {/* Detailed Time Inputs (Only show when not all-day) */}
          {!isAllDay && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="grid grid-cols-2 gap-4 overflow-hidden"
            >
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  开始时间
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="input-field max-w-full"
                  required={!isAllDay}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  结束时间
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="input-field max-w-full"
                  required={!isAllDay}
                />
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <hr className="border-gray-100" />

      {/* Aesthetics Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-2">
        <div>
          <label className="block text-sm font-bold text-gray-800 mb-3">
            分类标签
          </label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(CATEGORY_LABELS) as EventCategory[]).map((cat) => (
              <motion.button
                key={cat}
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setCategory(cat);
                  setColor(CATEGORY_COLORS[cat]); // Match default color with category
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                  category === cat
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}
                style={category === cat ? { backgroundColor: CATEGORY_COLORS[cat] } : {}}
              >
                {CATEGORY_LABELS[cat]}
              </motion.button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-800 mb-3">
            主题颜色
          </label>
          <div className="flex flex-wrap gap-2">
            {EVENT_COLORS.map((c) => (
              <motion.button
                key={c.value}
                type="button"
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.85 }}
                onClick={() => setColor(c.value)}
                className={`w-7 h-7 rounded-full shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-gray-300 ${
                  color === c.value ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-110'
                }`}
                style={{ backgroundColor: c.value }}
                title={c.name}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 pt-4 border-t border-gray-100">
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onCancel}
          className="flex-1 btn-secondary"
        >
          取消
        </motion.button>
        <motion.button
          type="submit"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex-1 btn-primary"
        >
          {initialData ? '保存活动' : '添加活动'}
        </motion.button>
      </div>
    </form>
  );
};

export default EventForm;
