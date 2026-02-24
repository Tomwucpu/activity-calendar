import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Trash2, X, Clock, Tag, Link2,
  CheckCircle2, XCircle, ChevronDown, AlertTriangle,
} from 'lucide-react';
import type { FocusHistoryRecord } from '../../hooks/useFocusHistory';

// ==================== 类型定义 ====================

interface FocusHistoryProps {
  records: FocusHistoryRecord[];
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onClose: () => void;
}

type FilterType = 'all' | 'finished' | 'abandoned';

// ==================== 工具函数 ====================

/** 格式化 ISO 日期为可读文本 */
function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mo}-${da} ${h}:${mi}`;
}

/** 格式化日期为 YYYY年MM月DD日 */
function formatDateLabel(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}年${mo}月${da}日`;
}

/** 格式化秒数为可读时长 */
function formatDuration(seconds: number): string {
  if (seconds === 0) return '0秒';
  if (seconds < 60) return `${seconds}秒`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  let r = '';
  if (h > 0) r += `${h}小时`;
  if (m > 0) r += `${m}分`;
  if (s > 0) r += `${s}秒`;
  return r;
}

/** 按日期分组记录 */
function groupByDate(records: FocusHistoryRecord[]): { date: string; items: FocusHistoryRecord[] }[] {
  const map = new Map<string, FocusHistoryRecord[]>();
  for (const r of records) {
    const dateKey = formatDateLabel(r.startTime);
    const arr = map.get(dateKey) || [];
    arr.push(r);
    map.set(dateKey, arr);
  }
  return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
}

// ==================== 清空确认弹窗 ====================

const ClearConfirmOverlay: React.FC<{
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ visible, onConfirm, onCancel }) => (
  <AnimatePresence>
    {visible && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] flex items-center justify-center"
      >
        <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onCancel} />
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.85, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="relative bg-white rounded-2xl shadow-2xl p-6 mx-6 max-w-xs w-full border border-gray-100"
        >
          <div className="flex items-center justify-center w-12 h-12 mx-auto mb-3 rounded-full bg-red-50">
            <AlertTriangle className="w-6 h-6 text-red-500" />
          </div>
          <h3 className="text-base font-bold text-gray-900 text-center mb-1">清空所有记录</h3>
          <p className="text-sm text-gray-500 text-center mb-5">此操作不可撤销，确定要删除全部历史专注记录吗？</p>
          <div className="flex gap-3">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-sm font-semibold hover:bg-gray-200 transition-colors cursor-pointer text-center"
            >
              取消
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={onConfirm}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-red-600 text-white text-sm font-semibold cursor-pointer text-center"
            >
              确认清空
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

// ==================== 单条记录卡片 ====================

const RecordCard: React.FC<{
  record: FocusHistoryRecord;
  onDelete: (id: string) => void;
}> = ({ record, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  const isFinished = record.status === 'finished';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -100, height: 0 }}
      className={`bg-white rounded-xl border overflow-hidden transition-colors ${
        isFinished ? 'border-gray-100' : 'border-amber-100/80'
      }`}
    >
      {/* 主行 */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-center gap-3 text-left cursor-pointer hover:bg-gray-50/50 transition-colors"
      >
        {/* 状态图标 */}
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
          isFinished
            ? 'bg-emerald-50 text-emerald-500'
            : 'bg-amber-50 text-amber-500'
        }`}>
          {isFinished
            ? <CheckCircle2 className="w-4 h-4" />
            : <XCircle className="w-4 h-4" />
          }
        </div>

        {/* 信息 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-800 truncate">
              {formatDuration(record.totalWorkSeconds)}
            </span>
            {record.tag && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-amber-50 text-amber-600 border border-amber-100">
                <Tag className="w-2.5 h-2.5" />
                {record.tag}
              </span>
            )}
            {record.mode && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-blue-50 text-blue-600 border border-blue-100">
                {record.mode === 'pomodoro' ? '番茄时钟' : record.mode === 'countdown' ? '倒计时' : '正计时'}
              </span>
            )}
            {record.linkedActivityTitle && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-violet-50 text-violet-600 border border-violet-100 truncate max-w-[100px]">
                <Link2 className="w-2.5 h-2.5" />
                {record.linkedActivityTitle}
              </span>
            )}
          </div>
          <span className="text-xs text-gray-400">
            {formatDateTime(record.startTime)}
            {!isFinished && record.isCompletedOnTime === false && (() => {
              if (record.targetWorkSeconds) {
                const target = record.targetWorkSeconds;
                const current = record.totalWorkSeconds;
                const remaining = Math.max(0, target - current);
                const progress = Math.min(100, Math.round((current / target) * 100));
                return (
                  <span className="ml-1.5 text-amber-500 font-medium">
                    · 未达标 (差{formatDuration(remaining)}, 完成{progress}%)
                  </span>
                );
              }
              return <span className="ml-1.5 text-amber-500 font-medium">· 未达标</span>;
            })()}
            {!isFinished && record.isCompletedOnTime !== false && (
               <span className="ml-1.5 text-amber-500">· 未达标</span>
            )}
          </span>
        </div>

        {/* 展开箭头 */}
        <ChevronDown className={`w-4 h-4 text-gray-300 flex-shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
      </button>

      {/* 展开详情 */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-3 pt-1 border-t border-gray-50">
              <div className={`grid ${record.mode !== 'countdown' && record.mode !== 'stopwatch' ? 'grid-cols-3' : 'grid-cols-2'} gap-2 mb-3`}>
                <div className="text-center p-2 rounded-lg bg-blue-50/60">
                  <p className="text-[10px] text-blue-500 font-medium">专注</p>
                  <p className="text-xs font-bold text-blue-700">{formatDuration(record.totalWorkSeconds)}</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-green-50/60">
                  <p className="text-[10px] text-green-500 font-medium">休息</p>
                  <p className="text-xs font-bold text-green-700">{formatDuration(record.totalRestSeconds)}</p>
                </div>
                {record.mode !== 'countdown' && record.mode !== 'stopwatch' && (
                  <div className="text-center p-2 rounded-lg bg-purple-50/60">
                    <p className="text-[10px] text-purple-500 font-medium">轮次</p>
                    <p className="text-xs font-bold text-purple-700">{record.completedRounds}</p>
                  </div>
                )}
              </div>
              
              {/* Progress details for unmet target sessions */}
              {!isFinished && record.isCompletedOnTime === false && record.targetWorkSeconds && (() => {
                 const target = record.targetWorkSeconds;
                 const current = record.totalWorkSeconds;
                 const progress = Math.min(100, Math.round((current / target) * 100));
                 return (
                   <div className="mb-3 p-2.5 rounded-lg bg-amber-50/50 border border-amber-100/50">
                     <div className="flex justify-between items-center mb-1.5">
                       <span className="text-[10px] font-medium text-amber-600">目标进度 ({progress}%)</span>
                       <span className="text-[10px] text-amber-500/80">{formatDuration(current)} / {formatDuration(target)}</span>
                     </div>
                     <div className="w-full h-1.5 bg-amber-100/50 rounded-full overflow-hidden">
                       <div className="h-full bg-amber-400 rounded-full" style={{ width: `${progress}%` }} />
                     </div>
                   </div>
                 );
              })()}
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400">
                  {formatDateTime(record.startTime)} → {formatDateTime(record.endTime)}
                </span>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={(e) => { e.stopPropagation(); onDelete(record.id); }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-red-400 hover:bg-red-50 hover:text-red-500 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  删除
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ==================== 主组件 ====================

const FocusHistory: React.FC<FocusHistoryProps> = ({ records, onDelete, onClearAll, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // 筛选 + 搜索
  const filteredRecords = useMemo(() => {
    let result = records;

    // 状态筛选
    if (filter !== 'all') {
      result = result.filter((r) => r.status === filter);
    }

    // 搜索（标签、活动标题、日期）
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((r) =>
        (r.tag && r.tag.toLowerCase().includes(q)) ||
        (r.linkedActivityTitle && r.linkedActivityTitle.toLowerCase().includes(q)) ||
        formatDateTime(r.startTime).includes(q)
      );
    }

    return result;
  }, [records, filter, searchQuery]);

  // 按日期分组
  const groups = useMemo(() => groupByDate(filteredRecords), [filteredRecords]);

  // 统计
  const stats = useMemo(() => {
    const total = records.length;
    const finished = records.filter((r) => r.status === 'finished').length;
    const totalMinutes = Math.floor(
      records.reduce((sum, r) => sum + (r.status === 'finished' ? r.totalWorkSeconds : 0), 0) / 60
    );
    return { total, finished, totalMinutes };
  }, [records]);

  const handleClearConfirm = useCallback(() => {
    onClearAll();
    setShowClearConfirm(false);
  }, [onClearAll]);

  return (
    <div className="flex flex-col gap-4">
      {/* 顶部栏 */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-800">历史记录</h2>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </motion.button>
      </div>

      {/* 统计摘要 */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-3 text-center border border-blue-100/60">
          <p className="text-[10px] text-blue-500 font-medium">总记录</p>
          <p className="text-lg font-bold text-blue-700">{stats.total}</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl p-3 text-center border border-emerald-100/60">
          <p className="text-[10px] text-emerald-500 font-medium">完成</p>
          <p className="text-lg font-bold text-emerald-700">{stats.finished}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl p-3 text-center border border-purple-100/60">
          <p className="text-[10px] text-purple-500 font-medium">总专注</p>
          <p className="text-lg font-bold text-purple-700">{stats.totalMinutes}<span className="text-xs font-normal">分</span></p>
        </div>
      </div>

      {/* 搜索框 */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="搜索标签、活动或日期..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-150 bg-gray-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400/30 focus:border-blue-300 transition-all"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 筛选 + 操作栏 */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {([
            { key: 'all', label: '全部' },
            { key: 'finished', label: '已完成' },
            { key: 'abandoned', label: '未达标' },
          ] as const).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filter === key
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {records.length > 0 && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowClearConfirm(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] text-red-400 hover:bg-red-50 hover:text-red-500 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            清空
          </motion.button>
        )}
      </div>

      {/* 记录列表 */}
      <div className="flex flex-col gap-3 max-h-[50vh] overflow-y-auto pr-0.5" style={{ scrollbarWidth: 'thin' }}>
        {groups.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-gray-300">
            <Clock className="w-10 h-10" />
            <p className="text-sm">暂无专注记录</p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.date}>
              <p className="text-[11px] font-semibold text-gray-400 mb-1.5 px-1">{group.date}</p>
              <div className="flex flex-col gap-1.5">
                <AnimatePresence>
                  {group.items.map((record) => (
                    <RecordCard key={record.id} record={record} onDelete={onDelete} />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 清空确认 */}
      <ClearConfirmOverlay
        visible={showClearConfirm}
        onConfirm={handleClearConfirm}
        onCancel={() => setShowClearConfirm(false)}
      />
    </div>
  );
};

export default FocusHistory;
