import React from 'react';
import { motion } from 'framer-motion';
import { CalendarEvent } from '../../types';
import { isCheckedInOnDate, isEventOnDate } from '../../utils/dateUtils';
import { format } from 'date-fns';

interface CheckInButtonProps {
  event: CalendarEvent;
  currentDate: string;
  onCheckIn: () => void;
  onUncheckIn: () => void;
}

const CheckInButton: React.FC<CheckInButtonProps> = ({
  event,
  currentDate,
  onCheckIn,
  onUncheckIn,
}) => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const isEventToday = isEventOnDate(event, today);
  const canCheckIn = currentDate === today && isEventToday;
  const isCheckedIn = isCheckedInOnDate(event, currentDate);

  const handleToggle = () => {
    if (isCheckedIn) {
      onUncheckIn();
    } else if (canCheckIn) {
      onCheckIn();
    }
  };

  return (
    <motion.button
      whileHover={{ scale: canCheckIn || isCheckedIn ? 1.05 : 1 }}
      whileTap={{ scale: canCheckIn || isCheckedIn ? 0.95 : 1 }}
      onClick={handleToggle}
      disabled={!canCheckIn && !isCheckedIn}
      className={`flex items-center gap-3 px-4 py-2 rounded-xl font-medium transition-all ${
        isCheckedIn
          ? 'bg-green-100 text-green-700'
          : canCheckIn
            ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            : 'bg-gray-50 text-gray-400 cursor-not-allowed'
      }`}
    >
      <motion.div
        className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${
          isCheckedIn
            ? 'bg-green-500 border-green-500'
            : canCheckIn
              ? 'border-gray-300'
              : 'border-gray-200'
        }`}
      >
        {isCheckedIn && (
          <motion.svg
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="w-4 h-4 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </motion.svg>
        )}
      </motion.div>
      <span>
        {isCheckedIn ? '已打卡' : (canCheckIn ? '点击打卡' : '仅当日可打卡')}
      </span>
    </motion.button>
  );
};

export default CheckInButton;
