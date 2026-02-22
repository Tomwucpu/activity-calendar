import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  addWeeks,
  isSameMonth,
  isSameDay,
  isToday,
  getWeek,
  parseISO,
  differenceInDays,
  isBefore,
  isAfter,
  max,
  min,
} from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { DayInfo, WeekInfo, CalendarEvent } from '../types';

export interface EventStats {
  totalDays: number;
  checkedDays: number;
  streak: number;
  maxStreak: number;
  completionRate: number;
  remainingDays: number | null;
}

export const calculateEventStats = (event: CalendarEvent): EventStats => {
  const startDate = parseISO(event.date);
  const today = new Date();
  const endDate = event.endDate ? parseISO(event.endDate) : null;
  
  // Determine the effective end date for calculation (up to today or end date, whichever is earlier)
  const effectiveEndDate = endDate && isBefore(endDate, today) ? endDate : today;
  
  // Calculate date range array
  const dates = getDateRange(event.date, formatDate(effectiveEndDate));
  
  let checkedDays = 0;
  let currentStreak = 0;
  let maxStreak = 0;
  let tempStreak = 0;

  dates.forEach((date) => {
    const isChecked = isCheckedInOnDate(event, date);
    if (isChecked) {
      checkedDays++;
      tempStreak++;
    } else {
      maxStreak = Math.max(maxStreak, tempStreak);
      tempStreak = 0;
    }
  });
  maxStreak = Math.max(maxStreak, tempStreak);

  // Calculate current streak (counting backwards from today)
  // If today is checked, streak starts from today.
  // If today is NOT checked, streak starts from yesterday (if yesterday checked).
  // Actually, standard logic: count consecutive checked days from effective end backwards.
  // But if effective end is Today and Today is NOT checked, we check Yesterday.
  // If Yesterday is checked, streak is alive.
  
  // Let's re-calculate streak accurately from the end.
  let streak = 0;
  for (let i = dates.length - 1; i >= 0; i--) {
    const date = dates[i];
    const isChecked = isCheckedInOnDate(event, date);
    
    // If it's today and not checked, we skip it (don't break streak yet, wait for user to check in).
    if (date === formatDate(today) && !isChecked) {
      continue;
    }
    
    if (isChecked) {
      streak++;
    } else {
      break;
    }
  }

  const totalDaysElapsed = dates.length;
  const completionRate = totalDaysElapsed > 0 ? (checkedDays / totalDaysElapsed) * 100 : 0;
  
  let remainingDays: number | null = null;
  if (endDate) {
    if (isAfter(endDate, today)) {
      remainingDays = differenceInDays(endDate, today);
    } else {
      remainingDays = 0;
    }
  }

  return {
    totalDays: checkedDays, // "Total persistence days" usually means checked days
    checkedDays,
    streak,
    maxStreak,
    completionRate,
    remainingDays,
  };
};

export const formatDate = (date: Date): string => {
  return format(date, 'yyyy-MM-dd');
};

export const formatDisplayDate = (date: Date): string => {
  return format(date, 'yyyy年MM月dd日', { locale: zhCN });
};

export const formatMonthYear = (date: Date): string => {
  return format(date, 'yyyy年MM月', { locale: zhCN });
};

export const formatWeekDay = (date: Date): string => {
  return format(date, 'EEEE', { locale: zhCN });
};

export const formatShortWeekDay = (date: Date): string => {
  return format(date, 'EEE', { locale: zhCN });
};

export const getDaysInMonth = (date: Date, events: CalendarEvent[]): DayInfo[] => {
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days: DayInfo[] = [];
  let currentDate = startDate;

  while (currentDate <= endDate) {
    const dateStr = formatDate(currentDate);
    let dayEvents = events.filter((event) => isEventOnDate(event, dateStr));
    dayEvents = sortEventsWithCheckedIn(dayEvents, dateStr);

    days.push({
      date: new Date(currentDate),
      isCurrentMonth: isSameMonth(currentDate, date),
      isToday: isToday(currentDate),
      events: dayEvents,
    });

    currentDate = addDays(currentDate, 1);
  }

  return days;
};

export const getWeeksInMonth = (date: Date, events: CalendarEvent[]): WeekInfo[] => {
  const days = getDaysInMonth(date, events);
  const weeks: WeekInfo[] = [];

  for (let i = 0; i < days.length; i += 7) {
    const weekDays = days.slice(i, i + 7);
    weeks.push({
      days: weekDays,
      weekNumber: getWeek(weekDays[0].date, { weekStartsOn: 1 }),
    });
  }

  return weeks;
};

export const getDaysInWeek = (date: Date, events: CalendarEvent[]): DayInfo[] => {
  const weekStart = startOfWeek(date, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
  const days: DayInfo[] = [];
  let currentDate = weekStart;

  while (currentDate <= weekEnd) {
    const dateStr = formatDate(currentDate);
    const dayEvents = events.filter((event) => isEventOnDate(event, dateStr));

    days.push({
      date: new Date(currentDate),
      isCurrentMonth: true,
      isToday: isToday(currentDate),
      events: dayEvents,
    });

    currentDate = addDays(currentDate, 1);
  }

  return days;
};

export const getHours = (): string[] => {
  return Array.from({ length: 24 }, (_, i) => 
    `${i.toString().padStart(2, '0')}:00`
  );
};

export const isCurrentHour = (hour: number): boolean => {
  const now = new Date();
  return now.getHours() === hour;
};

export const parseTimeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export const isEventOnDate = (event: CalendarEvent, dateStr: string): boolean => {
  if (event.endDate) {
    return event.date <= dateStr && dateStr <= event.endDate;
  }
  return event.date === dateStr;
};

export const isCheckedInOnDate = (event: CalendarEvent, dateStr: string): boolean => {
  return event.checkIns?.[dateStr]?.checked ?? false;
};

export const getCheckInTime = (event: CalendarEvent, dateStr: string): string | undefined => {
  return event.checkIns?.[dateStr]?.time;
};

export const sortEventsWithCheckedIn = (events: CalendarEvent[], dateStr: string): CalendarEvent[] => {
  return [...events].sort((a, b) => {
    const aChecked = isCheckedInOnDate(a, dateStr);
    const bChecked = isCheckedInOnDate(b, dateStr);
    if (aChecked !== bChecked) {
      return aChecked ? 1 : -1;
    }
    if (!a.startTime) return 1;
    if (!b.startTime) return -1;
    return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
  });
};

export const getDateRange = (startDate: string, endDate: string): string[] => {
  const dates: string[] = [];
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  let current = start;
  
  while (current <= end) {
    dates.push(formatDate(current));
    current = addDays(current, 1);
  }
  
  return dates;
};

export const getEventPosition = (startTime: string, endTime: string): { top: number; height: number } => {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);
  const top = (startMinutes / 1440) * 100;
  const height = ((endMinutes - startMinutes) / 1440) * 100;
  return { top, height };
};

export const navigateMonth = (date: Date, direction: 'prev' | 'next'): Date => {
  return direction === 'prev' ? addMonths(date, -1) : addMonths(date, 1);
};

export const navigateWeek = (date: Date, direction: 'prev' | 'next'): Date => {
  return direction === 'prev' ? addWeeks(date, -1) : addWeeks(date, 1);
};

export const navigateDay = (date: Date, direction: 'prev' | 'next'): Date => {
  return direction === 'prev' ? addDays(date, -1) : addDays(date, 1);
};

export const isSameDate = (date1: Date, date2: Date): boolean => {
  return isSameDay(date1, date2);
};

export const getEventsForDate = (events: CalendarEvent[], date: Date): CalendarEvent[] => {
  const dateStr = formatDate(date);
  return events.filter((event) => isEventOnDate(event, dateStr));
};

export const sortEventsByTime = (events: CalendarEvent[]): CalendarEvent[] => {
  return [...events].sort((a, b) => {
    if (!a.startTime) return 1;
    if (!b.startTime) return -1;
    return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
  });
};

export interface EventLayout {
  event: CalendarEvent;
  columnIndex: number;
  totalColumns: number;
}

export const calculateEventLayout = (events: CalendarEvent[]): EventLayout[] => {
  const timedEvents = events
    .filter(e => e.startTime && e.endTime)
    .sort((a, b) => {
      const aStart = parseTimeToMinutes(a.startTime!);
      const bStart = parseTimeToMinutes(b.startTime!);
      return aStart - bStart;
    });

  if (timedEvents.length === 0) return [];

  const columns: { events: CalendarEvent[]; endMinutes: number }[] = [];

  for (const event of timedEvents) {
    const eventStart = parseTimeToMinutes(event.startTime!);
    const eventEnd = parseTimeToMinutes(event.endTime!);

    let placedColumn = -1;
    for (let i = 0; i < columns.length; i++) {
      if (columns[i].endMinutes <= eventStart) {
        placedColumn = i;
        break;
      }
    }

    if (placedColumn >= 0) {
      columns[placedColumn].events.push(event);
      columns[placedColumn].endMinutes = eventEnd;
    } else {
      columns.push({ events: [event], endMinutes: eventEnd });
    }
  }

  const totalColumns = columns.length;
  const result: EventLayout[] = [];

  for (let colIndex = 0; colIndex < columns.length; colIndex++) {
    for (const event of columns[colIndex].events) {
      result.push({
        event,
        columnIndex: colIndex,
        totalColumns,
      });
    }
  }

  return result;
};
