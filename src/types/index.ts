export type ViewType = 'day' | 'month';

export type EventCategory = 'work' | 'life' | 'sport' | 'study' | 'other';

export interface CheckInRecord {
  checked: boolean;
  time?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  color: string;
  category: EventCategory;
  checkIns?: Record<string, CheckInRecord>;
}

export interface DayInfo {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEvent[];
}

export interface WeekInfo {
  days: DayInfo[];
  weekNumber: number;
}

export const EVENT_COLORS = [
  { name: '蓝色', value: '#3b82f6' },
  { name: '绿色', value: '#22c55e' },
  { name: '红色', value: '#ef4444' },
  { name: '黄色', value: '#eab308' },
  { name: '紫色', value: '#a855f7' },
  { name: '粉色', value: '#ec4899' },
  { name: '橙色', value: '#f97316' },
  { name: '青色', value: '#06b6d4' },
] as const;

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  work: '工作',
  life: '生活',
  sport: '运动',
  study: '学习',
  other: '其他',
};

export const CATEGORY_COLORS: Record<EventCategory, string> = {
  work: '#3b82f6',
  life: '#22c55e',
  sport: '#f97316',
  study: '#a855f7',
  other: '#6b7280',
};
