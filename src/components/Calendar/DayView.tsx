import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format, isToday } from "date-fns";
import { zhCN } from "date-fns/locale";
import { DayInfo, CalendarEvent, CATEGORY_LABELS } from "../../types";
import {
  sortEventsByTime,
  isCheckedInOnDate,
  formatDate,
} from "../../utils/dateUtils";
import {
  Check,
  Clock,
  Plus,
  Circle,
  CheckCircle2,
  ListTodo,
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
  const [viewMode, setViewMode] = useState<"timeline" | "checklist">(
    "timeline",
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
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 p-4 sm:p-8 overflow-y-auto bg-gray-50/30">
        {sortedEvents.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60">
            <Clock className="w-16 h-16 mb-4 text-gray-200" />
            <p>点击上方 + 号添加活动</p>
          </div>
        ) : (
          <div
            className={`transition-all duration-300 ${viewMode === "checklist" ? "space-y-3 max-w-4xl mx-auto" : "space-y-0"}`}
          >
            <AnimatePresence mode="popLayout">
              {sortedEvents.map((event, index) => {
                const isChecked = isCheckedInOnDate(event, dateStr);
                const isAllDay = !event.startTime;

                return (
                  <motion.div
                    key={event.id}
                    layout="position"
                    initial={{ opacity: 0, scale: 0.98, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2, delay: index * 0.03 }}
                    className={`group flex ${viewMode === "timeline" ? "gap-4 sm:gap-6" : "gap-3 items-center"}`}
                    onClick={() => onEventClick(event.id, dateStr)}
                  >
                    {/* --- Timeline Specific Elements --- */}
                    {viewMode === "timeline" && (
                      <>
                        {/* Time Column */}
                        <div className="w-16 sm:w-24 text-right flex-shrink-0 pt-1">
                          {isAllDay ? (
                            <span className="text-xs sm:text-sm font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                              全天
                            </span>
                          ) : (
                            <div>
                              <div
                                className={`text-xl sm:text-2xl font-bold leading-none mb-1 ${isChecked ? "text-gray-300" : "text-gray-900"}`}
                              >
                                {event.startTime}
                              </div>
                              <div className="text-[10px] sm:text-xs text-gray-400 font-medium whitespace-nowrap">
                                - {event.endTime}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Timeline Line */}
                        <div className="relative flex flex-col items-center">
                          <div
                            className={`w-3 h-3 sm:w-4 sm:h-4 rounded-full border-4 z-10 bg-white transition-colors
                              ${
                                isChecked
                                  ? "border-gray-200"
                                  : "border-primary-500 shadow-[0_0_0_4px_rgba(59,130,246,0.1)]"
                              }`}
                            style={{
                              borderColor: isChecked ? undefined : event.color,
                            }}
                          />
                          <div className="w-0.5 flex-1 bg-gray-100 -my-2 group-last:hidden" />
                        </div>
                      </>
                    )}

                    {/* --- Checkbox Specific to Checklist Mode (Left side) --- */}
                    {viewMode === "checklist" && (
                      <div className="flex-shrink-0">
                        <div
                          className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full transition-all border-2 flex items-center justify-center cursor-pointer flex-shrink-0
                            ${
                              isChecked
                                ? "bg-green-500 border-green-500 text-white shadow-md shadow-green-500/20 scale-100"
                                : isDayToday
                                  ? "bg-white border-gray-300 text-transparent hover:border-green-400 hover:scale-105"
                                  : "bg-gray-100 border-gray-200 text-transparent cursor-not-allowed"
                            }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isDayToday) return;
                            if (isChecked) {
                              onUncheckIn(event.id, dateStr);
                            } else {
                              onCheckIn(event.id, dateStr);
                            }
                          }}
                        >
                          <Check className="w-5 h-5" strokeWidth={3} />
                        </div>
                      </div>
                    )}

                    {/* --- Content Card (Shared) --- */}
                    <div
                      className={`flex-1 ${viewMode === "timeline" ? "pb-8 sm:pb-10 min-w-0" : "min-w-0"}`}
                    >
                      <div
                        className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer 
                          ${viewMode === "checklist" ? "hover:shadow-lg" : "hover:shadow-md"}
                          ${
                            isChecked
                              ? "bg-white/60 border-gray-100 opacity-60 grayscale-[30%]"
                              : "bg-white border-gray-100 hover:border-primary-200"
                          }`}
                        style={{ borderLeft: `5px solid ${event.color}` }}
                      >
                        <div className="flex justify-between items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <h3
                              className={`text-base sm:text-lg font-bold mb-1 truncate transition-all duration-300 ${isChecked ? "text-gray-400 line-through" : "text-gray-900"}`}
                            >
                              {event.title}
                            </h3>
                            {event.description && viewMode === "timeline" && (
                              <p className="text-xs sm:text-sm text-gray-500 line-clamp-2 mb-2">
                                {event.description}
                              </p>
                            )}

                            <div className="flex items-center gap-2 mt-2 flex-wrap">
                              {/* Always show time in Checklist mode since it has no time column */}
                              {viewMode === "checklist" && !isAllDay && (
                                <span
                                  className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md ${isChecked ? "bg-gray-100 text-gray-400" : "bg-gray-100 text-gray-600"}`}
                                >
                                  <Clock className="w-3 h-3" />
                                  {event.startTime} - {event.endTime}
                                </span>
                              )}

                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium transition-colors`}
                                style={{
                                  backgroundColor: isChecked
                                    ? "#f3f4f6"
                                    : `${event.color}15`,
                                  color: isChecked ? "#9ca3af" : event.color,
                                }}
                              >
                                {CATEGORY_LABELS[event.category]}
                              </span>
                            </div>
                          </div>

                          {/* --- Checkbox Specific to Timeline Mode (Right side) --- */}
                          {viewMode === "timeline" && (
                            <div
                              className={`p-2 rounded-full transition-all flex items-center justify-center flex-shrink-0
                                ${
                                  isChecked
                                    ? "text-green-500 bg-green-50"
                                    : isDayToday
                                      ? "text-gray-300 hover:text-primary-600 hover:bg-primary-50"
                                      : "text-gray-200 cursor-not-allowed"
                                }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!isDayToday) return;
                                if (isChecked) {
                                  onUncheckIn(event.id, dateStr);
                                } else {
                                  onCheckIn(event.id, dateStr);
                                }
                              }}
                            >
                              {isChecked ? (
                                <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7" />
                              ) : (
                                <Circle className="w-6 h-6 sm:w-7 sm:h-7" />
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

export default DayView;
