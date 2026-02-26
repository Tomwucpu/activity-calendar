import { useState, useEffect } from 'react';

export interface UserSettings {
  defaultMainView: 'month' | 'day';
  defaultMonthViewMode: 'calendar' | 'matrix' | 'duration';
  defaultDayViewMode: 'timeline' | 'checklist' | 'schedule';
  defaultDurationDisplayMode: 'list' | 'calendar';
}

const DEFAULT_SETTINGS: UserSettings = {
  defaultMainView: 'month',
  defaultMonthViewMode: 'calendar',
  defaultDayViewMode: 'schedule',
  defaultDurationDisplayMode: 'list',
};

const SETTINGS_STORAGE_KEY = 'activity_calendar_settings';

export function useSettings() {
  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.error('Failed to load settings from local storage', e);
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings to local storage', e);
    }
  }, [settings]);

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  return { settings, updateSettings };
}
