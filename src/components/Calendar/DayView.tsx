import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, isToday } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { DayInfo, CalendarEvent, CATEGORY_LABELS } from '../../types';
import { sortEventsByTime, isCheckedInOnDate, formatDate } from '../../utils/dateUtils';
import { Check, Clock, Plus, Circle, CheckCircle2 } from 'lucide-react';

interface DayViewProps {
  dayInfo: DayInfo;
  onEventClick: (eventId: string, date: string) => void;
  onTimeSlotClick: (date: Date, time: string) => void;
  onCheckIn: (eventId: string, date: string) => void;
  onUncheckIn: (eventId: string, date: string) => void;
}

const DayView: React.FC<DayViewProps> = ({ dayInfo, onEventClick, onTimeSlotClick, onCheckIn, onUncheckIn }) => {
  const dateStr = formatDate(dayInfo.date);
  
  // Separate all-day events and timed events
  const allDayEvents = dayInfo.events.filter(e => !e.startTime);
  const timedEvents = sortEventsByTime(dayInfo.events.filter(e => e.startTime));
  const sortedEvents = [...allDayEvents, ...timedEvents];
  const isDayToday = isToday(dayInfo.date);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden min-h-[600px] flex flex-col">
      {/* Header */}
      <div className="py-6 px-8 bg-gray-50/50 border-b border-gray-100">
        <div className="flex items-center gap-4">
          <div
            className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center shadow-sm
              ${isDayToday
                ? 'bg-primary-600 text-white shadow-primary-500/30'
                : 'bg-white text-gray-900 border border-gray-100'
              }`}
          >
            <span className="text-xs font-medium opacity-80">
              {format(dayInfo.date, 'EEE', { locale: zhCN })}
            </span>
            <span className="text-2xl font-bold">
              {format(dayInfo.date, 'd')}
            </span>
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900">
              {format(dayInfo.date, 'yyyy年MM月dd日', { locale: zhCN })}
            </div>
            <div className="text-sm text-gray-500 mt-1 flex items-center gap-2">
              <span className="bg-gray-100 px-2 py-0.5 rounded-full text-xs">
                {dayInfo.events.length} 个活动
              </span>
              {dayInfo.events.length === 0 && (
                <span className="text-gray-400">今日暂无安排</span>
              )}
            </div>
          </div>
          <div className="flex-1" />
          <button
            onClick={() => onTimeSlotClick(dayInfo.date, '09:00')}
            className="p-2 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm group"
            title="添加活动"
          >
            <Plus className="w-5 h-5 group-hover:scale-110 transition-transform" />
          </button>
        </div>
      </div>

      {/* Timeline List */}
      <div className="flex-1 p-8 overflow-y-auto">
        {sortedEvents.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60">
            <Clock className="w-16 h-16 mb-4 text-gray-200" />
            <p>点击上方 + 号添加活动</p>
          </div>
        ) : (
          <div className="space-y-0">
            <AnimatePresence mode="popLayout">
              {sortedEvents.map((event, index) => {
                const isChecked = isCheckedInOnDate(event, dateStr);
                const isAllDay = !event.startTime;
                
                return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="group flex gap-6"
                    onClick={() => onEventClick(event.id, dateStr)}
                  >
                    {/* Time Column */}
                    <div className="w-24 text-right flex-shrink-0 pt-1">
                      {isAllDay ? (
                        <span className="text-sm font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                          全天
                        </span>
                      ) : (
                        <div>
                          <div className={`text-2xl font-bold leading-none mb-1 ${isChecked ? 'text-gray-300' : 'text-gray-900'}`}>
                            {event.startTime}
                          </div>
                          <div className="text-xs text-gray-400 font-medium">
                            {event.endTime}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Timeline Line */}
                    <div className="relative flex flex-col items-center">
                      <div 
                        className={`w-4 h-4 rounded-full border-4 z-10 bg-white transition-colors
                          ${isChecked 
                            ? 'border-gray-300' 
                            : 'border-primary-500 shadow-[0_0_0_4px_rgba(59,130,246,0.1)]'}`} 
                        style={{ borderColor: isChecked ? undefined : event.color }}
                      />
                      <div className="w-0.5 flex-1 bg-gray-100 -my-2 group-last:hidden" />
                    </div>

                    {/* Content Card */}
                    <div className="flex-1 pb-10 min-w-0">
                      <div 
                        className={`p-4 rounded-2xl border transition-all cursor-pointer hover:shadow-md
                          ${isChecked 
                            ? 'bg-gray-50 border-gray-100' 
                            : 'bg-white border-gray-100 hover:border-primary-200'}`}
                        style={{ borderLeft: `4px solid ${event.color}` }}
                      >
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1 min-w-0">
                            <h3 className={`text-lg font-bold mb-1 truncate ${isChecked ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                              {event.title}
                            </h3>
                            {event.description && (
                              <p className="text-sm text-gray-500 line-clamp-2 mb-2">
                                {event.description}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-2">
                              <span 
                                className="px-2 py-0.5 rounded-full text-xs font-medium"
                                style={{ backgroundColor: `${event.color}15`, color: event.color }}
                              >
                                {CATEGORY_LABELS[event.category]}
                              </span>
                              {isChecked && (
                                <span className="flex items-center gap-1 text-xs text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded-full">
                                  <Check className="w-3 h-3" />
                                  已打卡
                                </span>
                              )}
                            </div>
                          </div>
                          
                          <div 
                            className={`p-2 rounded-full transition-all flex items-center justify-center
                              ${isChecked 
                                ? 'text-green-500 bg-green-50' 
                                : isDayToday 
                                  ? 'text-gray-300 hover:text-primary-600 hover:bg-primary-50' 
                                  : 'text-gray-200 cursor-not-allowed'}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isDayToday) return;
                              if (isChecked) {
                                onUncheckIn(event.id, dateStr);
                              } else {
                                onCheckIn(event.id, dateStr);
                              }
                            }}
                          >
                             {isChecked ? (
                               <CheckCircle2 className="w-6 h-6" />
                             ) : (
                               <Circle className="w-6 h-6" />
                             )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

export default DayView;
