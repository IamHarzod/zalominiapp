import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, Icon, Text } from 'zmp-ui';

export interface SelectOptionItem {
  value: string;
  label: string;
  subLabel?: string;
}

interface SearchableSelectSheetProps {
  label: string;
  placeholder?: string;
  value: string;
  options: SelectOptionItem[];
  onChange: (value: string) => void;
  disabled?: boolean;
}

export const SearchableSelectSheet: React.FC<SearchableSelectSheetProps> = ({
  label,
  placeholder = 'Chọn mục…',
  value,
  options,
  onChange,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState('');

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subLabel || '').toLowerCase().includes(q),
    );
  }, [options, keyword]);

  const handleClose = () => {
    setOpen(false);
    setKeyword('');
  };

  const handleSelect = (val: string) => {
    onChange(val);
    handleClose();
  };

  return (
    <Box>
      <Text className="mb-1 text-[13px] font-medium text-slate-700">
        {label}
      </Text>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-900 transition-colors active:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400"
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <Icon
          icon="zi-chevron-down"
          size={18}
          className="flex-shrink-0 text-slate-400"
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="fixed inset-0 z-[1200] flex flex-col justify-end bg-slate-900/45"
            onClick={handleClose}
          >
            <div
              className="flex max-h-[65dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl"
              style={{
                paddingBottom: 'env(safe-area-inset-bottom, 12px)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Thanh kéo nhỏ & Header có nút X rõ ràng */}
              <div className="flex flex-shrink-0 flex-col border-b border-slate-100 px-4 pt-2.5 pb-3">
                <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-200" />
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate text-[15px] font-semibold text-slate-900">
                    {label}
                  </span>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Đóng"
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:bg-slate-200"
                  >
                    <Icon icon="zi-close" size={18} />
                  </button>
                </div>

                {/* Ô tìm kiếm nhanh khi danh sách dài (> 5 mục) */}
                {options.length > 5 && (
                  <div className="mt-2.5">
                    <input
                      type="search"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder="Tìm nhanh theo tên hoặc mã…"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-[#0068ff] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Danh sách chọn — chạm vào là chọn và tự động đóng ngay */}
              <div className="flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain">
                {filteredOptions.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">
                    Không tìm thấy kết quả phù hợp.
                  </div>
                ) : (
                  filteredOptions.map((opt) => {
                    const isSelected = opt.value === value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelect(opt.value)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors active:bg-slate-100 ${
                          isSelected ? 'bg-[#0068ff]/[0.06]' : 'bg-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm leading-snug ${
                              isSelected
                                ? 'font-semibold text-[#0068ff]'
                                : 'font-medium text-slate-800'
                            }`}
                          >
                            {opt.label}
                          </p>
                          {opt.subLabel && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {opt.subLabel}
                            </p>
                          )}
                        </div>
                        {isSelected && (
                          <Icon
                            icon="zi-check"
                            size={18}
                            className="flex-shrink-0 text-[#0068ff]"
                          />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </Box>
  );
};
