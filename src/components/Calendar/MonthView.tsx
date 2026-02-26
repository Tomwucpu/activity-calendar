import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format, isAfter, startOfDay, isSameDay } from "date-fns";
import { DayInfo, CalendarEvent } from "../../types";
import { formatDate, isCheckedInOnDate } from "../../utils/dateUtils";
import { useSettings } from "../../hooks/useSettings";
import { Check, Calendar as CalendarIcon, AlignLeft, X, Clock } from "lucide-react";

interface MonthViewProps {
  days: DayInfo[];
  onDateClick: (date: Date) => void;
  onEventClick: (eventId: string, date: string) => void;
}

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

const MonthView: React.FC<MonthViewProps> = ({
  days,
  onDateClick,
  onEventClick,
}) => {
  const { settings } = useSettings();
  const [viewMode, setViewMode] = useState<"calendar" | "matrix" | "duration">(
    settings.defaultMonthViewMode,
  );
  const [durationDisplayMode, setDurationDisplayMode] = useState<"list" | "calendar">(
    settings.defaultDurationDisplayMode,
  );
  const today = startOfDay(new Date());

  // Extracted logic for generating Habit Matrix data from flat calendar days
  // Shared data for Matrix and Duration views
  const { uniqueEvents, daysInMonth } = useMemo(() => {
    // 1. Filter out only days that belong to the current month
    const currentMonthDays = days.filter((d) => d.isCurrentMonth);
    if (currentMonthDays.length === 0) return { uniqueEvents: [], daysInMonth: [] };

    // 2. Extract unique events across the entire month
    const uniqueEventsMap = new Map<string, CalendarEvent>();
    currentMonthDays.forEach((day) => {
      day.events.forEach((event) => {
        if (!uniqueEventsMap.has(event.id)) {
          uniqueEventsMap.set(event.id, event);
        }
      });
    });
    const uniqueEvents = Array.from(uniqueEventsMap.values());

    return { uniqueEvents, daysInMonth: currentMonthDays };
  }, [days]);

  const renderCalendarView = () => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-100">
        {WEEKDAYS.map((day, index) => (
          <div
            key={day}
            className={`py-3 text-center text-sm font-medium ${
              index >= 5 ? "text-red-400" : "text-gray-600"
            }`}
          >
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        <AnimatePresence mode="popLayout">
          {days.map((dayInfo, index) => {
            const dayStart = startOfDay(dayInfo.date);
            const isFutureDay = isAfter(dayStart, today);

            return (
              <motion.div
                key={format(dayInfo.date, "yyyy-MM-dd")}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ delay: index * 0.005, duration: 0.2 }}
                onClick={() => onDateClick(dayInfo.date)}
                className={`min-h-[120px] p-1.5 sm:p-2 border-t border-r border-gray-100 cursor-pointer 
                  transition-all duration-200 hover:bg-gray-50
                  ${!dayInfo.isCurrentMonth ? "bg-gray-50/40 opacity-70" : "bg-white"}
                  ${dayInfo.isToday ? "bg-primary-50/30" : ""}`}
              >
                <div className="flex justify-between items-start mb-1.5 px-0.5">
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full text-xs sm:text-sm transition-colors
                      ${
                        dayInfo.isToday
                          ? "bg-primary-600 text-white font-bold shadow-sm shadow-primary-500/30"
                          : dayInfo.isCurrentMonth
                            ? "text-gray-900 font-medium"
                            : "text-gray-400"
                      }`}
                  >
                    {format(dayInfo.date, "d")}
                  </span>
                  {dayInfo.events.length > 0 && (
                    <span className="text-[10px] sm:text-xs text-gray-400 font-medium bg-gray-100/80 px-1.5 py-0.5 rounded-md">
                      {dayInfo.events.length} 项
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  {dayInfo.events.slice(0, 3).map((event) => {
                    const dateStr = formatDate(dayInfo.date);
                    const isChecked = isCheckedInOnDate(event, dateStr);

                    let status: "checked" | "missed" | "today_todo" | "future" =
                      "today_todo";
                    if (isChecked) {
                      status = "checked";
                    } else if (isFutureDay) {
                      status = "future";
                    } else if (dayInfo.isToday) {
                      status = "today_todo";
                    } else {
                      status = "missed";
                    }

                    let baseClass =
                      "relative px-2 py-1 text-[10px] sm:text-xs rounded-md truncate cursor-pointer transition-all flex items-center justify-between gap-1 overflow-hidden";

                    let dynamicStyle = {};
                    let dynamicClass = "";

                    switch (status) {
                      case "checked":
                        dynamicClass =
                          "bg-green-50 text-green-700 border-l-[3px] border-green-500 opacity-80 hover:opacity-100";
                        break;
                      case "missed":
                        dynamicClass =
                          "bg-red-50 text-red-500 border-l-[3px] border-red-400 opacity-80 hover:opacity-100 line-through";
                        break;
                      case "future":
                        dynamicClass =
                          "bg-gray-50 text-gray-400 border-l-[3px] border-dashed border-gray-300 hover:bg-gray-100";
                        break;
                      case "today_todo":
                        dynamicClass =
                          "bg-blue-50 text-blue-700 border-l-[4px] border-blue-500 font-bold shadow-sm ring-1 ring-blue-100 hover:scale-[1.02]";
                        break;
                    }

                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEventClick(event.id, dateStr);
                        }}
                        className={`${baseClass} ${dynamicClass}`}
                        style={
                          Object.keys(dynamicStyle).length > 0
                            ? dynamicStyle
                            : undefined
                        }
                        title={event.title}
                      >
                        <span className="truncate flex-1">{event.title}</span>
                        {status === "checked" && (
                          <Check className="w-3 h-3 text-green-600 flex-shrink-0" />
                        )}
                        {status === "missed" && (
                          <X className="w-3 h-3 text-red-400 flex-shrink-0" />
                        )}
                        {status === "today_todo" && (
                          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse flex-shrink-0" />
                        )}
                      </motion.div>
                    );
                  })}
                  {dayInfo.events.length > 3 && (
                    <div className="text-[10px] sm:text-xs text-gray-400 px-2 font-medium hover:text-primary-600 transition-colors">
                      +{dayInfo.events.length - 3} 更多...
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );

  const renderMatrixView = () => {

    if (uniqueEvents.length === 0) {
      return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center text-gray-400">
          <AlignLeft className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p>本月暂无长期活动可供追踪。</p>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
        {/* Matrix Area */}
        <div className="w-full">
          <div className="w-full">
            {/* Table Header: Days */}
            <div className="flex bg-gray-50 border-b border-gray-100">
              <div className="w-24 sm:w-32 md:w-40 flex-shrink-0 py-2 sm:py-3 px-2 sm:px-4 font-bold text-gray-700 bg-gray-50 border-r border-gray-100 flex items-center truncate text-xs sm:text-sm">
                活动项目
              </div>
              <div className="flex-1 flex px-0.5 sm:px-1">
                {daysInMonth.map((dayInfo: DayInfo) => {
                  const isTodayDay = isSameDay(startOfDay(dayInfo.date), today);
                  const isWeekend =
                    dayInfo.date.getDay() === 0 || dayInfo.date.getDay() === 6;

                  return (
                    <div
                      key={format(dayInfo.date, "yyyy-MM-dd")}
                      className={`flex-1 flex flex-col items-center justify-end py-1 sm:py-2 border-r border-gray-100/30 last:border-r-0
                          ${isTodayDay ? "bg-primary-50/50" : ""}
                        `}
                    >
                      <span
                        className={`text-[8px] sm:text-[10px] leading-none mb-0.5 hidden md:block ${isWeekend ? "text-red-400" : "text-gray-400"}`}
                      >
                        {
                          WEEKDAYS[
                            dayInfo.date.getDay() === 0
                              ? 6
                              : dayInfo.date.getDay() - 1
                          ]
                        }
                      </span>
                      <span
                        className={`text-[10px] sm:text-xs font-bold leading-none ${isTodayDay ? "text-primary-600" : "text-gray-700"}`}
                      >
                        {format(dayInfo.date, "d")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Table Body: Events vs Days */}
            <div className="divide-y divide-gray-100/50">
              {uniqueEvents.map((event: CalendarEvent) => (
                <div
                  key={event.id}
                  className="flex hover:bg-gray-50/50 transition-colors group"
                >
                  {/* Y-Axis fixed label */}
                  <div
                    className="w-24 sm:w-32 md:w-40 flex-shrink-0 py-2 sm:py-3 px-2 sm:px-4 bg-white border-r border-gray-100 flex items-center gap-1.5 sm:gap-2 group-hover:bg-gray-50/80 transition-colors cursor-pointer overflow-hidden"
                    onClick={() =>
                      onEventClick(event.id, formatDate(today))
                    } // Opens detail for today
                  >
                    <div
                      className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: event.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div
                        className="text-[10px] sm:text-xs font-bold text-gray-800 truncate"
                        title={event.title}
                      >
                        {event.title}
                      </div>
                    </div>
                  </div>

                  {/* X-Axis Cells */}
                  <div className="flex-1 flex px-0.5 sm:px-1">
                    {daysInMonth.map((dayInfo: DayInfo) => {
                      const dateStr = formatDate(dayInfo.date);
                      const dayStart = startOfDay(dayInfo.date);
                      const isFutureDay = isAfter(dayStart, today);

                      // Check if the event is actually scheduled for this day
                      const isScheduledToday = dayInfo.events.some(
                        (e: CalendarEvent) => e.id === event.id,
                      );

                      const isTodayDay = isSameDay(dayStart, today);
                      let cellState:
                        | "not-scheduled"
                        | "checked"
                        | "missed"
                        | "today_todo"
                        | "future" = "not-scheduled";

                      if (isScheduledToday) {
                        const isChecked = isCheckedInOnDate(event, dateStr);
                        if (isChecked) {
                          cellState = "checked";
                        } else if (isFutureDay) {
                          cellState = "future";
                        } else if (isTodayDay) {
                          cellState = "today_todo";
                        } else {
                          cellState = "missed";
                        }
                      }

                      return (
                        <div
                          key={dateStr}
                          className="flex-1 flex items-center justify-center p-0.5 sm:p-1 border-r border-gray-100/30 last:border-r-0"
                          onClick={() => {
                            if (isScheduledToday) {
                              onEventClick(event.id, dateStr);
                            } else {
                              onDateClick(dayInfo.date); // Open day to potentially add it
                            }
                          }}
                        >
                          <div
                            className={`w-full aspect-square max-w-[14px] sm:max-w-[20px] rounded-[3px] sm:rounded-[4px] flex items-center justify-center transition-all
                              ${cellState !== "not-scheduled" ? "cursor-pointer hover:opacity-80 shadow-sm" : "opacity-30"}
                              ${cellState === "today_todo" ? "ring-2 ring-blue-300 ring-offset-1 animate-pulse" : ""}
                            `}
                            style={
                              cellState === "checked"
                                ? { backgroundColor: "#10b981" } // green-500
                                : cellState === "missed"
                                  ? { backgroundColor: "#ef4444" } // red-500
                                  : cellState === "today_todo"
                                    ? { backgroundColor: "#3b82f6" } // blue-500
                                    : cellState === "future"
                                      ? {
                                          border: `1.5px dashed #9ca3af`,
                                          backgroundColor: "transparent",
                                        } // gray-400
                                      : { backgroundColor: "#f3f4f6" } // not-scheduled
                            }
                            title={`${format(dayInfo.date, "MM月dd日")}: ${cellState === "checked" ? "已打卡" : cellState === "missed" ? "未打卡" : cellState === "today_todo" ? "今日期待" : cellState === "future" ? "未来计划" : "无需打卡"}`}
                          >
                            {cellState === "checked" && (
                              <Check className="w-2 h-2 sm:w-3 sm:h-3 text-white stroke-[3]" />
                            )}
                            {cellState === "missed" && (
                              <X className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-white stroke-[3]" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="bg-gray-50/50 p-4 border-t border-gray-100 text-xs sm:text-sm text-gray-600 flex flex-wrap items-center gap-x-6 gap-y-2 justify-center">
          <span className="font-bold text-gray-400 mr-2 uppercase tracking-wider text-[11px]">
            图例提示
          </span>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded flex items-center justify-center bg-green-500 text-white shadow-sm">
              <Check className="w-3 h-3" />
            </div>
            <span>已打卡 (绿色)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded flex items-center justify-center bg-red-500 text-white shadow-sm">
              <X className="w-3 h-3" />
            </div>
            <span>漏打卡 (红色)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded flex items-center justify-center bg-blue-500 ring-2 ring-blue-300 ring-offset-1 shadow-sm animate-pulse"></div>
            <span>今日期待 (蓝色)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded border-2 border-dashed border-gray-400"></div>
            <span>未来计划 (灰色)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-gray-100 opacity-30"></div>
            <span>无活动</span>
          </div>
        </div>
      </div>
    );
  };

  const renderDurationCalendarView = () => {
    // Group days into weeks for grid display
    const weeks: DayInfo[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    return (
      <div className="bg-white rounded-b-2xl overflow-hidden">
        {/* Weekday Header */}
        <div className="grid grid-cols-7 bg-gray-50/50 border-b border-gray-100">
          {WEEKDAYS.map((day, index) => (
            <div key={day} className={`py-2 text-center text-[10px] font-bold ${index >= 5 ? "text-red-400" : "text-gray-400"}`}>
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="flex flex-col">
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="grid grid-cols-7 border-b border-gray-100 last:border-b-0 min-h-[80px]">
              {week.map((day, dayIdx) => {
                const dateStr = formatDate(day.date);
                const isTodayDay = isSameDay(day.date, today);
                
                // Get events that are active on this specific day
                const activeEvents = uniqueEvents.filter(event => {
                  const startStr = event.date;
                  const endStr = event.endDate || event.date;
                  return dateStr >= startStr && dateStr <= endStr;
                });

                return (
                  <div 
                    key={dayIdx} 
                    className={`relative p-1 border-r border-gray-50 last:border-r-0 transition-colors hover:bg-gray-50/30 ${!day.isCurrentMonth ? "bg-gray-50/20 opacity-40" : "bg-white"}`}
                    onClick={() => onDateClick(day.date)}
                  >
                    <div className={`text-[10px] font-bold mb-1 ${isTodayDay ? "text-primary-600 ring-2 ring-primary-100 bg-primary-50 rounded px-1 -mx-1" : "text-gray-400"}`}>
                      {format(day.date, 'd')}
                    </div>
                    
                    <div className="space-y-0.5">
                      {activeEvents.slice(0, 5).map(event => {
                        const startStr = event.date;
                        const endStr = event.endDate || event.date;
                        
                        const isStart = dateStr === startStr;
                        const isEnd = dateStr === endStr;
                        const isWeekStart = dayIdx === 0;
                        const isWeekEnd = dayIdx === 6;

                        return (
                          <div 
                            key={event.id}
                            className="h-3 sm:h-4 cursor-pointer transition-all hover:opacity-100 relative group/span flex items-center px-1 overflow-hidden"
                            style={{ 
                              backgroundColor: event.color,
                              borderRadius: `${(isStart || isWeekStart) ? '4px' : '0'} ${(isEnd || isWeekEnd) ? '4px' : '0'} ${(isEnd || isWeekEnd) ? '4px' : '0'} ${(isStart || isWeekStart) ? '4px' : '0'}`,
                              opacity: 0.8
                            }}
                            title={event.title}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEventClick(event.id, dateStr);
                            }}
                          >
                            <span className="text-[7px] sm:text-[8px] text-white font-bold leading-none truncate pointer-events-none">
                              {event.title}
                            </span>
                            {(isStart || isWeekStart) && (
                              <div className="absolute inset-0 bg-white/20 opacity-0 group-hover/span:opacity-100 pointer-events-none" />
                            )}
                          </div>
                        );
                      })}
                      {activeEvents.length > 5 && (
                        <div className="text-[8px] text-gray-300 text-center leading-none">...</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderDurationView = () => {
    if (uniqueEvents.length === 0) {
      return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center text-gray-400">
          <Clock className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p>本月暂无活动持续周期数据。</p>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
        {/* Sub-view Content */}
        <div className="relative">
          <AnimatePresence mode="wait">
            {durationDisplayMode === 'list' ? (
              <motion.div
                key="list"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.2 }}
                className="w-full overflow-x-auto no-scrollbar"
              >
                <div className="min-w-[800px]">
                  {/* Header: Dates */}
                  <div className="flex bg-gray-50 border-b border-gray-100">
                    <div className="w-40 flex-shrink-0 py-3 px-4 font-bold text-gray-700 border-r border-gray-100">活动项目</div>
                    <div className="flex-1 flex relative">
                      {daysInMonth.map((day: DayInfo, idx: number) => (
                        <div key={idx} className="flex-1 border-r border-gray-100/50 text-center py-2">
                          <span className={`text-[10px] font-bold ${isSameDay(day.date, today) ? 'text-primary-600' : 'text-gray-400'}`}>
                            {format(day.date, 'd')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Rows: Events */}
                  <div className="divide-y divide-gray-100">
                    {uniqueEvents.map((event: CalendarEvent) => {
                      const startStr = event.date;
                      const endStr = event.endDate || event.date;
                      
                      const monthStartStr = formatDate(daysInMonth[0].date);
                      const monthEndStr = formatDate(daysInMonth[daysInMonth.length - 1].date);
                      
                      const effectiveStart = startStr < monthStartStr ? monthStartStr : startStr;
                      const effectiveEnd = endStr > monthEndStr ? monthEndStr : endStr;
                      
                      const todayStr = formatDate(today);
                      const isEventActiveToday = todayStr >= effectiveStart && todayStr <= effectiveEnd;

                      const startIndex = daysInMonth.findIndex((d: DayInfo) => formatDate(d.date) === effectiveStart);
                      const endIndex = daysInMonth.findIndex((d: DayInfo) => formatDate(d.date) === effectiveEnd);

                      if (startIndex === -1 || endIndex === -1) return null;

                      const span = endIndex - startIndex + 1;
                      const dayWidth = 100 / daysInMonth.length;
                      
                      const todayIndex = daysInMonth.findIndex((d: DayInfo) => formatDate(d.date) === todayStr);

                      return (
                        <div key={event.id} className="flex hover:bg-gray-50/50 transition-colors group h-14 relative">
                          <div 
                            className="w-40 flex-shrink-0 px-4 flex items-center gap-2 border-r border-gray-100 cursor-pointer overflow-hidden z-10 bg-white group-hover:bg-gray-50/50"
                            onClick={() => onEventClick(event.id, startStr)}
                          >
                            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: event.color }} />
                            <span className="text-xs font-semibold text-gray-700 truncate">{event.title}</span>
                          </div>
                          
                          <div className="flex-1 flex relative items-center px-0.5">
                            {/* Background Grid Lines */}
                            <div className="absolute inset-0 flex pointer-events-none">
                              {daysInMonth.map((day: DayInfo, i: number) => {
                                const isTargetToday = i === todayIndex;
                                return (
                                  <div 
                                    key={i} 
                                    className={`flex-1 border-r border-gray-100/30 last:border-r-0 ${isTargetToday ? 'bg-primary-50/20' : ''}`} 
                                  />
                                );
                              })}
                            </div>

                            {/* Today Vertical Line Indicator */}
                            {todayIndex !== -1 && (
                              <div 
                                className="absolute top-0 bottom-0 w-[2px] bg-primary-400/40 z-20 pointer-events-none shadow-[0_0_8px_rgba(59,130,246,0.3)]"
                                style={{ 
                                  left: `${(todayIndex + 0.5) * dayWidth}%` 
                                }}
                              >
                                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-primary-500 shadow-sm shadow-primary-500/50" />
                              </div>
                            )}
                            
                            <motion.div
                              initial={{ scaleX: 0, originX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ delay: 0.1, duration: 0.4 }}
                              className={`relative h-8 rounded-lg shadow-sm flex items-center px-3 overflow-hidden group/bar cursor-pointer z-10 border transition-all
                                ${isEventActiveToday ? 'ring-2 ring-primary-400/30' : ''}`}
                              style={{ 
                                marginLeft: `${startIndex * dayWidth}%`,
                                width: `${span * dayWidth}%`,
                                backgroundColor: isEventActiveToday ? `${event.color}30` : `${event.color}15`,
                                borderColor: isEventActiveToday ? `${event.color}60` : `${event.color}30`,
                              }}
                              onClick={() => onEventClick(event.id, startStr)}
                            >
                              <div className="absolute left-0 top-0 bottom-0 w-1 shadow-inner" style={{ backgroundColor: event.color }} />
                              <div className="flex flex-col min-w-0 flex-1 ml-0.5 relative z-10">
                                <span className={`text-[10px] font-bold truncate leading-tight mb-0.5`} style={{ color: event.color }}>
                                  {event.title}
                                </span>
                                <span className="text-[8px] opacity-70 leading-none truncate" style={{ color: event.color }}>
                                  {span} 天 {isEventActiveToday && '• 正在进行中'}
                                </span>
                              </div>
                              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover/bar:opacity-100 transition-opacity" />
                            </motion.div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="calendar"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.2 }}
                className="w-full"
              >
                {renderDurationCalendarView()}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Style Switcher Footer */}
        <div className="flex justify-between items-center bg-gray-50/80 p-3 border-t border-gray-100">
          <div className="flex bg-white rounded-lg p-0.5 shadow-sm border border-gray-200 ml-1">
             <button 
                onClick={() => setDurationDisplayMode('list')}
                className={`p-1.5 rounded-md transition-all ${durationDisplayMode === 'list' ? 'bg-primary-100 text-primary-600 shadow-inner' : 'text-gray-400 hover:text-gray-600'}`}
                title="列表展现"
             >
                <AlignLeft className="w-4 h-4" />
             </button>
             <button 
                onClick={() => setDurationDisplayMode('calendar')}
                className={`p-1.5 rounded-md transition-all ${durationDisplayMode === 'calendar' ? 'bg-primary-100 text-primary-600 shadow-inner' : 'text-gray-400 hover:text-gray-600'}`}
                title="日历展现"
             >
                <CalendarIcon className="w-4 h-4" />
             </button>
          </div>

          <div className="text-[11px] text-gray-500 hidden sm:flex gap-6">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-primary-500 opacity-70"></div>
              <span>彩色条块代表活动持续周期</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm border border-gray-300"></div>
              <span>跨周/月自动连接显示</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* View Mode Switcher Header */}
      <div className="flex justify-end mb-2">
        <div className="inline-flex bg-gray-200/50 p-1 rounded-xl">
          <button
            onClick={() => setViewMode("calendar")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              viewMode === "calendar"
                ? "bg-white text-primary-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
            }`}
          >
            <CalendarIcon className="w-4 h-4" />
            日历模式
          </button>
          <button
            onClick={() => setViewMode("matrix")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              viewMode === "matrix"
                ? "bg-white text-primary-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
            }`}
          >
            <AlignLeft className="w-4 h-4" />
            打卡追踪
          </button>
          <button
            onClick={() => setViewMode("duration")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              viewMode === "duration"
                ? "bg-white text-primary-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
            }`}
          >
            <Clock className="w-4 h-4" />
            时长概览
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative overflow-hidden w-full">
        <AnimatePresence mode="wait">
          {viewMode === "calendar" ? (
            <motion.div
              key="calendar"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="w-full"
            >
              {renderCalendarView()}
            </motion.div>
          ) : viewMode === "matrix" ? (
            <motion.div
              key="matrix"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="w-full overflow-x-auto no-scrollbar"
            >
              {renderMatrixView()}
            </motion.div>
          ) : (
            <motion.div
              key="duration"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="w-full"
            >
              {renderDurationView()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default MonthView;
