'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Calendar } from 'lucide-react';
import {
  defaultDateRange,
  resolveDateRange,
  type DatePreset,
  type DateRangeValue,
  type ResolvedDateRange,
} from '@/lib/admin';
import styles from '@/app/admin/admin.module.css';

const STORAGE_KEY = 'chikchik-admin-date-range';

const PRESET_OPTIONS: { value: DatePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'custom', label: 'Custom' },
];

interface DateRangeContextValue {
  value: DateRangeValue;
  range: ResolvedDateRange;
  setPreset: (preset: DatePreset) => void;
  setCustom: (from: string, to: string) => void;
}

const DateRangeContext = createContext<DateRangeContextValue | null>(null);

function loadStored(): DateRangeValue {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultDateRange('month');
    const parsed = JSON.parse(raw) as Partial<DateRangeValue>;
    if (
      parsed &&
      (parsed.preset === 'today' ||
        parsed.preset === 'week' ||
        parsed.preset === 'month' ||
        parsed.preset === 'custom')
    ) {
      const base = defaultDateRange(parsed.preset);
      return {
        preset: parsed.preset,
        from: typeof parsed.from === 'string' && parsed.from ? parsed.from : base.from,
        to: typeof parsed.to === 'string' && parsed.to ? parsed.to : base.to,
      };
    }
  } catch {
    // ignore storage errors
  }
  return defaultDateRange('month');
}

export function DateRangeProvider({ children }: { children: React.ReactNode }) {
  const [value, setValue] = useState<DateRangeValue>(() =>
    typeof window !== 'undefined' ? loadStored() : defaultDateRange('month')
  );

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // ignore storage errors
    }
  }, [value]);

  const setPreset = useCallback((preset: DatePreset) => {
    setValue((prev) => {
      if (preset === 'custom') {
        const resolved = resolveDateRange(prev);
        return { preset: 'custom', from: resolved.from, to: resolved.to };
      }
      return defaultDateRange(preset);
    });
  }, []);

  const setCustom = useCallback((from: string, to: string) => {
    setValue({ preset: 'custom', from, to });
  }, []);

  const range = useMemo(() => resolveDateRange(value), [value]);

  const ctx = useMemo(
    () => ({ value, range, setPreset, setCustom }),
    [value, range, setPreset, setCustom]
  );

  return <DateRangeContext.Provider value={ctx}>{children}</DateRangeContext.Provider>;
}

export function useAdminDateRange(): DateRangeContextValue {
  const ctx = useContext(DateRangeContext);
  if (!ctx) {
    throw new Error('useAdminDateRange must be used within DateRangeProvider');
  }
  return ctx;
}

/** Shared Today / Week / Month / Custom filter bar rendered across all admin views. */
export function DateRangeFilter({ className }: { className?: string }) {
  const { value, range, setPreset, setCustom } = useAdminDateRange();

  return (
    <div className={`${styles.dateFilter} ${className || ''}`} role="group" aria-label="Date range filter">
      <div className={styles.segmented}>
        {PRESET_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            aria-pressed={value.preset === opt.value}
            className={value.preset === opt.value ? styles.segActive : ''}
            onClick={() => setPreset(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {value.preset === 'custom' && (
        <div className={styles.customDates}>
          <Calendar size={13} aria-hidden="true" className={styles.muted} />
          <input
            type="date"
            className={styles.dateInput}
            aria-label="Start date"
            value={value.from}
            max={value.to || undefined}
            onChange={(e) => setCustom(e.target.value, value.to || e.target.value)}
          />
          <span className={styles.muted}>to</span>
          <input
            type="date"
            className={styles.dateInput}
            aria-label="End date"
            value={value.to}
            min={value.from || undefined}
            onChange={(e) => setCustom(value.from || e.target.value, e.target.value)}
          />
        </div>
      )}
      {value.preset !== 'custom' && (
        <span className={styles.dateBadge} title={`${range.from} to ${range.to}`}>
          {range.label}
        </span>
      )}
    </div>
  );
}
