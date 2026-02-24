import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarEvent, CATEGORY_LABELS } from '../../types';
import { format, parseISO, addMonths, subMonths, addYears, subYears, isSameMonth, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isAfter, isBefore, startOfYear, eachMonthOfInterval, endOfYear } from 'date-fns';
import { isCheckedInOnDate, calculateEventStats, formatDate } from '../../utils/dateUtils';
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

    if (isChecked) return 'bg-green-500 text-white shadow-sm shadow-green-500/20';
    if (isBeforeStart || isAfterEnd) return 'bg-gray-50 text-gray-400 opacity-60';
    if (isFuture) return 'bg-white text-gray-400 border border-dashed border-gray-200';
    
    // Unchecked past date
    return 'bg-red-50 text-red-500 font-bold border border-red-100 shadow-sm shadow-red-500/10'; 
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
            className={`aspect-square flex items-center justify-center rounded-lg transition-all duration-300 ${getDayStatusColor(d)} ${!isSameMonth(d, monthDate) ? 'opacity-30 grayscale' : 'hover:scale-110 hover:z-10 cursor-default'}`}
            title={format(d, 'yyyy-MM-dd')}
          >
            {/* 年视图不展示数字 */}
            {!mini && <span className={!isSameMonth(d, monthDate) ? 'opacity-50' : ''}>{format(d, 'd')}</span>}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col -mx-6 -my-4 min-h-[460px]">
      {/* 头部区域，包含名称和操作按钮。移除 sticky 定位，让整体结构随滚动条自然流动，避免和 Modal 冲突 */}
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100 bg-white/80 backdrop-blur-sm">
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

        <div className="flex gap-6 border-b border-gray-100 mt-2">
          {/* 增加标签之间的间距，让可点击区域更大，提升交互体验 */}
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 px-2 text-sm font-medium transition-colors relative ${activeTab === 'overview' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-800'}`}
          >
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4" />
              概览
            </div>
            {activeTab === 'overview' && (
              <motion.div 
                layoutId="tab" 
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 rounded-t-full" 
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('report')}
            className={`pb-3 px-2 text-sm font-medium transition-colors relative ${activeTab === 'report' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-800'}`}
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              月度/年度报告
            </div>
            {activeTab === 'report' && (
              <motion.div 
                layoutId="tab" 
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 rounded-t-full" 
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            )}
          </button>
        </div>
      </div>

      {/* 移除内部的 flex-1, overflow-y-auto, scrollbar-hide 等滚动条属性 */}
      <div className="p-6">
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
                {/* 统计卡片：添加更细致的阴影和渐变，使其看起来更高级 */}
                <motion.div 
                  whileHover={{ y: -2, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }}
                  className="bg-gradient-to-br from-orange-50 to-orange-100/50 p-4 rounded-2xl border border-orange-100/50"
                >
                  <div className="flex items-center gap-2 text-orange-600 mb-1">
                    <Trophy className="w-4 h-4" />
                    <span className="text-xs font-medium">累计坚持</span>
                  </div>
                  <div className="text-2xl font-bold text-orange-700">{stats.totalDays} <span className="text-sm font-normal opacity-70">天</span></div>
                </motion.div>
                <motion.div 
                  whileHover={{ y: -2, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }}
                  className="bg-gradient-to-br from-blue-50 to-blue-100/50 p-4 rounded-2xl border border-blue-100/50"
                >
                  <div className="flex items-center gap-2 text-blue-600 mb-1">
                    <Activity className="w-4 h-4" />
                    <span className="text-xs font-medium">最高连续</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-700">{stats.maxStreak} <span className="text-sm font-normal opacity-70">天</span></div>
                </motion.div>
                <motion.div 
                  whileHover={{ y: -2, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }}
                  className="bg-gradient-to-br from-green-50 to-green-100/50 p-4 rounded-2xl border border-green-100/50"
                >
                  <div className="flex items-center gap-2 text-green-600 mb-1">
                    <Target className="w-4 h-4" />
                    <span className="text-xs font-medium">完成率</span>
                  </div>
                  <div className="text-2xl font-bold text-green-700">{stats.completionRate.toFixed(0)}<span className="text-sm opacity-70">%</span></div>
                </motion.div>
                <motion.div 
                  whileHover={{ y: -2, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }}
                  className="bg-gradient-to-br from-purple-50 to-purple-100/50 p-4 rounded-2xl border border-purple-100/50"
                >
                  <div className="flex items-center gap-2 text-purple-600 mb-1">
                    <Clock className="w-4 h-4" />
                    <span className="text-xs font-medium">目标进度</span>
                  </div>
                  {stats.remainingDays !== null ? (
                    <div>
                      <div className="text-2xl font-bold text-purple-700">{stats.remainingDays} <span className="text-sm font-normal opacity-70">天</span></div>
                      <div className="text-xs text-purple-500/80 mt-0.5">距离目标剩余时间</div>
                    </div>
                  ) : (
                    <div className="text-lg font-bold text-purple-700 mt-1">长期坚持</div>
                  )}
                </motion.div>
              </div>

              {/* Check-in Action */}
              {/* 打卡按钮组：优化背景并更新文字颜色、文案与悬浮态 */}
              <div className="flex items-center justify-between p-5 bg-white border border-gray-100 shadow-sm rounded-2xl mt-4">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-gray-900">
                    {currentDate === today ? '今日打卡 (Today)' : '历史补卡 (Past)'}
                  </span>
                  <span className="text-xs text-gray-500 mt-0.5">
                    {currentDate === today ? '开始今天的习惯吧！' : '可以补签或取消之前的记录'}
                  </span>
                </div>
                <motion.button
                  whileHover={currentDate === today || isCheckedInOnDate(event, currentDate) ? { scale: 1.05, y: -1 } : {}}
                  whileTap={currentDate === today || isCheckedInOnDate(event, currentDate) ? { scale: 0.95 } : {}}
                  onClick={() => {
                    if (isCheckedInOnDate(event, currentDate)) onUncheckIn(currentDate);
                    else onCheckIn(currentDate);
                  }}
                  disabled={isAfter(parseISO(currentDate), parseISO(today))}
                  className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 shadow-sm ${
                    isCheckedInOnDate(event, currentDate)
                      ? 'bg-green-500 text-white hover:bg-green-600 hover:shadow-green-500/25'
                      : currentDate === today
                        ? 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                        : isAfter(parseISO(currentDate), parseISO(today))
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed opacity-50 shadow-none'
                          : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {/* 根据打卡状态切换文字 */}
                  {isCheckedInOnDate(event, currentDate) ? '🎉 已打卡' : (isAfter(parseISO(currentDate), parseISO(today)) ? '🗓️ 未到时间' : '✅ 立即打卡')}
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
                <div className="flex bg-gray-100/80 p-1.5 rounded-xl">
                  {/* 使用更明显的高亮显示当前选择的视图 */}
                  <button
                    onClick={() => setReportView('month')}
                    className={`px-4 py-1.5 text-sm rounded-lg transition-all duration-300 ${reportView === 'month' ? 'bg-white text-gray-900 shadow-sm font-semibold' : 'text-gray-500 hover:text-gray-900'}`}
                  >
                    月份
                  </button>
                  <button
                    onClick={() => setReportView('year')}
                    className={`px-4 py-1.5 text-sm rounded-lg transition-all duration-300 ${reportView === 'year' ? 'bg-white text-gray-900 shadow-sm font-semibold' : 'text-gray-500 hover:text-gray-900'}`}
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
                <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-5">
                  {renderMonthGrid(reportDate)}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-5 bg-white border border-gray-100 shadow-sm rounded-2xl p-5">
                  {eachMonthOfInterval({ start: startOfYear(reportDate), end: endOfYear(reportDate) }).map(month => (
                    <div key={month.toString()} className="space-y-1.5">
                      <div className="text-[10px] text-gray-500 font-bold tracking-wider text-center">{format(month, 'M月')}</div>
                      {renderMonthGrid(month, true)}
                    </div>
                  ))}
                </div>
              )}

              {/* 更新底部图例 */}
              <div className="flex flex-wrap gap-5 text-xs text-gray-600 justify-center pt-4">
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 bg-green-500 shadow-sm shadow-green-500/20 rounded-[4px]" /> 
                  <span className="font-medium">已打卡</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 bg-red-50 text-red-500 border border-red-100 shadow-sm shadow-red-500/10 rounded-[4px] flex items-center justify-center font-bold text-[10px]">!</div> 
                  <span className="font-medium">未打卡</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 bg-gray-50 rounded-[4px]" /> 
                  <span className="font-medium">无计划</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 bg-white border border-dashed border-gray-200 rounded-[4px]" /> 
                  <span className="font-medium">未来日期</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default EventDetail;
