import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
  subLabel?: string;
}

interface SearchableSelectDropdownProps {
  id?: string;
  value: string;
  options: DropdownOption[];
  placeholder?: string;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
  onChange: (value: string) => void;
}

export const SearchableSelectDropdown: React.FC<SearchableSelectDropdownProps> = React.memo(({
  id,
  value,
  options,
  placeholder = '— Chọn mục —',
  disabled = false,
  compact = false,
  className = '',
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const deferredKeyword = useDeferredValue(keyword);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setKeyword('');
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setKeyword('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const selected = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = deferredKeyword.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subLabel || '').toLowerCase().includes(q),
    );
  }, [options, deferredKeyword]);

  const handleSelect = (val: string) => {
    onChange(val);
    setOpen(false);
    setKeyword('');
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white text-left text-slate-900 transition-colors hover:border-slate-400 focus-visible:border-[#0068ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
          compact ? 'px-2.5 py-1.5 text-xs font-medium' : 'px-3 py-2 text-sm'
        }`}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          size={compact ? 14 : 16}
          className={`flex-shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 left-0 top-full z-50 mt-1 min-w-[240px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          {options.length > 5 && (
            <div className="border-b border-slate-100 p-2">
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  autoFocus
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm nhanh…"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-7 pl-8 text-xs text-slate-900 focus:border-[#0068ff] focus:bg-white focus:outline-none"
                />
                {keyword && (
                  <button
                    type="button"
                    onClick={() => setKeyword('')}
                    aria-label="Xóa từ khóa"
                    className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="max-h-56 divide-y divide-slate-50 overflow-y-auto overscroll-contain">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-slate-500">
                Không tìm thấy mục phù hợp.
              </p>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    style={{
                      contentVisibility: 'auto',
                      containIntrinsicSize: '0 40px',
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-slate-50 ${
                      isSelected ? 'bg-[#0068ff]/[0.06]' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-xs sm:text-[13px] ${
                          isSelected
                            ? 'font-semibold text-[#0068ff]'
                            : 'font-medium text-slate-800'
                        }`}
                      >
                        {opt.label}
                      </p>
                      {opt.subLabel && (
                        <p className="truncate text-[11px] text-slate-400">
                          {opt.subLabel}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <Check size={14} className="flex-shrink-0 text-[#0068ff]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
});
