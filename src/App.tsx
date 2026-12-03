import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, ListTodo, Timer, Settings } from 'lucide-react';

import { ViewType, CalendarEvent, DayInfo } from './types';
import { useEvents } from './hooks/useEvents';
import {
  getDaysInMonth,
  navigateMonth,
  navigateDay,
  formatDate,
  getEventsForDate,
  isEventOnDate,
} from './utils/dateUtils';

import ViewSwitcher from './components/Calendar/ViewSwitcher';
import Navigation from './components/Calendar/Navigation';
import MonthView from './components/Calendar/MonthView';
import DayView from './components/Calendar/DayView';
import Modal from './components/common/Modal';
import EventForm from './components/Event/EventForm';
import EventDetail from './components/Event/EventDetail';
import EventList from './components/Event/EventList';
import EventManager from './components/EventManager/EventManager';
import DeleteConfirmModal from './components/EventManager/DeleteConfirmModal';
import FocusPage from './components/Focus/FocusPage';
import SettingsModal from './components/Settings/SettingsModal';
import { useSettings } from './hooks/useSettings';
import logo from './logo.svg';
import './index.css';

type PageType = 'calendar' | 'manager' | 'focus';

function App() {
  const { settings } = useSettings();
  const [page, setPage] = useState<PageType>('calendar');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentView, setCurrentView] = useState<ViewType>(settings.defaultMainView);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDayEventsModalOpen, setIsDayEventsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [defaultEventDate, setDefaultEventDate] = useState<Date | undefined>();
  const [currentDetailDate, setCurrentDetailDate] = useState<string>('');

  const {
    events,
    addEvent,
    updateEvent,
    deleteEvent,
    checkIn,
    uncheckIn,
    stats,
  } = useEvents();

  const selectedEvent = useMemo(() => 
    events.find(e => e.id === selectedEventId) || null
  , [events, selectedEventId]);

  const today = useMemo(() => formatDate(new Date()), []);

  const days = useMemo(() => {
    return getDaysInMonth(currentDate, events);
  }, [currentDate, events]);

  const selectedDayInfo = useMemo((): DayInfo | null => {
    if (currentView !== 'day') return null;
    const dateStr = formatDate(currentDate);
    const dayEvents = events.filter((e) => isEventOnDate(e, dateStr));
    return {
      date: currentDate,
      isCurrentMonth: true,
      isToday: dateStr === today,
      events: dayEvents,
    };
  }, [currentDate, events, currentView, today]);

  const handlePrev = useCallback(() => {
    if (currentView === 'month') {
      setCurrentDate((prev) => navigateMonth(prev, 'prev'));
    } else {
      setCurrentDate((prev) => navigateDay(prev, 'prev'));
    }
  }, [currentView]);

  const handleNext = useCallback(() => {
    if (currentView === 'month') {
      setCurrentDate((prev) => navigateMonth(prev, 'next'));
    } else {
      setCurrentDate((prev) => navigateDay(prev, 'next'));
    }
  }, [currentView]);

  const handleToday = useCallback(() => {
    setCurrentDate(new Date());
  }, []);

  const handleDateClick = useCallback((date: Date) => {
    setSelectedDate(date);
    const dayEvents = getEventsForDate(events, date);
    if (dayEvents.length > 0) {
      setIsDayEventsModalOpen(true);
    } else {
      setDefaultEventDate(date);
      setIsAddModalOpen(true);
    }
  }, [events]);

  const handleTimeSlotClick = useCallback((date: Date, time: string) => {
    setDefaultEventDate(date);
    setIsAddModalOpen(true);
  }, []);

  const handleEventClick = useCallback((eventId: string, date?: string) => {
    const event = events.find((e) => e.id === eventId);
    if (event) {
      setSelectedEventId(event.id);
      setCurrentDetailDate(date || formatDate(currentDate));
      setIsDetailModalOpen(true);
    }
  }, [events, currentDate]);

  const handleAddEvent = useCallback((eventData: Omit<CalendarEvent, 'id'>) => {
    addEvent(eventData);
    setIsAddModalOpen(false);
    setDefaultEventDate(undefined);
  }, [addEvent]);

  const handleEditEvent = useCallback((event: CalendarEvent) => {
    setEditingEvent(event);
    setIsDetailModalOpen(false);
    setIsDayEventsModalOpen(false);
    setIsEditModalOpen(true);
  }, []);

  const handleUpdateEvent = useCallback((eventData: Omit<CalendarEvent, 'id'>) => {
    if (editingEvent) {
      updateEvent(editingEvent.id, eventData);
      setEditingEvent(null);
      setIsEditModalOpen(false);
    }
  }, [editingEvent, updateEvent]);

  const handleDeleteClick = useCallback((event: CalendarEvent) => {
    setSelectedEventId(event.id);
    setIsDeleteModalOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (selectedEvent) {
      deleteEvent(selectedEvent.id);
      setIsDeleteModalOpen(false);
      setIsDetailModalOpen(false);
      setIsDayEventsModalOpen(false);
      setSelectedEventId(null);
    }
  }, [selectedEvent, deleteEvent]);

  const handleCheckIn = useCallback((eventId: string, date: string) => {
    checkIn(eventId, date);
  }, [checkIn]);

  const handleUncheckIn = useCallback((eventId: string, date: string) => {
    uncheckIn(eventId, date);
  }, [uncheckIn]);

  const canCheckIn = useCallback((event: CalendarEvent, viewDate: string) => {
    return viewDate === today && isEventOnDate(event, viewDate);
  }, [today]);

  if (page === 'manager') {
    return (
      <EventManager
        events={events}
        onBack={() => setPage('calendar')}
        onAddEvent={addEvent}
        onUpdateEvent={updateEvent}
        onDeleteEvent={deleteEvent}
      />
    );
  }

  // 专注页面
  if (page === 'focus') {
    return <FocusPage onBack={() => setPage('calendar')} events={events} onCheckIn={handleCheckIn} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3.5">
              <img
                src={logo}
                alt="活动日历图标"
                className="w-11 h-11 shrink-0 select-none drop-shadow-sm"
              />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">活动日历</h1>
                <p className="text-gray-500 mt-1">
                  今日 {stats.todayTotal} 个活动，已完成 {stats.todayCheckedIn} 个
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <ViewSwitcher currentView={currentView} onViewChange={setCurrentView} />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsSettingsModalOpen(true)}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="设置"
              >
                <Settings className="w-5 h-5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setPage('focus')}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="专注"
              >
                <Timer className="w-5 h-5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setPage('manager')}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="活动管理"
              >
                <ListTodo className="w-5 h-5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setDefaultEventDate(new Date());
                  setIsAddModalOpen(true);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors shadow-lg shadow-primary-500/30"
              >
                <Plus className="w-5 h-5" />
                添加活动
              </motion.button>
            </div>
          </div>

          <Navigation
            onPrev={handlePrev}
            onNext={handleNext}
            onToday={handleToday}
            currentDate={currentDate}
            view={currentView}
          />
        </motion.header>

        <main>
          <AnimatePresence mode="wait">
            {currentView === 'month' && (
              <motion.div
                key="month"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <MonthView
                  days={days}
                  onDateClick={handleDateClick}
                  onEventClick={handleEventClick}
                />
              </motion.div>
            )}
            {currentView === 'day' && selectedDayInfo && (
              <motion.div
                key="day"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <DayView
                  dayInfo={selectedDayInfo}
                  onEventClick={handleEventClick}
                  onTimeSlotClick={handleTimeSlotClick}
                  onCheckIn={handleCheckIn}
                  onUncheckIn={handleUncheckIn}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <Modal
          isOpen={isAddModalOpen}
          onClose={() => {
            setIsAddModalOpen(false);
            setDefaultEventDate(undefined);
          }}
          title="添加活动"
        >
          <EventForm
            onSubmit={handleAddEvent}
            onCancel={() => {
              setIsAddModalOpen(false);
              setDefaultEventDate(undefined);
            }}
            defaultDate={defaultEventDate}
          />
        </Modal>

        <Modal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingEvent(null);
          }}
          title="编辑活动"
        >
          {editingEvent && (
            <EventForm
              onSubmit={handleUpdateEvent}
              onCancel={() => {
                setIsEditModalOpen(false);
                setEditingEvent(null);
              }}
              initialData={editingEvent}
            />
          )}
        </Modal>

        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => {
            setIsDetailModalOpen(false);
            setSelectedEventId(null);
          }}
          title="活动详情"
        >
          {selectedEvent && (
            <EventDetail
              event={selectedEvent}
              currentDate={currentDetailDate || today}
              onClose={() => {
                setIsDetailModalOpen(false);
                setSelectedEventId(null);
              }}
              onEdit={() => handleEditEvent(selectedEvent)}
              onDelete={() => handleDeleteClick(selectedEvent)}
              onCheckIn={(date) => handleCheckIn(selectedEvent.id, date)}
              onUncheckIn={(date) => handleUncheckIn(selectedEvent.id, date)}
            />
          )}
        </Modal>

        <Modal
          isOpen={isDayEventsModalOpen}
          onClose={() => {
            setIsDayEventsModalOpen(false);
            setSelectedDate(null);
          }}
          title={selectedDate ? `${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日 活动` : '活动列表'}
        >
          {selectedDate && (
            <EventList
              events={getEventsForDate(events, selectedDate)}
              currentDate={formatDate(selectedDate)}
              onEventClick={(event) => {
                setIsDayEventsModalOpen(false);
                setSelectedEventId(event.id);
                setCurrentDetailDate(formatDate(selectedDate));
                setIsDetailModalOpen(true);
              }}
              onCheckIn={(eventId) => handleCheckIn(eventId, formatDate(selectedDate))}
              onUncheckIn={(eventId) => handleUncheckIn(eventId, formatDate(selectedDate))}
              onEdit={(event) => handleEditEvent(event)}
              onDelete={(eventId) => {
                const event = events.find(e => e.id === eventId);
                if (event) handleDeleteClick(event);
              }}
              canCheckIn={(event) => canCheckIn(event, formatDate(selectedDate))}
            />
          )}
        </Modal>

        <DeleteConfirmModal
          isOpen={isDeleteModalOpen}
          title="确认删除"
          message={`确定要删除活动「${selectedEvent?.title}」吗？此操作无法撤销。`}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            setIsDeleteModalOpen(false);
            setSelectedEventId(null);
          }}
        />

        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
        />
      </div>
    </div>
  );
}

export default App;
