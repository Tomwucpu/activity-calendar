import { useState, useCallback } from 'react';

// ==================== 类型定义 ====================

/** 单条专注历史记录 */
export interface FocusHistoryRecord {
  id: string;                   // 唯一 ID
  startTime: string;            // ISO 字符串
  endTime: string;              // ISO 字符串
  totalWorkSeconds: number;     // 实际工作秒数
  totalRestSeconds: number;     // 休息秒数
  totalPauseSeconds: number;    // 暂停秒数
  completedRounds: number;      // 完成轮次
  mode: 'pomodoro' | 'countdown' | 'stopwatch'; // 专注模式
  isCompletedOnTime?: boolean;  // 按时完成 vs 提前结束
  targetWorkSeconds?: number;   // 目标工作秒数 (用于展示倒计时/番茄钟的目标)
  tag?: string;                 // 标签
  linkedActivityId?: string;    // 关联活动 ID
  linkedActivityTitle?: string; // 关联活动标题（快照）
  status: 'finished' | 'abandoned'; // 完成状态
}

// ==================== 常量 ====================

const HISTORY_KEY = 'focus_history_records';

// ==================== 工具函数 ====================

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function loadRecords(): FocusHistoryRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecords(records: FocusHistoryRecord[]): void {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
}

// ==================== Hook ====================

export function useFocusHistory() {
  const [records, setRecords] = useState<FocusHistoryRecord[]>(() => loadRecords());

  /** 添加一条记录 */
  const addRecord = useCallback((
    record: Omit<FocusHistoryRecord, 'id'>,
  ): void => {
    setRecords((prev) => {
      const updated = [{ ...record, id: generateId() }, ...prev];
      saveRecords(updated);
      return updated;
    });
  }, []);

  /** 删除单条记录 */
  const deleteRecord = useCallback((id: string): void => {
    setRecords((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      saveRecords(updated);
      return updated;
    });
  }, []);

  /** 清空所有记录 */
  const clearAll = useCallback((): void => {
    setRecords([]);
    saveRecords([]);
  }, []);

  return { records, addRecord, deleteRecord, clearAll };
}
