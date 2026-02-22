import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { DayInfo } from '../../types';
import { formatDate, isCheckedInOnDate } from '../../utils/dateUtils';

interface MonthViewProps {
  days: DayInfo[];
  onDateClick: (date: Date) => void;
  onEventClick: (eventId: string, date: string) => void;
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

const MonthView: React.FC<MonthViewProps> = ({ days, onDateClick, onEventClick }) => {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="grid grid-cols-7 bg-gray-50">
        {WEEKDAYS.map((day, index) => (
          <div
            key={day}
            className={`py-3 text-center text-sm font-medium ${
              index >= 5 ? 'text-red-400' : 'text-gray-600'
            }`}
          >
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        <AnimatePresence mode="popLayout">
          {days.map((dayInfo, index) => (
            <motion.div
              key={format(dayInfo.date, 'yyyy-MM-dd')}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.005 }}
              onClick={() => onDateClick(dayInfo.date)}
              className={`min-h-[100px] p-2 border-t border-r border-gray-100 cursor-pointer 
                transition-all duration-200 hover:bg-gray-50
                ${!dayInfo.isCurrentMonth ? 'bg-gray-50/50' : 'bg-white'}
                ${dayInfo.isToday ? 'bg-primary-50' : ''}`}
            >
              <div className="flex justify-between items-start mb-1">
                <span
                  className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-sm
                    ${dayInfo.isToday 
                      ? 'bg-primary-600 text-white font-semibold' 
                      : dayInfo.isCurrentMonth 
                        ? 'text-gray-900' 
                        : 'text-gray-400'
                    }`}
                >
                  {format(dayInfo.date, 'd')}
                </span>
                {dayInfo.events.length > 0 && (
                  <span className="text-xs text-gray-400">
                    {dayInfo.events.length}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                {dayInfo.events.slice(0, 3).map((event) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    whileHover={{ scale: 1.02 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEventClick(event.id, formatDate(dayInfo.date));
                    }}
                    className={`px-2 py-1 text-xs rounded truncate cursor-pointer
                      ${isCheckedInOnDate(event, formatDate(dayInfo.date)) ? 'opacity-60 line-through' : ''}`}
                    style={{ 
                      backgroundColor: `${event.color}20`,
                      color: event.color,
                      borderLeft: `3px solid ${event.color}`,
                    }}
                  >
                    {event.title}
                  </motion.div>
                ))}
                {dayInfo.events.length > 3 && (
                  <div className="text-xs text-gray-400 px-2">
                    +{dayInfo.events.length - 3} 更多
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default MonthView;
