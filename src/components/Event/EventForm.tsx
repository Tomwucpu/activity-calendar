import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarEvent, EventCategory, EVENT_COLORS, CATEGORY_LABELS, CATEGORY_COLORS } from '../../types';
import { formatDate } from '../../utils/dateUtils';

interface EventFormProps {
  onSubmit: (event: Omit<CalendarEvent, 'id'>) => void;
  onCancel: () => void;
  initialData?: CalendarEvent;
  defaultDate?: Date;
}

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
  const [startTime, setStartTime] = useState(initialData?.startTime || '');
  const [endTime, setEndTime] = useState(initialData?.endTime || '');
  const [color, setColor] = useState(initialData?.color || EVENT_COLORS[0].value);
  const [category, setCategory] = useState<EventCategory>(initialData?.category || 'work');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      date,
      endDate: isMultiDay && endDate ? endDate : undefined,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      color,
      category,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          活动标题 *
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="输入活动标题"
          className="input-field"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          描述
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="活动描述（可选）"
          className="input-field resize-none"
          rows={3}
        />
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="multiDay"
          checked={isMultiDay}
          onChange={(e) => {
            setIsMultiDay(e.target.checked);
            if (!e.target.checked) setEndDate('');
          }}
          className="w-4 h-4 text-primary-600 rounded border-gray-300 focus:ring-primary-500"
        />
        <label htmlFor="multiDay" className="text-sm text-gray-700">
          多日活动
        </label>
      </div>

      <div className={isMultiDay ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-1'}>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {isMultiDay ? '开始日期 *' : '日期 *'}
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input-field"
            required
          />
        </div>
        {isMultiDay && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              结束日期 *
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              min={date}
              className="input-field"
              required={isMultiDay}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            开始时间
          </label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            结束时间
          </label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          分类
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
                setColor(CATEGORY_COLORS[cat]);
              }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                category === cat
                  ? 'text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              style={category === cat ? { backgroundColor: CATEGORY_COLORS[cat] } : {}}
            >
              {CATEGORY_LABELS[cat]}
            </motion.button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          颜色标签
        </label>
        <div className="flex flex-wrap gap-2">
          {EVENT_COLORS.map((c) => (
            <motion.button
              key={c.value}
              type="button"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setColor(c.value)}
              className={`w-8 h-8 rounded-full transition-all ${
                color === c.value ? 'ring-2 ring-offset-2 ring-gray-400' : ''
              }`}
              style={{ backgroundColor: c.value }}
              title={c.name}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-4">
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
          {initialData ? '保存' : '添加'}
        </motion.button>
      </div>
    </form>
  );
};

export default EventForm;
