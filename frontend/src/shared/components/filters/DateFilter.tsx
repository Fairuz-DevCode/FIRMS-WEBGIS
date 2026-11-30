import React, { useState, useEffect } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, Flame } from 'lucide-react';

interface DateFilterProps {
  dateFilterMode: 'range' | 'single' | 'days';
  onDateFilterModeChange: (mode: 'range' | 'single' | 'days') => void;
  singleDate: string;
  onSingleDateChange: (date: string) => void;
  hotspotMode: 'markers' | 'heatmap';
  onHotspotModeChange: (mode: 'markers' | 'heatmap') => void;
  isOpen?: boolean;
  onToggle?: () => void;
  isMobile?: boolean;
}

const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const MONTH_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

const DAYS_HEADER_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const formatDDMMYYYY = (isoDate: string): string => {
  if (!isoDate || !isoDate.includes('-')) return isoDate || '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day} / ${month} / ${year}`;
};

export const formatReadableID = (isoDate: string): string => {
  if (!isoDate || !isoDate.includes('-')) return isoDate || '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  const monthIdx = parseInt(month, 10) - 1;
  const mName = MONTH_SHORT_ID[monthIdx] || month;
  return `${parseInt(day, 10)} ${mName} ${year}`;
};

export const DateFilter: React.FC<DateFilterProps> = ({
  dateFilterMode,
  onDateFilterModeChange,
  singleDate,
  onSingleDateChange,
  hotspotMode,
  onHotspotModeChange,
  isOpen = false,
  onToggle,
  isMobile = false,
}) => {
  // Parsing default initial date
  const parseDate = (d: string) => {
    if (d && d.includes('-')) {
      const [y, m, day] = d.split('-').map((v) => parseInt(v, 10));
      if (!isNaN(y) && !isNaN(m) && !isNaN(day)) {
        return { year: y, month: m - 1, day };
      }
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
  };

  const parsed = parseDate(singleDate);
  const [viewYear, setViewYear] = useState<number>(parsed.year);
  const [viewMonth, setViewMonth] = useState<number>(parsed.month);

  // Sync view when singleDate changes
  useEffect(() => {
    if (singleDate && singleDate.includes('-')) {
      const p = parseDate(singleDate);
      setViewYear(p.year);
      setViewMonth(p.month);
    }
  }, [singleDate]);

  const setQuickDate = (daysAgo: number) => {
    const target = new Date(Date.now() - daysAgo * 86400000);
    const targetDate = target.toISOString().split('T')[0];
    onDateFilterModeChange('single');
    onSingleDateChange(targetDate);
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (year: number, month: number, day: number) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const dateStr = `${year}-${mm}-${dd}`;
    onDateFilterModeChange('single');
    onSingleDateChange(dateStr);
  };

  // Calendar cells computation
  const getCalendarDays = () => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {
      day: number;
      month: number;
      year: number;
      isCurrentMonth: boolean;
      dateStr: string;
    }[] = [];

    // Prev month padding
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
      const dateStr = `${prevY}-${String(prevM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, month: prevM, year: prevY, isCurrentMonth: false, dateStr });
    }

    // Current month
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, month: viewMonth, year: viewYear, isCurrentMonth: true, dateStr });
    }

    // Next month padding
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
      const dateStr = `${nextY}-${String(nextM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, month: nextM, year: nextY, isCurrentMonth: false, dateStr });
    }

    return cells;
  };

  const calendarDays = getCalendarDays();
  const todayStr = new Date().toISOString().split('T')[0];

  const renderCalendarWidget = () => (
    <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs space-y-2.5">
      {/* Month & Year Bar */}
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={prevMonth}
          className="p-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          title="Bulan sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-bold text-slate-800 select-none">
          {MONTH_NAMES_ID[viewMonth]} {viewYear}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          className="p-1 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          title="Bulan berikutnya"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-slate-400 select-none">
        {DAYS_HEADER_ID.map((d, idx) => (
          <div key={d} className={`py-0.5 ${idx === 0 ? 'text-rose-500' : ''}`}>
            {d}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((cell) => {
          const isSelected = cell.dateStr === singleDate;
          const isToday = cell.dateStr === todayStr;

          let btnClass = 'h-7 w-full rounded-md text-xs font-medium flex items-center justify-center transition-all select-none ';
          if (isSelected) {
            btnClass += 'bg-emerald-600 text-white font-bold shadow-xs';
          } else if (!cell.isCurrentMonth) {
            btnClass += 'text-slate-300 hover:bg-slate-50 hover:text-slate-600';
          } else if (isToday) {
            btnClass += 'border border-emerald-500 text-emerald-700 font-semibold hover:bg-emerald-50';
          } else {
            btnClass += 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700';
          }

          return (
            <button
              key={cell.dateStr}
              type="button"
              onClick={() => handleSelectDay(cell.year, cell.month, cell.day)}
              className={btnClass}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      {/* Selected Date Indicator (Format Indonesia DD / MM / YYYY) */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] px-1">
        <span className="text-slate-400 font-medium">Terpilih (DD/MM/YYYY):</span>
        <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-md">
          {formatDDMMYYYY(singleDate)}
        </span>
      </div>

      {/* Quick Date Shortcuts */}
      <div className="flex items-center gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => setQuickDate(0)}
          className="flex-1 py-1 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-[10px] font-semibold text-slate-700 active:scale-95 transition-all text-center"
        >
          Hari Ini
        </button>
        <button
          type="button"
          onClick={() => setQuickDate(1)}
          className="flex-1 py-1 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-[10px] font-semibold text-slate-700 active:scale-95 transition-all text-center"
        >
          Kemarin
        </button>
        <button
          type="button"
          onClick={() => setQuickDate(7)}
          className="flex-1 py-1 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-[10px] font-semibold text-slate-700 active:scale-95 transition-all text-center"
        >
          7 Hari Lalu
        </button>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <div className="space-y-3">
        {/* Tampilan Mode Hotspot */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
          <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
            <Flame className="h-4 w-4 text-emerald-700" />
            <span>Mode Visualisasi Titik Api</span>
          </div>
          <div className="relative">
            <select
              value={hotspotMode}
              onChange={(e) => onHotspotModeChange(e.target.value as 'markers' | 'heatmap')}
              className="w-full h-9 rounded-lg border border-slate-300 bg-white px-3 pr-8 text-xs font-semibold text-slate-800 shadow-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 appearance-none cursor-pointer"
            >
              <option value="markers">Titik Pin</option>
              <option value="heatmap">Heatmap</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Tanggal Satelit */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
          <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
            <Calendar className="h-4 w-4 text-emerald-700" />
            <span>Tanggal Deteksi Satelit</span>
          </div>

          {renderCalendarWidget()}
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all select-none cursor-pointer ${
          isOpen
            ? 'bg-white/20 text-white shadow-xs'
            : 'text-white/90 hover:text-white hover:bg-white/10'
        }`}
      >
        <Calendar className="h-4 w-4 md:h-4.5 md:w-4.5 text-emerald-300 shrink-0" />
        <span>{dateFilterMode === 'single' ? formatReadableID(singleDate) : 'Tanggal'}</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-75" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-800 shadow-xl z-[1500] animate-in fade-in zoom-in-95 duration-100 space-y-3">
          <div className="font-bold text-slate-900 pb-1.5 border-b border-slate-100 flex items-center justify-between">
            <span>Filter Tanggal Satelit</span>
            <span className="text-[11px] font-normal text-slate-400">Format DD/MM/YYYY</span>
          </div>

          {/* Mode Visualisasi Hotspot */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tampilan Hotspot:</label>
            <div className="relative">
              <select
                value={hotspotMode}
                onChange={(e) => onHotspotModeChange(e.target.value as 'markers' | 'heatmap')}
                className="w-full h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 pr-7 text-xs font-semibold text-slate-800 shadow-2xs focus:border-emerald-500 focus:outline-none appearance-none cursor-pointer"
              >
                <option value="markers">Titik Pin</option>
                <option value="heatmap">Heatmap</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Custom Date Picker Widget */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">Pilih Tanggal Satelit:</label>
            {renderCalendarWidget()}
          </div>
        </div>
      )}
    </div>
  );
};

export default DateFilter;
