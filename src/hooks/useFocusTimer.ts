import { useState, useRef, useCallback, useEffect } from "react";

// ==================== 类型定义 ====================

/** 番茄时钟的运行阶段 */
export type FocusPhase = "idle" | "working" | "resting" | "paused" | "finished" | "abandoned";

/** 专注会话的统计数据 */
export interface FocusSessionStats {
  startTime: Date | null; // 开始时间
  endTime: Date | null; // 结束时间
  totalWorkSeconds: number; // 实际工作秒数（不含休息和暂停）
  totalRestSeconds: number; // 休息秒数
  totalPauseSeconds: number; // 暂停秒数
  completedRounds: number; // 完成的轮次数
  mode: "pomodoro" | "countdown" | "stopwatch"; // 专注模式
  isCompletedOnTime?: boolean; // 是否按时完成（对倒计时/番茄钟有效）
  targetWorkSeconds?: number; // 目标工作秒数 (记录一开始设定的目标时间)
  tag?: string; // 专注标签
  linkedActivityId?: string; // 关联活动 ID
}

/** 今日专注记录（用于 localStorage） */
interface DailyFocusRecord {
  date: string; // YYYY-MM-DD 格式
  totalFocusSeconds: number; // 今日累计专注秒数
}

/** Hook 返回值 */
export interface UseFocusTimerReturn {
  phase: FocusPhase; // 当前阶段
  timeLeft: number; // 当前阶段剩余秒数
  totalDuration: number; // 当前阶段总时长（秒）
  pauseDuration: number; // 当前暂停已持续秒数
  sessionStats: FocusSessionStats; // 本次会话统计
  todayTotalSeconds: number; // 今日累计专注秒数
  phaseBeforePause: "working" | "resting" | null; // 暂停前的阶段
  start: (mode: "pomodoro" | "countdown" | "stopwatch", workSeconds: number, restSeconds: number, tag?: string, linkedActivityId?: string) => void; // 开始
  pause: () => void; // 暂停
  resume: () => void; // 恢复
  stop: () => void; // 终止
  skipRest: () => void; // 跳过休息
  reset: () => void; // 重置（回到 idle）
}

// ==================== 常量 ====================

const STORAGE_KEY = "focus_daily_record";

// ==================== 工具函数 ====================

/** 获取今天的日期字符串 YYYY-MM-DD */
function getTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** 从 localStorage 读取今日专注记录 */
function loadTodayRecord(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const record: DailyFocusRecord = JSON.parse(raw);
    // 如果不是今天的记录，返回 0
    if (record.date !== getTodayStr()) return 0;
    return record.totalFocusSeconds;
  } catch {
    return 0;
  }
}

/** 保存今日专注记录到 localStorage */
function saveTodayRecord(totalSeconds: number): void {
  const record: DailyFocusRecord = {
    date: getTodayStr(),
    totalFocusSeconds: totalSeconds,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
}

// ==================== Hook 主体 ====================

export function useFocusTimer(): UseFocusTimerReturn {
  // 当前阶段
  const [phase, setPhase] = useState<FocusPhase>("idle");
  // 当前阶段剩余秒数
  const [timeLeft, setTimeLeft] = useState(0);
  // 当前阶段总时长
  const [totalDuration, setTotalDuration] = useState(0);
  // 暂停已持续秒数
  const [pauseDuration, setPauseDuration] = useState(0);
  // 暂停前的阶段
  const [phaseBeforePause, setPhaseBeforePause] = useState<
    "working" | "resting" | null
  >(null);
  // 会话统计
  const [sessionStats, setSessionStats] = useState<FocusSessionStats>({
    startTime: null,
    endTime: null,
    totalWorkSeconds: 0,
    totalRestSeconds: 0,
    totalPauseSeconds: 0,
    completedRounds: 0,
    mode: "pomodoro",
  });
  const sessionStatsRef = useRef(sessionStats);
  
  // 同步 sessionStatsRef
  useEffect(() => {
    sessionStatsRef.current = sessionStats;
  }, [sessionStats]);
  // 今日累计
  const [todayTotalSeconds, setTodayTotalSeconds] = useState(() =>
    loadTodayRecord(),
  );

  // 配置 ref（避免 closure 问题）
  const workSecondsRef = useRef(0);
  const restSecondsRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseRef = useRef<FocusPhase>("idle");
  const timeLeftRef = useRef(0); // 同步追踪 timeLeft，供 interval 回调读取

  // 同步 phaseRef
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  /** 清理所有定时器 */
  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (pauseTimerRef.current) {
      clearInterval(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  /**
   * 监听 timeLeft 变为 0 时自动切换阶段
   * 这是阶段切换的唯一入口，避免在 setTimeLeft 更新器内部嵌套调用 setTimeLeft
   */
  useEffect(() => {
    const cp = phaseRef.current;
    const mode = sessionStatsRef.current.mode;

    // 正计时模式没有自动倒计时结束的逻辑
    if (mode === "stopwatch") return;

    // 只在运行中且倒计时归零时触发
    if (timeLeft !== 0) return;

    if (cp === "working") {
      if (mode === "countdown") {
        // 倒计时模式：直接结束
        setSessionStats((prev) => ({
          ...prev,
          completedRounds: prev.completedRounds + 1,
          isCompletedOnTime: true,
        }));
        stop(true); // 自动完成
        return;
      }

      // 番茄钟模式：进入休息或下一轮
      const restSecs = restSecondsRef.current;
      if (restSecs > 0) {
        setPhase("resting");
        phaseRef.current = "resting";
        setTimeLeft(restSecs);
        timeLeftRef.current = restSecs;
        setTotalDuration(restSecs);
      } else {
        // 休息时长为 0，跳过休息直接算一轮，开始新一轮专注
        setSessionStats((prev) => ({
          ...prev,
          completedRounds: prev.completedRounds + 1,
        }));
        const workSecs = workSecondsRef.current;
        setPhase("working");
        phaseRef.current = "working";
        setTimeLeft(workSecs);
        timeLeftRef.current = workSecs;
        setTotalDuration(workSecs);
      }
    } else if (cp === "resting") {
      // 休息结束 → 完成一轮，开始新一轮专注
      setSessionStats((prev) => ({
        ...prev,
        completedRounds: prev.completedRounds + 1,
      }));
      const workSecs = workSecondsRef.current;
      setPhase("working");
      phaseRef.current = "working";
      setTimeLeft(workSecs);
      timeLeftRef.current = workSecs;
      setTotalDuration(workSecs);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  /**
   * 启动倒计时定时器
   * 关键：统计计数在 setTimeLeft 外部执行，避免 React StrictMode 双调用导致双倍计数
   */
  const startTimer = useCallback(() => {
    // 清除旧的计时器
    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      const currentTime = timeLeftRef.current;
      const cp = phaseRef.current;
      const mode = sessionStatsRef.current.mode;

      if (mode !== "stopwatch" && currentTime <= 0) return; // 已归零，等待 useEffect 处理阶段切换

      // 更新统计：在 setTimeLeft 外部，不会被 StrictMode 重复调用
      if (cp === "working") {
        setSessionStats((s) => ({
          ...s,
          totalWorkSeconds: s.totalWorkSeconds + 1,
        }));
      } else if (cp === "resting") {
        setSessionStats((s) => ({
          ...s,
          totalRestSeconds: s.totalRestSeconds + 1,
        }));
      }

      // 递减或递增 timeLeft
      const newTime = (mode === "stopwatch" && cp === "working") ? currentTime + 1 : currentTime - 1;
      timeLeftRef.current = newTime;
      setTimeLeft(newTime);
    }, 1000);
  }, []);

  const start = useCallback(
    (mode: "pomodoro" | "countdown" | "stopwatch", workSecs: number, restSecs: number, tag?: string, linkedActivityId?: string) => {
      clearTimers();

      workSecondsRef.current = workSecs;
      restSecondsRef.current = restSecs;

      // 初始化会话统计
      setSessionStats({
        startTime: new Date(),
        endTime: null,
        totalWorkSeconds: 0,
        totalRestSeconds: 0,
        totalPauseSeconds: 0,
        completedRounds: 0,
        mode,
        isCompletedOnTime: false,
        targetWorkSeconds: mode === "stopwatch" ? undefined : workSecs,
        tag,
        linkedActivityId,
      });

      // 设置初始阶段为工作
      setPhase("working");
      phaseRef.current = "working";
      
      const initialTime = mode === "stopwatch" ? 0 : workSecs;
      setTimeLeft(initialTime);
      timeLeftRef.current = initialTime;
      setTotalDuration(workSecs);
      setPauseDuration(0);
      setPhaseBeforePause(null);

      // 刷新今日数据
      setTodayTotalSeconds(loadTodayRecord());

      // 启动计时器
      setTimeout(() => startTimer(), 0);
    },
    [clearTimers, startTimer],
  );

  /** 暂停 */
  const pause = useCallback(() => {
    clearTimers();
    const currentPhase = phaseRef.current;
    if (currentPhase === "working" || currentPhase === "resting") {
      setPhaseBeforePause(currentPhase as "working" | "resting");
      setPhase("paused");
      phaseRef.current = "paused";
      setPauseDuration(0);

      // 启动暂停计时器
      pauseTimerRef.current = setInterval(() => {
        setPauseDuration((prev) => prev + 1);
      }, 1000);
    }
  }, [clearTimers]);

  /** 恢复 */
  const resume = useCallback(() => {
    if (pauseTimerRef.current) {
      clearInterval(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }

    // 记录暂停时长
    setSessionStats((prev) => ({
      ...prev,
      totalPauseSeconds: prev.totalPauseSeconds + pauseDuration,
    }));

    // 恢复到暂停前的阶段
    if (phaseBeforePause) {
      setPhase(phaseBeforePause);
      phaseRef.current = phaseBeforePause;
    }
    setPhaseBeforePause(null);
    setPauseDuration(0);

    // 重新启动计时器
    startTimer();
  }, [phaseBeforePause, pauseDuration, startTimer]);

  const stop = useCallback((autoCompleted: boolean = false) => {
    clearTimers();

    // 如果当前是暂停中，累加暂停时间
    const finalPauseAdd = phaseRef.current === "paused" ? pauseDuration : 0;
    
    // 如果是暂停恢复的停止，真正的所在 phase 是由于点击了停止才退出了 working/resting
    // 所以需要用 phaseBeforePause 或者从前序状态推断
    const actualPhase = phaseRef.current === "paused" && phaseBeforePause ? phaseBeforePause : phaseRef.current;

    // 直接通过 ref 获取最新的状态，而不是在 updater 函数内部
    const prev = sessionStatsRef.current;
    
    const isShortSession = prev.totalWorkSeconds < 180;
    let completedOnTime = prev.isCompletedOnTime;
    
    if (!isShortSession) {
      if (autoCompleted) {
        completedOnTime = true;
      } else if (prev.mode === 'stopwatch') {
         // 正计时只要超过3分钟被用户手动停止就算完成了目标
        completedOnTime = true;
      } else {
         // 番茄/倒计时手动提前停止的：
         // 如果在休息阶段或专注达到目标之后手动停止，也算达标
         // 否则在工作倒计时进行中强行结束，算未达标
         if (actualPhase === 'resting') {
             completedOnTime = true;
         } else {
             completedOnTime = false;
         }
      }
    }

    const updatedStats = {
      ...prev,
      endTime: new Date(),
      totalPauseSeconds: prev.totalPauseSeconds + finalPauseAdd,
      isCompletedOnTime: completedOnTime,
    };

    // 1. 更新会话状态
    setSessionStats(updatedStats);

    // 2. 只有在此次结束并非过短会话时，才将其计入今日总时长（抽离出纯函数 updater 外，确保只执行一次）
    if (!isShortSession) {
      setTodayTotalSeconds((t) => {
        const newTotal = t + prev.totalWorkSeconds;
        saveTodayRecord(newTotal);
        return newTotal;
      });
      setPhase("finished");
      phaseRef.current = "finished";
    } else {
      // 不足 3 分钟，进入 abandoned 状态
      setPhase("abandoned");
      phaseRef.current = "abandoned";
    }

    setPauseDuration(0);
    setPhaseBeforePause(null);
  }, [clearTimers, pauseDuration, phaseBeforePause]);

  /** 重置回 idle 状态 */
  const reset = useCallback(() => {
    clearTimers();
    setPhase("idle");
    phaseRef.current = "idle";
    setTimeLeft(0);
    setTotalDuration(0);
    setPauseDuration(0);
    setPhaseBeforePause(null);
    setSessionStats({
      startTime: null,
      endTime: null,
      totalWorkSeconds: 0,
      totalRestSeconds: 0,
      totalPauseSeconds: 0,
      completedRounds: 0,
      mode: "pomodoro",
    });
    // 刷新今日数据
    setTodayTotalSeconds(loadTodayRecord());
  }, [clearTimers]);

  /** 跳过休息，直接进入下一轮工作 */
  const skipRest = useCallback(() => {
    const cp = phaseRef.current;
    if (cp !== "resting") return;
    // 将 timeLeft 设为 0，触发 useEffect 自动切换到工作阶段
    timeLeftRef.current = 0;
    setTimeLeft(0);
  }, []);

  // 组件卸载时清理定时器
  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  return {
    phase,
    timeLeft,
    totalDuration,
    pauseDuration,
    sessionStats,
    todayTotalSeconds,
    phaseBeforePause,
    start,
    pause,
    resume,
    stop,
    skipRest,
    reset,
  };
}

