import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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

// Apple WWDC Designing Fluid Interfaces: progressive boundary resistance
function rubberband(overshoot: number, dimension = 160, constant = 0.55): number {
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}

// Apple exponential-decay momentum projection (px/s -> projected px)
function projectMomentum(velocityPxPerSec: number, decelerationRate = 0.994): number {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

export const SearchableSelectSheet: React.FC<SearchableSelectSheetProps> = React.memo(({
  label,
  placeholder = 'Chọn mục…',
  value,
  options,
  onChange,
  disabled = false,
}) => {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const deferredKeyword = useDeferredValue(keyword);
  const closeTimerRef = useRef<number | null>(null);
  const dragStartYRef = useRef(0);
  const pointerIdRef = useRef<number | null>(null);
  const samplesRef = useRef<Array<{ y: number; t: number }>>([]);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = deferredKeyword.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subLabel || '').toLowerCase().includes(q),
    );
  }, [options, deferredKeyword]);

  const handleOpen = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDragY(0);
    setIsDragging(false);
    setMounted(true);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setVisible(true);
      });
    });
  }, []);

  const handleClose = useCallback(() => {
    setVisible(false);
    setIsDragging(false);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setMounted(false);
      setDragY(0);
      setKeyword('');
      closeTimerRef.current = null;
    }, 320);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const pages = Array.from(
      document.querySelectorAll<HTMLElement>('.zaui-page'),
    );
    const prevPageOverflows = pages.map((el) => el.style.overflow);
    pages.forEach((el) => {
      el.style.overflow = 'hidden';
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      pages.forEach((el, idx) => {
        el.style.overflow = prevPageOverflows[idx];
      });
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mounted, handleClose]);

  const handleSelect = (val: string) => {
    onChange(val);
    handleClose();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartYRef.current = e.clientY - dragY;
    samplesRef.current = [{ y: e.clientY, t: performance.now() }];
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || pointerIdRef.current !== e.pointerId) return;
    const now = performance.now();
    const samples = samplesRef.current;
    samples.push({ y: e.clientY, t: now });
    if (samples.length > 5) samples.shift();

    const rawDelta = e.clientY - dragStartYRef.current;
    if (rawDelta < 0) {
      setDragY(rubberband(rawDelta, 160, 0.55));
    } else {
      setDragY(rawDelta);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setIsDragging(false);

    const samples = samplesRef.current;
    let velocityPxPerSec = 0;
    if (samples.length >= 2) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0.004) {
        velocityPxPerSec = (last.y - first.y) / dt;
      }
    }

    const projectedY = dragY + projectMomentum(velocityPxPerSec, 0.994);
    if (dragY > 110 || (dragY > 24 && projectedY > 150)) {
      handleClose();
    } else {
      setDragY(0);
    }
  };

  const scrimOpacity = visible
    ? isDragging
      ? Math.max(0.08, 1 - Math.max(0, dragY) / 320)
      : 1
    : 0;

  const panelTransform = visible
    ? `translate3d(0, ${dragY}px, 0)`
    : 'translate3d(0, 100%, 0)';

  return (
    <Box>
      <Text className="mb-1 text-[13px] font-medium text-slate-700">
        {label}
      </Text>
      <button
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        className="zattend-pressable flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-900 transition-colors hover:border-slate-400 active:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] disabled:bg-slate-100 disabled:text-slate-400"
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <Icon
          icon="zi-chevron-down"
          size={18}
          aria-hidden="true"
          className="flex-shrink-0 text-slate-400"
        />
      </button>

      {mounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className={`fixed inset-0 z-[1200] flex touch-none flex-col justify-end ${
              isDragging ? '' : 'zattend-sheet-scrim'
            }`}
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.42)',
              opacity: scrimOpacity,
            }}
            onClick={handleClose}
          >
            <div
              className={`flex max-h-[68dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white/95 shadow-[0_-12px_40px_rgba(15,23,42,0.16)] backdrop-blur-xl ${
                isDragging ? '' : 'zattend-sheet-panel'
              }`}
              style={{
                paddingBottom: 'env(safe-area-inset-bottom, 12px)',
                transform: panelTransform,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Vùng nắm kéo 1:1 chuẩn iOS + Header có nút X rõ ràng */}
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                className="flex flex-shrink-0 touch-none flex-col border-b border-slate-100 px-4 pt-2.5 pb-3 select-none"
              >
                <div
                  aria-hidden="true"
                  className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-slate-300/90"
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate text-[15px] font-semibold tracking-[-0.015em] text-slate-900">
                    {label}
                  </span>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Đóng"
                    className="zattend-pressable flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200/80 active:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]"
                  >
                    <Icon icon="zi-close" size={18} aria-hidden="true" />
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
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 transition-colors focus:border-[#0068ff] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Danh sách chọn — chạm vào là chọn và trượt đóng mượt */}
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
                        style={{
                          contentVisibility: 'auto',
                          containIntrinsicSize: '0 48px',
                        }}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0068ff] ${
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
                            aria-hidden="true"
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
});
