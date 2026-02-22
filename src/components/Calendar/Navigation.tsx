import React from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthYear, formatWeekDay, formatDate } from '../../utils/dateUtils';

interface NavigationProps {
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  currentDate: Date;
  view: 'day' | 'week' | 'month';
}

const Navigation: React.FC<NavigationProps> = ({
  onPrev,
  onNext,
  onToday,
  currentDate,
  view,
}) => {
  const getTitle = () => {
    switch (view) {
      case 'month':
        return formatMonthYear(currentDate);
      case 'week':
        return `${formatMonthYear(currentDate)} - 第${getWeekNumber(currentDate)}周`;
      case 'day':
        return `${formatDate(currentDate)} ${formatWeekDay(currentDate)}`;
      default:
        return '';
    }
  };

  const getWeekNumber = (date: Date) => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  };

  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-4">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onPrev}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </motion.button>
        <motion.h2
          key={getTitle()}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xl font-semibold text-gray-900 min-w-[200px] text-center"
        >
          {getTitle()}
        </motion.h2>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onNext}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </motion.button>
      </div>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onToday}
        className="px-4 py-2 text-sm font-medium text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
      >
        今天
      </motion.button>
    </div>
  );
};

export default Navigation;
