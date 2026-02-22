import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarEvent } from '../../types';
import EventCard from './EventCard';
import { sortEventsWithCheckedIn } from '../../utils/dateUtils';

interface EventListProps {
  events: CalendarEvent[];
  currentDate: string;
  onEventClick: (event: CalendarEvent) => void;
  onCheckIn: (eventId: string) => void;
  onUncheckIn: (eventId: string) => void;
  onEdit: (event: CalendarEvent) => void;
  onDelete: (eventId: string) => void;
  canCheckIn?: (event: CalendarEvent) => boolean;
  emptyMessage?: string;
}

const EventList: React.FC<EventListProps> = ({
  events,
  currentDate,
  onEventClick,
  onCheckIn,
  onUncheckIn,
  onEdit,
  onDelete,
  canCheckIn,
  emptyMessage = '暂无活动',
}) => {
  const sortedEvents = sortEventsWithCheckedIn(events, currentDate);

  if (sortedEvents.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center py-12 text-gray-400"
      >
        <svg className="w-16 h-16 mx-auto mb-4 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p>{emptyMessage}</p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-3">
      <AnimatePresence mode="popLayout">
        {sortedEvents.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            currentDate={currentDate}
            onClick={() => onEventClick(event)}
            onCheckIn={() => onCheckIn(event.id)}
            onUncheckIn={() => onUncheckIn(event.id)}
            onEdit={() => onEdit(event)}
            onDelete={() => onDelete(event.id)}
            canCheckIn={canCheckIn ? canCheckIn(event) : false}
          />
        ))}
      </AnimatePresence>
    </div>
  );
};

export default EventList;
