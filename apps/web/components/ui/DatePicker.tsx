"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";

export interface DatePickerProps {
  label?: string;
  value?: string; // ISO date string or 'YYYY-MM-DD'
  onChange: (dateStr: string) => void;
  minDate?: string; // 'YYYY-MM-DD' or ISO string
  maxDate?: string;
  placeholder?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  presets?: Array<{ label: string; getDate: () => Date }>;
  rangeStart?: string;
  rangeEnd?: string;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const DAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseLocalDate(dateInput?: string): Date | null {
  if (!dateInput) return null;
  // If it's YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  const d = new Date(dateInput);
  return isNaN(d.getTime()) ? null : d;
}

function formatDateToYMD(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  label,
  value,
  onChange,
  minDate,
  maxDate,
  placeholder = "Select date",
  error,
  hint,
  required,
  disabled = false,
  className,
  presets,
  rangeStart,
  rangeEnd,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const parsedValue = parseLocalDate(value);
  const parsedMin = parseLocalDate(minDate);
  const parsedMax = parseLocalDate(maxDate);
  const parsedRangeStart = parseLocalDate(rangeStart);
  const parsedRangeEnd = parseLocalDate(rangeEnd);

  // Month / Year view state
  const [viewDate, setViewDate] = useState<Date>(() => {
    return parsedValue || new Date();
  });

  // Keep viewDate in sync when value changes externally
  useEffect(() => {
    if (parsedValue) {
      setViewDate(parsedValue);
    }
  }, [value]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const handleSelectDate = (date: Date) => {
    onChange(formatDateToYMD(date));
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
  };

  // Build calendar matrix
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

  const calendarDays: Array<{
    date: Date;
    isCurrentMonth: boolean;
    isDisabled: boolean;
    isSelected: boolean;
    isToday: boolean;
    isInRange: boolean;
    isRangeEdge: boolean;
  }> = [];

  // Previous month overflow days
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    const date = new Date(currentYear, currentMonth - 1, daysInPrevMonth - i);
    calendarDays.push(createDayObject(date, false));
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(currentYear, currentMonth, d);
    calendarDays.push(createDayObject(date, true));
  }

  // Next month overflow days (to fill 35 or 42 grid slots)
  const remainingSlots = 42 - calendarDays.length;
  if (remainingSlots > 0 && remainingSlots < 14) {
    for (let d = 1; d <= remainingSlots; d++) {
      const date = new Date(currentYear, currentMonth + 1, d);
      calendarDays.push(createDayObject(date, false));
    }
  }

  function createDayObject(date: Date, isCurrentMonth: boolean) {
    const ymd = formatDateToYMD(date);
    const todayYmd = formatDateToYMD(new Date());
    const isToday = ymd === todayYmd;
    const isSelected = parsedValue ? formatDateToYMD(parsedValue) === ymd : false;

    let isDisabled = false;
    if (parsedMin) {
      const minClean = new Date(parsedMin.getFullYear(), parsedMin.getMonth(), parsedMin.getDate());
      const curClean = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      if (curClean < minClean) isDisabled = true;
    }
    if (parsedMax) {
      const maxClean = new Date(parsedMax.getFullYear(), parsedMax.getMonth(), parsedMax.getDate());
      const curClean = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      if (curClean > maxClean) isDisabled = true;
    }

    // Range highlight check
    let isInRange = false;
    let isRangeEdge = false;
    if (parsedRangeStart && parsedRangeEnd) {
      const startClean = new Date(parsedRangeStart.getFullYear(), parsedRangeStart.getMonth(), parsedRangeStart.getDate());
      const endClean = new Date(parsedRangeEnd.getFullYear(), parsedRangeEnd.getMonth(), parsedRangeEnd.getDate());
      const curClean = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      
      if (curClean.getTime() === startClean.getTime() || curClean.getTime() === endClean.getTime()) {
        isRangeEdge = true;
      } else if (curClean > startClean && curClean < endClean) {
        isInRange = true;
      }
    }

    return {
      date,
      isCurrentMonth,
      isDisabled,
      isSelected,
      isToday,
      isInRange,
      isRangeEdge,
    };
  }

  const formatDisplay = (d: Date | null) => {
    if (!d) return "";
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const defaultPresets = [
    {
      label: "Today",
      getDate: () => new Date(),
    },
    {
      label: "Tomorrow",
      getDate: () => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        return d;
      },
    },
    {
      label: "This Weekend",
      getDate: () => {
        const d = new Date();
        const day = d.getDay();
        const diff = (6 - day + 7) % 7 || 7; // Saturday
        d.setDate(d.getDate() + diff);
        return d;
      },
    },
    {
      label: "Next Weekend",
      getDate: () => {
        const d = new Date();
        const day = d.getDay();
        const diff = ((6 - day + 7) % 7 || 7) + 7;
        d.setDate(d.getDate() + diff);
        return d;
      },
    },
  ];

  const activePresets = presets || defaultPresets;

  return (
    <div className={cn("w-full flex flex-col gap-1.5 relative", className)} ref={containerRef}>
      {label && (
        <label className="text-xs font-semibold uppercase tracking-wider text-ink-secondary flex items-center justify-between">
          <span>{label} {required && <span className="text-coral">*</span>}</span>
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={cn(
          "w-full rounded-xl bg-surface border border-warm-300 px-3.5 py-2.5 text-sm text-left flex items-center justify-between transition duration-150 shadow-sm",
          "hover:border-forest/50 focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest",
          disabled && "opacity-50 bg-warm-200 cursor-not-allowed",
          isOpen && "border-forest ring-1 ring-forest",
          error && "border-coral focus:border-coral focus:ring-coral"
        )}
      >
        <div className="flex items-center gap-2.5 truncate">
          <CalendarIcon className="h-4 w-4 text-forest/70 shrink-0" />
          <span className={parsedValue ? "text-ink font-medium" : "text-ink-muted"}>
            {parsedValue ? formatDisplay(parsedValue) : placeholder}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {parsedValue && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              className="p-1 rounded-md text-ink-muted hover:text-coral hover:bg-warm-200 transition-colors"
              title="Clear date"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </button>

      {/* Popover */}
      {isOpen && (
        <div className="absolute z-50 top-full left-0 mt-2 w-full max-w-[340px] sm:w-[340px] rounded-2xl bg-surface elevated p-4 shadow-xl border border-warm-300 animate-in fade-in-50 zoom-in-95 duration-150">
          {/* Quick Preset Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-3 border-b border-warm-300/80 no-scrollbar">
            {activePresets.map((p, idx) => {
              const pDate = p.getDate();
              const pYmd = formatDateToYMD(pDate);
              const isSelected = parsedValue && formatDateToYMD(parsedValue) === pYmd;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectDate(pDate)}
                  className={cn(
                    "px-2.5 py-1 text-xs rounded-full font-medium whitespace-nowrap transition-all border",
                    isSelected
                      ? "bg-forest text-white border-forest shadow-sm"
                      : "bg-warm-100 text-ink-secondary border-warm-300 hover:border-forest/40 hover:text-ink"
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Month / Year Navigator */}
          <div className="flex items-center justify-between mb-3 px-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-warm-200 transition-colors"
              aria-label="Previous Month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="text-sm font-bold text-ink font-serif tracking-wide">
              {MONTH_NAMES[currentMonth]} {currentYear}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-warm-200 transition-colors"
              aria-label="Next Month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Day of Week Headers */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAYS_SHORT.map((d, i) => (
              <span
                key={i}
                className="text-[11px] font-bold text-ink-secondary uppercase tracking-wider py-1"
              >
                {d}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((item, index) => {
              return (
                <button
                  key={index}
                  type="button"
                  disabled={item.isDisabled}
                  onClick={() => !item.isDisabled && handleSelectDate(item.date)}
                  className={cn(
                    "h-8 w-8 mx-auto flex items-center justify-center rounded-xl text-xs font-medium transition-all relative",
                    // Current month vs other
                    item.isCurrentMonth
                      ? "text-ink"
                      : "text-ink-muted/40",
                    // Disabled
                    item.isDisabled &&
                      "opacity-25 cursor-not-allowed hover:bg-transparent text-ink-muted",
                    // Hover
                    !item.isDisabled &&
                      !item.isSelected &&
                      "hover:bg-forest/10 hover:text-forest",
                    // In range background
                    item.isInRange &&
                      !item.isSelected &&
                      "bg-forest-light text-forest font-semibold rounded-none first:rounded-l-xl last:rounded-r-xl",
                    // Selected
                    item.isSelected &&
                      "bg-forest text-white font-bold shadow-md hover:bg-forest",
                    // Today indicator
                    item.isToday &&
                      !item.isSelected &&
                      "border border-forest font-bold text-forest"
                  )}
                >
                  <span>{item.date.getDate()}</span>
                  {item.isToday && !item.isSelected && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-forest" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer with Today jump & End of day note */}
          <div className="mt-3 pt-2.5 border-t border-warm-300 flex items-center justify-between text-[11px] text-ink-secondary px-1">
            <button
              type="button"
              onClick={() => handleSelectDate(new Date())}
              className="text-forest font-semibold hover:underline"
            >
              Select Today
            </button>
            <span className="text-ink-muted text-[10px]">
              Covers full day (11:59 PM)
            </span>
          </div>
        </div>
      )}

      {error ? (
        <p className="text-xs text-coral font-medium">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
};
