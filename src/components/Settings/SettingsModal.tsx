import React from 'react';
import Modal from '../common/Modal';
import { useSettings, UserSettings } from '../../hooks/useSettings';
import { Calendar, LayoutGrid, Clock, AlignLeft, ListTodo } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { settings, updateSettings } = useSettings();

  const handleUpdate = (key: keyof UserSettings, value: string) => {
    updateSettings({ [key]: value });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="设置">
      <div className="space-y-6">
        
        {/* 全局默认视图 */}
        <div className="space-y-3">
          <label className="text-sm font-semibold text-gray-700 block">默认日历视图</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleUpdate('defaultMainView', 'month')}
              className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                settings.defaultMainView === 'month'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Calendar className="w-4 h-4" /> 月视图
            </button>
            <button
              onClick={() => handleUpdate('defaultMainView', 'day')}
              className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                settings.defaultMainView === 'day'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <LayoutGrid className="w-4 h-4" /> 日视图
            </button>
          </div>
        </div>

        {/* 月视图默认模式 */}
        <div className="space-y-3">
          <label className="text-sm font-semibold text-gray-700 block">月视图默认模式</label>
          <div className="grid grid-cols-3 gap-2">
             <button
              onClick={() => handleUpdate('defaultMonthViewMode', 'calendar')}
              className={`py-2 px-2 text-xs rounded-xl border flex flex-col items-center gap-1 transition-all ${
                settings.defaultMonthViewMode === 'calendar'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Calendar className="w-4 h-4" /> 日历模式
            </button>
            <button
              onClick={() => handleUpdate('defaultMonthViewMode', 'matrix')}
              className={`py-2 px-2 text-xs rounded-xl border flex flex-col items-center gap-1 transition-all ${
                settings.defaultMonthViewMode === 'matrix'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <AlignLeft className="w-4 h-4" /> 打卡追踪
            </button>
            <button
              onClick={() => handleUpdate('defaultMonthViewMode', 'duration')}
              className={`py-2 px-2 text-xs rounded-xl border flex flex-col items-center gap-1 transition-all ${
                settings.defaultMonthViewMode === 'duration'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Clock className="w-4 h-4" /> 时长概览
            </button>
          </div>
        </div>

        {/* 日视图默认模式 */}
        <div className="space-y-3">
          <label className="text-sm font-semibold text-gray-700 block">日视图默认模式</label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleUpdate('defaultDayViewMode', 'timeline')}
              className={`py-2 px-2 text-xs rounded-xl border flex flex-col items-center gap-1 transition-all ${
                settings.defaultDayViewMode === 'timeline'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Clock className="w-4 h-4" /> 时间轴
            </button>
            <button
              onClick={() => handleUpdate('defaultDayViewMode', 'checklist')}
              className={`py-2 px-2 text-xs rounded-xl border flex flex-col items-center gap-1 transition-all ${
                settings.defaultDayViewMode === 'checklist'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <ListTodo className="w-4 h-4" /> 打卡列表
            </button>
            <button
              onClick={() => handleUpdate('defaultDayViewMode', 'schedule')}
              className={`py-2 px-2 text-xs rounded-xl border flex flex-col items-center gap-1 transition-all ${
                settings.defaultDayViewMode === 'schedule'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <LayoutGrid className="w-4 h-4" /> 时间表
            </button>
          </div>
        </div>

        {/* 时长概览默认显示 */}
        <div className="space-y-3">
          <label className="text-sm font-semibold text-gray-700 block">时长概览默认样式 (月视图)</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleUpdate('defaultDurationDisplayMode', 'list')}
              className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                settings.defaultDurationDisplayMode === 'list'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <AlignLeft className="w-4 h-4" /> 列表展示
            </button>
            <button
              onClick={() => handleUpdate('defaultDurationDisplayMode', 'calendar')}
              className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-2 transition-all ${
                settings.defaultDurationDisplayMode === 'calendar'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Calendar className="w-4 h-4" /> 日历展示
            </button>
          </div>
        </div>

      </div>
    </Modal>
  );
};

export default SettingsModal;
