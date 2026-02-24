import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Search, Filter, CheckCircle2, Clock, ChevronDown } from 'lucide-react';
import { CalendarEvent, EventCategory, CATEGORY_LABELS } from '../../types';
import { format, parseISO, isBefore, startOfDay } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { getDateRange, isCheckedInOnDate, getCheckInTime } from '../../utils/dateUtils';
import Modal from '../common/Modal';
import EventForm from '../Event/EventForm';
import DeleteConfirmModal from './DeleteConfirmModal';

interface EventStats {
  totalDays: number;
  checkedDays: number;
  rate: number;
  lastCheckIn: string | null;
}

interface EventManagerProps {
  events: CalendarEvent[];
  onBack: () => void;
  onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  onUpdateEvent: (id: string, event: Partial<CalendarEvent>) => void;
  onDeleteEvent: (id: string) => void;
}

const EventManager: React.FC<EventManagerProps> = ({
  events,
  onBack,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'ongoing' | 'ended'>('ongoing');
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const filteredEvents = useMemo(() => {
    const today = startOfDay(new Date());
    
    return events.filter((event) => {
      // 1. 搜索词匹配
      const matchesSearch = event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (event.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
      
      // 2. 分类匹配
      const matchesCategory = categoryFilter === 'all' || event.category === categoryFilter;
      
      // 3. 状态匹配 (进行中/已结束)
      let matchesStatus = false;
      const compareDate = event.endDate ? parseISO(event.endDate) : parseISO(event.date);
      
      // 如果结束日期(或当天)在此刻之前，算作已结束
      const isEnded = isBefore(compareDate, today);
      
      if (statusFilter === 'ended') {
        matchesStatus = isEnded;
      } else {
        matchesStatus = !isEnded;
      }

      return matchesSearch && matchesCategory && matchesStatus;
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [events, searchQuery, categoryFilter, statusFilter]);

  const handleEdit = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setIsEditModalOpen(true);
  };

  const handleDelete = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (selectedEvent) {
      onDeleteEvent(selectedEvent.id);
      setIsDeleteModalOpen(false);
      setSelectedEvent(null);
    }
  };

  const handleUpdateEvent = (eventData: Omit<CalendarEvent, 'id'>) => {
    if (selectedEvent) {
      onUpdateEvent(selectedEvent.id, eventData);
      setIsEditModalOpen(false);
      setSelectedEvent(null);
    }
  };

  const formatDateRange = (event: CalendarEvent) => {
    if (event.endDate) {
      return `${event.date} 至 ${event.endDate}`;
    }
    return event.date;
  };

  const getEventStats = (event: CalendarEvent): EventStats => {
    const dates = event.endDate ? getDateRange(event.date, event.endDate) : [event.date];
    const totalDays = dates.length;
    let checkedDays = 0;
    let lastCheckIn: string | null = null;

    dates.forEach((date) => {
      if (isCheckedInOnDate(event, date)) {
        checkedDays++;
        if (!lastCheckIn || date > lastCheckIn) {
          lastCheckIn = date;
        }
      }
    });

    const rate = totalDays > 0 ? Math.round((checkedDays / totalDays) * 100) : 0;

    return { totalDays, checkedDays, rate, lastCheckIn };
  };

  const formatLastCheckIn = (event: CalendarEvent, dateStr: string | null) => {
    if (!dateStr) return null;
    const date = parseISO(dateStr);
    const today = format(new Date(), 'yyyy-MM-dd');
    if (dateStr === today) {
      const checkInTime = getCheckInTime(event, dateStr);
      if (checkInTime) {
        return `今天 ${checkInTime}`;
      }
      return '今天';
    }
    return format(date, 'MM/dd', { locale: zhCN });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onBack}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </motion.button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">活动管理</h1>
                <p className="text-sm text-gray-500">共 {events.length} 个活动</p>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors shadow-lg shadow-primary-500/30"
            >
              <Plus className="w-5 h-5" />
              添加活动
            </motion.button>
          </div>

          <div className="flex gap-4">
            {/* 搜索框不变 */}
            <div className="flex-1 relative group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary-500 transition-colors" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索名称或描述..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 hover:border-gray-300 rounded-xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none transition-all text-sm shadow-sm"
              />
            </div>
            
            {/* 自定义筛选下拉菜单 */}
            <div className="relative">
              <button
                onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                className="flex items-center gap-2 pl-4 pr-3 py-2.5 bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 rounded-xl focus:ring-4 focus:ring-primary-500/10 outline-none transition-all text-sm font-medium text-gray-700 shadow-sm min-w-[140px] justify-between"
              >
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-400" />
                  <span>{categoryFilter === 'all' ? '全部分类' : CATEGORY_LABELS[categoryFilter]}</span>
                </div>
                <motion.div
                  animate={{ rotate: isCategoryOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </motion.div>
              </button>

              <AnimatePresence>
                {isCategoryOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setIsCategoryOpen(false)} 
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-48 bg-white/90 backdrop-blur-xl border border-gray-100 rounded-2xl shadow-xl shadow-gray-200/50 overflow-hidden z-20 py-1.5 p-1.5"
                    >
                      <button
                        onClick={() => { setCategoryFilter('all'); setIsCategoryOpen(false); }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-between ${
                          categoryFilter === 'all' ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        全部分类
                        {categoryFilter === 'all' && <CheckCircle2 className="w-4 h-4" />}
                      </button>
                      <div className="h-px bg-gray-100 my-1 mx-2" />
                      {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                        <button
                          key={key}
                          onClick={() => { setCategoryFilter(key as EventCategory); setIsCategoryOpen(false); }}
                          className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-between ${
                            categoryFilter === key ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          {label}
                          {categoryFilter === key && <CheckCircle2 className="w-4 h-4" />}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
          
          {/* 状态类别切换 Tabs (进行中/已结束) */}
          <div className="mt-6 flex border-b border-gray-200">
            <button
              onClick={() => setStatusFilter('ongoing')}
              className={`pb-3 px-4 text-sm font-medium transition-colors relative ${statusFilter === 'ongoing' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-800'}`}
            >
              进行中 (Ongoing)
              {statusFilter === 'ongoing' && (
                <motion.div 
                  layoutId="status-tab" 
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 rounded-t-full" 
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
            </button>
            <button
              onClick={() => setStatusFilter('ended')}
              className={`pb-3 px-4 text-sm font-medium transition-colors relative flex items-center gap-2 ${statusFilter === 'ended' ? 'text-primary-600' : 'text-gray-500 hover:text-gray-800'}`}
            >
              已结束 (Ended)
              {statusFilter === 'ended' && (
                <motion.div 
                  layoutId="status-tab" 
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 rounded-t-full" 
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
            </button>
          </div>
        </motion.header>

        <main>
          {filteredEvents.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <svg className="w-20 h-20 mx-auto mb-4 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-400 text-lg">
                {searchQuery || categoryFilter !== 'all' ? '没有找到匹配的活动' : `没有${statusFilter === 'ongoing' ? '正在进行' : '已结束'}的活动`}
              </p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {filteredEvents.map((event) => {
                    const stats = getEventStats(event);
                    return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -100 }}
                    whileHover={{ scale: 1.01 }}
                    className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 cursor-pointer"
                    style={{
                      borderLeftWidth: '4px',
                      borderLeftColor: event.color,
                    }}
                    onClick={() => handleEdit(event)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 truncate">
                          {event.title}
                        </h3>
                        <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                          <span
                            className="px-2 py-0.5 rounded-full text-xs"
                            style={{ backgroundColor: `${event.color}20`, color: event.color }}
                          >
                            {CATEGORY_LABELS[event.category]}
                          </span>
                          <span>{formatDateRange(event)}</span>
                          {event.startTime && event.endTime && (
                            <span>{event.startTime} - {event.endTime}</span>
                          )}
                        </div>
                        
                        <div className="mt-3 flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${stats.rate}%` }}
                                transition={{ duration: 0.5, ease: 'easeOut' }}
                                className="h-full rounded-full"
                                style={{ 
                                  backgroundColor: stats.rate === 100 ? '#22c55e' : event.color 
                                }}
                              />
                            </div>
                            <span className="text-xs font-medium" style={{ color: stats.rate === 100 ? '#22c55e' : '#6b7280' }}>
                              {stats.checkedDays}/{stats.totalDays} 天 ({stats.rate}%)
                            </span>
                          </div>
                          
                          {stats.lastCheckIn && (
                            <div className="flex items-center gap-1 text-xs text-gray-400">
                              <Clock className="w-3 h-3" />
                              <span>{formatLastCheckIn(event, stats.lastCheckIn)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 ml-4">
                        {stats.rate === 100 && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="p-1.5 text-green-500"
                            title="已完成全部打卡"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </motion.div>
                        )}
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEdit(event);
                          }}
                          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(event);
                          }}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                )})}
              </AnimatePresence>
            </div>
          )}
        </main>

        <Modal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          title="添加活动"
        >
          <EventForm
            onSubmit={(eventData) => {
              onAddEvent(eventData);
              setIsAddModalOpen(false);
            }}
            onCancel={() => setIsAddModalOpen(false)}
          />
        </Modal>

        <Modal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedEvent(null);
          }}
          title="编辑活动"
        >
          {selectedEvent && (
            <EventForm
              onSubmit={handleUpdateEvent}
              onCancel={() => {
                setIsEditModalOpen(false);
                setSelectedEvent(null);
              }}
              initialData={selectedEvent}
            />
          )}
        </Modal>

        <DeleteConfirmModal
          isOpen={isDeleteModalOpen}
          title="确认删除"
          message={`确定要删除活动「${selectedEvent?.title}」吗？此操作无法撤销。`}
          onConfirm={confirmDelete}
          onCancel={() => {
            setIsDeleteModalOpen(false);
            setSelectedEvent(null);
          }}
        />
      </div>
    </div>
  );
};

export default EventManager;
