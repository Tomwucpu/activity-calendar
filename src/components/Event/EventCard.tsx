import React from 'react';
import { motion } from 'framer-motion';
import { CalendarEvent } from '../../types';
import { CATEGORY_LABELS } from '../../types';
import { isCheckedInOnDate } from '../../utils/dateUtils';

interface EventCardProps {
  event: CalendarEvent;
  currentDate: string;
  onClick: () => void;
  onCheckIn: () => void;
  onUncheckIn: () => void;
  onEdit: () => void;
  onDelete: () => void;
  showActions?: boolean;
  canCheckIn?: boolean;
}

const EventCard: React.FC<EventCardProps> = ({
  event,
  currentDate,
  onClick,
  onCheckIn,
  onUncheckIn,
  onEdit,
  onDelete,
  showActions = true,
  canCheckIn = false,
}) => {
  const isCheckedIn = isCheckedInOnDate(event, currentDate);

  const formatDateRange = () => {
    if (event.endDate) {
      const start = event.date.slice(5).replace('-', '/');
      const end = event.endDate.slice(5).replace('-', '/');
      return `${start} - ${end}`;
    }
    return event.date.slice(5).replace('-', '/');
  };

  const handleCheckInClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canCheckIn) return;
    
    if (isCheckedIn) {
      onUncheckIn();
    } else {
      onCheckIn();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -100 }}
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      className="card cursor-pointer group relative overflow-hidden"
      style={{
        borderLeftWidth: '4px',
        borderLeftColor: event.color,
      }}
    >
      <div className="flex items-start gap-3">
        <motion.button
          whileHover={{ scale: canCheckIn ? 1.1 : 1 }}
          whileTap={{ scale: canCheckIn ? 0.9 : 1 }}
          onClick={handleCheckInClick}
          disabled={!canCheckIn}
          className={`flex-shrink-0 w-6 h-6 mt-0.5 rounded border-2 flex items-center justify-center transition-all ${
            isCheckedIn
              ? 'bg-green-500 border-green-500'
              : canCheckIn
                ? 'border-gray-300 hover:border-green-400 hover:bg-green-50'
                : 'border-gray-200 opacity-50 cursor-not-allowed'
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
        </motion.button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className={`font-medium text-gray-900 truncate ${isCheckedIn ? 'line-through opacity-60' : ''}`}>
              {event.title}
            </h3>
          </div>
          
          {event.description && (
            <p className="text-sm text-gray-500 mt-1 line-clamp-2">
              {event.description}
            </p>
          )}

          <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
            <span className="px-2 py-0.5 rounded-full" style={{ backgroundColor: `${event.color}20`, color: event.color }}>
              {CATEGORY_LABELS[event.category]}
            </span>
            <span>{formatDateRange()}</span>
            {event.startTime && event.endTime && (
              <span>{event.startTime} - {event.endTime}</span>
            )}
          </div>
        </div>

        {showActions && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </motion.button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default EventCard;
