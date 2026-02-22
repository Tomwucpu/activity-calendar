import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Search, Filter, CheckCircle2, Clock } from 'lucide-react';
import { CalendarEvent, EventCategory, CATEGORY_LABELS } from '../../types';
import { format, parseISO } from 'date-fns';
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
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesSearch = event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (event.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
      const matchesCategory = categoryFilter === 'all' || event.category === categoryFilter;
      return matchesSearch && matchesCategory;
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [events, searchQuery, categoryFilter]);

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
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索活动..."
                className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as EventCategory | 'all')}
                className="pl-10 pr-8 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all appearance-none cursor-pointer"
              >
                <option value="all">全部分类</option>
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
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
                {searchQuery || categoryFilter !== 'all' ? '没有找到匹配的活动' : '暂无活动，点击上方按钮添加'}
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
