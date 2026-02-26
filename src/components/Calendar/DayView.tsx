import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format, isToday } from "date-fns";
import { zhCN } from "date-fns/locale";
import { DayInfo, CATEGORY_LABELS } from "../../types";
import {
  sortEventsByTime,
  isCheckedInOnDate,
  formatDate,
} from "../../utils/dateUtils";
import { useSettings } from "../../hooks/useSettings";
import {
  Check,
  Clock,
  Plus,
  Circle,
  CheckCircle2,
  ListTodo,
  LayoutGrid,
} from "lucide-react";

interface DayViewProps {
  dayInfo: DayInfo;
  onEventClick: (eventId: string, date: string) => void;
  onTimeSlotClick: (date: Date, time: string) => void;
  onCheckIn: (eventId: string, date: string) => void;
  onUncheckIn: (eventId: string, date: string) => void;
}

const DayView: React.FC<DayViewProps> = ({
  dayInfo,
  onEventClick,
  onTimeSlotClick,
  onCheckIn,
  onUncheckIn,
}) => {
  const { settings } = useSettings();
  const [viewMode, setViewMode] = useState<"timeline" | "checklist" | "schedule">(
    settings.defaultDayViewMode,
  );
  const dateStr = formatDate(dayInfo.date);

  // Separate all-day events and timed events
  const allDayEvents = dayInfo.events.filter((e) => !e.startTime);
  const timedEvents = sortEventsByTime(
    dayInfo.events.filter((e) => e.startTime),
  );
  const sortedEvents = [...allDayEvents, ...timedEvents];
  const isDayToday = isToday(dayInfo.date);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden min-h-[600px] flex flex-col">
      {/* Header */}
      <div className="py-6 px-8 bg-gray-50/50 border-b border-gray-100">
        <div className="flex items-center gap-4">
          <div
            className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center shadow-sm
              ${
                isDayToday
                  ? "bg-primary-600 text-white shadow-primary-500/30"
                  : "bg-white text-gray-900 border border-gray-100"
              }`}
          >
            <span className="text-xs font-medium opacity-80">
              {format(dayInfo.date, "EEE", { locale: zhCN })}
            </span>
            <span className="text-2xl font-bold">
              {format(dayInfo.date, "d")}
            </span>
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900">
              {format(dayInfo.date, "yyyy年MM月dd日", { locale: zhCN })}
            </div>
            <div className="text-sm text-gray-500 mt-1 flex items-center gap-2">
              <span className="bg-gray-100 px-2 py-0.5 rounded-full text-xs">
                {dayInfo.events.length} 个活动
              </span>
              {dayInfo.events.length === 0 && (
                <span className="text-gray-400">今日暂无安排</span>
              )}
            </div>
          </div>
          <div className="flex-1" />

          {/* View Mode Switcher */}
          <div className="hidden sm:flex bg-gray-200/50 p-1 rounded-xl mr-2">
            <button
              onClick={() => setViewMode("timeline")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                viewMode === "timeline"
                  ? "bg-white text-primary-600 shadow-sm"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
              }`}
            >
              <Clock className="w-4 h-4" />
              时间轴
            </button>
            <button
              onClick={() => setViewMode("checklist")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                viewMode === "checklist"
                  ? "bg-white text-primary-600 shadow-sm"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
              }`}
            >
              <ListTodo className="w-4 h-4" />
              打卡列表
            </button>
            <button
              onClick={() => setViewMode("schedule")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                viewMode === "schedule"
                  ? "bg-white text-primary-600 shadow-sm"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              时间表
            </button>
          </div>

          <button
            onClick={() => onTimeSlotClick(dayInfo.date, "09:00")}
            className="p-2 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm group"
            title="添加活动"
          >
            <Plus className="w-5 h-5 group-hover:scale-110 transition-transform" />
          </button>
        </div>

        {/* Mobile View Mode Switcher (Visible only on small screens) */}
        <div className="flex sm:hidden bg-gray-200/50 p-1 rounded-xl mt-4 w-full">
          <button
            onClick={() => setViewMode("timeline")}
            className={`flex-1 flex justify-center items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              viewMode === "timeline"
                ? "bg-white text-primary-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
            }`}
          >
            <Clock className="w-4 h-4" />
            时间轴
          </button>
          <button
            onClick={() => setViewMode("checklist")}
            className={`flex-1 flex justify-center items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              viewMode === "checklist"
                ? "bg-white text-primary-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
            }`}
          >
            <ListTodo className="w-4 h-4" />
            打卡列表
          </button>
          <button
            onClick={() => setViewMode("schedule")}
            className={`flex-1 flex justify-center items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              viewMode === "schedule"
                ? "bg-white text-primary-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            时间表
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar bg-gray-50/30">
        <AnimatePresence mode="wait">
          {viewMode === "checklist" ? (
            <motion.div
              key="checklist"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 sm:p-8 space-y-3 max-w-4xl mx-auto"
            >
              {sortedEvents.map((event, index) => (
                <motion.div
                   key={event.id}
                   initial={{ opacity: 0, x: -10 }}
                   animate={{ opacity: 1, x: 0 }}
                   transition={{ delay: index * 0.03 }}
                   className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100 hover:shadow-lg transition-all cursor-pointer"
                   style={{ borderLeft: `5px solid ${event.color}` }}
                   onClick={() => onEventClick(event.id, dateStr)}
                >
                  <div
                    className={`w-8 h-8 rounded-full transition-all border-2 flex items-center justify-center flex-shrink-0
                      ${isCheckedInOnDate(event, dateStr)
                        ? "bg-green-500 border-green-500 text-white shadow-md shadow-green-500/20"
                        : isDayToday
                          ? "bg-white border-gray-300 text-transparent hover:border-green-400"
                          : "bg-gray-100 border-gray-200 text-transparent cursor-not-allowed"
                      }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isDayToday) return;
                      if (isCheckedInOnDate(event, dateStr)) {
                        onUncheckIn(event.id, dateStr);
                      } else {
                        onCheckIn(event.id, dateStr);
                      }
                    }}
                  >
                    <Check className="w-5 h-5" strokeWidth={3} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`text-base font-bold truncate ${isCheckedInOnDate(event, dateStr) ? "text-gray-400 line-through" : "text-gray-900"}`}>
                      {event.title}
                    </h3>
                    {!event.startTime ? (
                      <span className="text-[10px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded">全天</span>
                    ) : (
                      <div className="flex items-center gap-1 text-[10px] text-gray-500">
                        <Clock className="w-3 h-3" />
                        {event.startTime} - {event.endTime}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              {sortedEvents.length === 0 && (
                <div className="text-center py-20 text-gray-400">今日暂无活动</div>
              )}
            </motion.div>
          ) : viewMode === "timeline" ? (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="p-4 sm:p-8 space-y-0"
            >
              {sortedEvents.map((event, index) => {
                const isChecked = isCheckedInOnDate(event, dateStr);
                const isAllDay = !event.startTime;
                return (
                  <div key={event.id} className="group flex gap-4 sm:gap-6 cursor-pointer" onClick={() => onEventClick(event.id, dateStr)}>
                    <div className="w-16 sm:w-24 text-right flex-shrink-0 pt-1">
                      {isAllDay ? (
                        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-md">全天</span>
                      ) : (
                        <div>
                          <div className={`text-xl sm:text-2xl font-bold leading-none mb-1 ${isChecked ? "text-gray-300" : "text-gray-900"}`}>{event.startTime}</div>
                          <div className="text-[10px] sm:text-xs text-gray-400 font-medium whitespace-nowrap">- {event.endTime}</div>
                        </div>
                      )}
                    </div>
                    <div className="relative flex flex-col items-center">
                      <div className={`w-4 h-4 rounded-full border-4 z-10 bg-white transition-colors ${isChecked ? "border-gray-200" : "border-primary-500"}`} style={{ borderColor: isChecked ? undefined : event.color }} />
                      <div className="w-0.5 flex-1 bg-gray-100 -my-2 group-last:hidden" />
                    </div>
                    <div className="flex-1 pb-10 min-w-0">
                      <div className={`p-4 rounded-2xl border transition-all ${isChecked ? "bg-white/60 opacity-60 grayscale-[30%]" : "bg-white hover:border-primary-200 hover:shadow-md"}`} style={{ borderLeft: `5px solid ${event.color}` }}>
                        <div className="flex justify-between items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <h3 className={`text-base sm:text-lg font-bold truncate ${isChecked ? "text-gray-400 line-through" : "text-gray-900"}`}>{event.title}</h3>
                            <span className="text-[10px] sm:text-xs font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: isChecked ? "#f3f4f6" : `${event.color}15`, color: isChecked ? "#9ca3af" : event.color }}>
                              {CATEGORY_LABELS[event.category]}
                            </span>
                          </div>
                          <div 
                            className={`p-2 rounded-full transition-all flex items-center justify-center ${isChecked ? "text-green-500 bg-green-50" : isDayToday ? "text-gray-300 hover:text-primary-600" : "text-gray-200 cursor-not-allowed"}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isDayToday) return;
                              if (isChecked) onUncheckIn(event.id, dateStr);
                              else onCheckIn(event.id, dateStr);
                            }}
                          >
                           {isChecked ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          ) : (
            <motion.div
              key="schedule"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="relative p-0 h-[1920px] bg-white" // 24 hours * 80px
            >
              {/* Hour Lines and Background */}
              {Array.from({ length: 24 }).map((_, hour) => (
                <div 
                  key={hour} 
                  className="absolute w-full flex items-start border-t border-gray-100" 
                  style={{ top: `${hour * 80}px`, height: '80px' }}
                >
                  <div className="w-16 sm:w-20 text-right pr-3 sm:pr-4 pt-1 text-[10px] sm:text-xs text-gray-400 font-medium">
                    {`${hour.toString().padStart(2, '0')}:00`}
                  </div>
                  <div className="flex-1 h-full border-l border-gray-50" />
                </div>
              ))}

              {/* Timed Event Blocks with Side-by-side Logic */}
              {(() => {
                // 1. Convert hours to minutes for layout
                const timeToMinutes = (time: string) => {
                  const [h, m] = time.split(':').map(Number);
                  return h * 60 + m;
                };

                const timedEventsList = timedEvents.map(e => ({
                  ...e,
                  start: timeToMinutes(e.startTime!),
                  end: timeToMinutes(e.endTime!),
                }));

                // 2. Simple grouping of overlapping events into "clusters"
                const clusters: any[][] = [];
                timedEventsList.forEach(event => {
                  let placed = false;
                  for (let cluster of clusters) {
                    if (cluster.some(e => event.start < e.end && event.end > e.start)) {
                      cluster.push(event);
                      placed = true;
                      break;
                    }
                  }
                  if (!placed) clusters.push([event]);
                });

                // 3. Render each cluster
                return clusters.map((cluster, cIdx) => {
                  // Sort by start time for column assignment
                  cluster.sort((a, b) => a.start - b.start);
                  
                  const columns: any[][] = [];
                  cluster.forEach(event => {
                    let colIdx = columns.findIndex(col => col[col.length - 1].end <= event.start);
                    if (colIdx === -1) {
                      columns.push([event]);
                      event.colIdx = columns.length - 1;
                    } else {
                      columns[colIdx].push(event);
                      event.colIdx = colIdx;
                    }
                  });

                  const totalCols = columns.length;
                  return cluster.map(event => {
                    const isChecked = isCheckedInOnDate(event, dateStr);

                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`absolute rounded-xl border-l-4 shadow-sm p-3 overflow-hidden cursor-pointer transition-all hover:shadow-md z-10
                          ${isChecked ? "bg-gray-50 opacity-50 grayscale" : "bg-white hover:-translate-y-0.5 hover:ring-2 hover:ring-opacity-20"}`}
                        style={{
                          top: `${(event.start / 60) * 80 + 2}px`,
                          height: `${((event.end - event.start) / 60) * 80 - 4}px`,
                          left: `calc(70px + ${event.colIdx * (100 / totalCols)}% - ${70 * (event.colIdx / totalCols)}px + 4px)`,
                          width: `calc(${(100 / totalCols)}% - ${85 / totalCols}px)`,
                          borderColor: event.color,
                          borderLeftColor: event.color,
                          backgroundColor: `${event.color}08`,
                          borderRight: '1px solid #f3f4f6',
                          borderTop: '1px solid #f3f4f6',
                          borderBottom: '1px solid #f3f4f6',
                        }}
                        onClick={() => onEventClick(event.id, dateStr)}
                      >
                        <div className="flex flex-col h-full overflow-hidden">
                          <div className="flex justify-between items-start gap-1">
                            <span className="text-xs font-bold leading-tight truncate text-gray-800" title={event.title}>
                              {event.title}
                            </span>
                            {isChecked && <CheckCircle2 className="w-3 h-3 text-green-500 flex-shrink-0" />}
                          </div>
                          <div className="flex items-center gap-1 mt-1 opacity-70">
                            <Clock className="w-2.5 h-2.5" />
                            <span className="text-[9px] font-medium whitespace-nowrap">
                              {event.startTime} - {event.endTime}
                            </span>
                          </div>
                          {((event.end - event.start) > 45) && event.description && (
                            <p className="text-[9px] text-gray-400 mt-1 line-clamp-2 leading-tight">
                              {event.description}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    );
                  });
                });
              })()}

              {/* Current Time Indicator Line */}
              {isDayToday && (
                <div 
                  className="absolute w-full flex items-center z-30 pointer-events-none"
                  style={{ top: `${((new Date().getHours() * 60 + new Date().getMinutes()) / 60) * 80}px` }}
                >
                  <div className="w-16 sm:w-20 pr-1 flex justify-end">
                    <div className="bg-red-500 text-white text-[8px] font-bold px-1 rounded-sm shadow-sm ring-1 ring-white">
                      {format(new Date(), 'HH:mm')}
                    </div>
                  </div>
                  <div className="flex-1 h-[2px] bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default DayView;
