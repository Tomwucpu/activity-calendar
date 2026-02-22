import { useCallback, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { CalendarEvent, EventCategory } from '../types';
import { useLocalStorage } from './useLocalStorage';
import { formatDate, isEventOnDate, isCheckedInOnDate } from '../utils/dateUtils';

const STORAGE_KEY = 'activity-calendar-events';

export function useEvents() {
  const [events, setEvents] = useLocalStorage<CalendarEvent[]>(STORAGE_KEY, []);

  const addEvent = useCallback((eventData: Omit<CalendarEvent, 'id'>) => {
    const newEvent: CalendarEvent = {
      ...eventData,
      id: uuidv4(),
      checkIns: {},
    };
    setEvents((prev) => [...prev, newEvent]);
    return newEvent;
  }, [setEvents]);

  const updateEvent = useCallback((id: string, eventData: Partial<CalendarEvent>) => {
    setEvents((prev) =>
      prev.map((event) =>
        event.id === id ? { ...event, ...eventData } : event
      )
    );
  }, [setEvents]);

  const deleteEvent = useCallback((id: string) => {
    setEvents((prev) => prev.filter((event) => event.id !== id));
  }, [setEvents]);

  const checkIn = useCallback((id: string, date: string) => {
    setEvents((prev) =>
      prev.map((event) => {
        if (event.id !== id) return event;
        const checkIns = event.checkIns || {};
        return {
          ...event,
          checkIns: {
            ...checkIns,
            [date]: { checked: true, time: new Date().toISOString() },
          },
        };
      })
    );
  }, [setEvents]);

  const uncheckIn = useCallback((id: string, date: string) => {
    setEvents((prev) =>
      prev.map((event) => {
        if (event.id !== id) return event;
        const checkIns = event.checkIns || {};
        return {
          ...event,
          checkIns: {
            ...checkIns,
            [date]: { checked: false },
          },
        };
      })
    );
  }, [setEvents]);

  const isEventCheckedOnDate = useCallback((event: CalendarEvent, date: string): boolean => {
    return isCheckedInOnDate(event, date);
  }, []);

  const getEventsByDate = useCallback((date: Date) => {
    const dateStr = formatDate(date);
    return events.filter((event) => isEventOnDate(event, dateStr));
  }, [events]);

  const getTodayEvents = useCallback(() => {
    const today = formatDate(new Date());
    return events.filter((event) => isEventOnDate(event, today));
  }, [events]);

  const getEventsByCategory = useCallback((category: EventCategory) => {
    return events.filter((event) => event.category === category);
  }, [events]);

  const getCheckedInCount = useCallback((date: Date) => {
    const dateStr = formatDate(date);
    return events.filter(
      (event) => isEventOnDate(event, dateStr) && isCheckedInOnDate(event, dateStr)
    ).length;
  }, [events]);

  const stats = useMemo(() => {
    const total = events.length;
    const today = formatDate(new Date());
    const todayEvents = getTodayEvents();
    const todayCheckedIn = todayEvents.filter((e) => isCheckedInOnDate(e, today)).length;
    
    return {
      total,
      todayTotal: todayEvents.length,
      todayCheckedIn,
    };
  }, [events, getTodayEvents]);

  return {
    events,
    addEvent,
    updateEvent,
    deleteEvent,
    checkIn,
    uncheckIn,
    isEventCheckedOnDate,
    getEventsByDate,
    getTodayEvents,
    getEventsByCategory,
    getCheckedInCount,
    stats,
  };
}
