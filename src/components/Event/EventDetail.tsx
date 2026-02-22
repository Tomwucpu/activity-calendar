import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarEvent, CATEGORY_LABELS } from '../../types';
import { format, parseISO, addMonths, subMonths, addYears, subYears, isSameMonth, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isAfter, isBefore, startOfYear, eachMonthOfInterval, endOfYear } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { isCheckedInOnDate, getDateRange, calculateEventStats, formatDate } from '../../utils/dateUtils';
import { Calendar, BarChart2, ChevronLeft, ChevronRight, Trophy, Target, Activity, Clock } from 'lucide-react';

interface EventDetailProps {
  event: CalendarEvent;
  currentDate: string;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCheckIn: (date: string) => void;
  onUncheckIn: (date: string) => void;
}

const EventDetail: React.FC<EventDetailProps> = ({
  event,
  currentDate,
  onClose,
  onEdit,
  onDelete,
  onCheckIn,
  onUncheckIn,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'report'>('overview');
  const [reportDate, setReportDate] = useState(new Date());
  const [reportView, setReportView] = useState<'month' | 'year'>('month');
  
  const stats = useMemo(() => calculateEventStats(event), [event]);
  
  const eventDate = parseISO(event.date);
  const endDate = event.endDate;
  const eventEndDate = endDate ? parseISO(endDate) : null;
  const dates = eventEndDate && endDate ? getDateRange(event.date, endDate) : [event.date];
  const activeDateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'overview' && activeDateRef.current) {
      activeDateRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeTab]);

  const today = format(new Date(), 'yyyy-MM-dd');

  // Report View Helpers
  const getDayStatusColor = (day: Date) => {
    const dateStr = formatDate(day);
    const isChecked = isCheckedInOnDate(event, dateStr);
    const isFuture = isAfter(day, new Date());
    const isBeforeStart = isBefore(day, parseISO(event.date));
    
    // Check if after end date
    const isAfterEnd = event.endDate && isAfter(day, parseISO(event.endDate));

    if (isChecked) return 'bg-green-500 text-white';
    if (isBeforeStart || isAfterEnd) return 'bg-gray-100 text-gray-300';
    if (isFuture) return 'bg-white text-gray-300 border border-dashed border-gray-200';
    
    // Unchecked past date
    return 'bg-red-50 text-red-400 border border-red-100'; 
  };

  const renderMonthGrid = (monthDate: Date, mini = false) => {
    const start = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });
    const days = [];
    let day = start;

    while (day <= end) {
      days.push(day);
      day = addDays(day, 1);
    }

    return (
      <div className={`grid grid-cols-7 gap-1 ${mini ? 'text-[8px]' : 'text-xs'}`}>
        {!mini && ['一', '二', '三', '四', '五', '六', '日'].map(d => (
          <div key={d} className="text-center text-gray-400 py-1">{d}</div>
        ))}
        {days.map(d => (
          <div
            key={d.toString()}
            className={`aspect-square flex items-center justify-center rounded-md transition-colors ${getDayStatusColor(d)} ${!isSameMonth(d, monthDate) ? 'opacity-30' : ''}`}
            title={format(d, 'yyyy-MM-dd')}
          >
            {!mini && format(d, 'd')}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-[80vh] max-h-[600px] -m-6">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100 bg-white sticky top-0 z-10">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: event.color }}
            />
            <div>
              <h3 className="text-xl font-bold text-gray-900">{event.title}</h3>
              <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                <span className="px-2 py-0.5 bg-gray-100 rounded-full">{CATEGORY_LABELS[event.category]}</span>
                <span>
                  {event.startTime ? `${event.startTime} - ${event.endTime}` : '全天'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={onEdit} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600">
              <span className="sr-only">编辑</span>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
            </button>
            <button onClick={onDelete} className="p-2 hover:bg-red-50 rounded-lg text-red-500">
              <span className="sr-only">删除</span>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </button>
          </div>
        </div>

        <div className="flex gap-4 border-b border-gray-100">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2 px-1 text-sm font-medium transition-colors relative ${activeTab === 'overview' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4" />
              概览
            </div>
            {activeTab === 'overview' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600" />}
          </button>
          <button
            onClick={() => setActiveTab('report')}
            className={`pb-2 px-1 text-sm font-medium transition-colors relative ${activeTab === 'report' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              月度/年度报告
            </div>
            {activeTab === 'report' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600" />}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' ? (
            <motion.div
              key="overview"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-orange-50 p-4 rounded-xl">
                  <div className="flex items-center gap-2 text-orange-600 mb-1">
                    <Trophy className="w-4 h-4" />
                    <span className="text-xs font-medium">累计坚持</span>
                  </div>
                  <div className="text-2xl font-bold text-orange-700">{stats.totalDays} <span className="text-sm font-normal">天</span></div>
                </div>
                <div className="bg-blue-50 p-4 rounded-xl">
                  <div className="flex items-center gap-2 text-blue-600 mb-1">
                    <Activity className="w-4 h-4" />
                    <span className="text-xs font-medium">最高连续</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-700">{stats.maxStreak} <span className="text-sm font-normal">天</span></div>
                </div>
                <div className="bg-green-50 p-4 rounded-xl">
                  <div className="flex items-center gap-2 text-green-600 mb-1">
                    <Target className="w-4 h-4" />
                    <span className="text-xs font-medium">完成率</span>
                  </div>
                  <div className="text-2xl font-bold text-green-700">{stats.completionRate.toFixed(0)}<span className="text-sm">%</span></div>
                </div>
                <div className="bg-purple-50 p-4 rounded-xl">
                  <div className="flex items-center gap-2 text-purple-600 mb-1">
                    <Clock className="w-4 h-4" />
                    <span className="text-xs font-medium">目标进度</span>
                  </div>
                  {stats.remainingDays !== null ? (
                    <div>
                      <div className="text-2xl font-bold text-purple-700">{stats.remainingDays} <span className="text-sm font-normal">天</span></div>
                      <div className="text-xs text-purple-500">剩余天数</div>
                    </div>
                  ) : (
                    <div className="text-lg font-bold text-purple-700 mt-1">长期目标</div>
                  )}
                </div>
              </div>

              {/* Check-in Action */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <span className="text-gray-600">
                  {currentDate === today ? '今日打卡' : '打卡状态'}
                </span>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    if (isCheckedInOnDate(event, currentDate)) onUncheckIn(currentDate);
                    else onCheckIn(currentDate);
                  }}
                  disabled={currentDate !== today}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isCheckedInOnDate(event, currentDate)
                      ? 'bg-green-100 text-green-700 hover:bg-green-200'
                      : currentDate === today
                        ? 'bg-gray-900 text-white hover:bg-gray-800'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {isCheckedInOnDate(event, currentDate) ? '已完成' : '打卡'}
                </motion.button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="report"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setReportView('month')}
                    className={`px-3 py-1 text-sm rounded-md transition-all ${reportView === 'month' ? 'bg-white shadow-sm font-medium' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    月度
                  </button>
                  <button
                    onClick={() => setReportView('year')}
                    className={`px-3 py-1 text-sm rounded-md transition-all ${reportView === 'year' ? 'bg-white shadow-sm font-medium' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    年度
                  </button>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setReportDate(prev => reportView === 'month' ? subMonths(prev, 1) : subYears(prev, 1))}
                    className="p-1 hover:bg-gray-100 rounded-full"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="font-medium min-w-[5rem] text-center">
                    {format(reportDate, reportView === 'month' ? 'yyyy年MM月' : 'yyyy年')}
                  </span>
                  <button
                    onClick={() => setReportDate(prev => reportView === 'month' ? addMonths(prev, 1) : addYears(prev, 1))}
                    className="p-1 hover:bg-gray-100 rounded-full"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {reportView === 'month' ? (
                <div className="bg-white border border-gray-100 rounded-2xl p-4">
                  {renderMonthGrid(reportDate)}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  {eachMonthOfInterval({ start: startOfYear(reportDate), end: endOfYear(reportDate) }).map(month => (
                    <div key={month.toString()} className="space-y-1">
                      <div className="text-[10px] text-gray-500 font-medium">{format(month, 'M月')}</div>
                      {renderMonthGrid(month, true)}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-4 text-xs text-gray-500 justify-center pt-2">
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-500 rounded" /> 已打卡</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-50 text-red-400 border border-red-100 rounded flex items-center justify-center font-bold">!</div> 未打卡</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-gray-100 rounded" /> 无计划</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-white border border-dashed border-gray-200 rounded" /> 未来</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default EventDetail;
