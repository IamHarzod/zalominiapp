import React, { useEffect, useRef, useState } from 'react';
import { Icon } from 'zmp-ui';
import { useAtom } from 'jotai';
import { activeTabAtom, AppTab } from '@/state/auth.state';

const NAV_ITEMS: Array<{
  key: Exclude<AppTab, 'profile'>;
  label: string;
  icon: any;
  activeIcon: any;
}> = [
  {
    key: 'home',
    label: 'Điểm danh',
    icon: 'zi-qrline',
    activeIcon: 'zi-qrline',
  },
  {
    key: 'classes',
    label: 'Lớp học',
    icon: 'zi-list-1',
    activeIcon: 'zi-list-1',
  },
  {
    key: 'history',
    label: 'Chuyên cần',
    icon: 'zi-clock-1',
    activeIcon: 'zi-clock-1-solid',
  },
  {
    key: 'leave',
    label: 'Xin nghỉ',
    icon: 'zi-note',
    activeIcon: 'zi-note',
  },
];

const ITEM_COUNT = NAV_ITEMS.length;
const MAX_INDEX = ITEM_COUNT - 1;

function rubberbandIndex(value: number): number {
  if (value < 0) return value * 0.22;
  if (value > MAX_INDEX) return MAX_INDEX + (value - MAX_INDEX) * 0.22;
  return value;
}

export const AppBottomNavigation: React.FC = () => {
  const [activeTab, setActiveTab] = useAtom(activeTabAtom);
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.key === activeTab),
  );

  const dockRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const didScrubRef = useRef(false);
  const lastHapticIdxRef = useRef(activeIndex);
  const morphTimerRef = useRef<number | null>(null);

  const [isPressed, setIsPressed] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isMorphing, setIsMorphing] = useState(false);
  const [scrubPosition, setScrubPosition] = useState<number>(activeIndex);

  useEffect(() => {
    if (!isScrubbing) {
      setScrubPosition(activeIndex);
    }
  }, [activeIndex, isScrubbing]);

  useEffect(() => {
    return () => {
      if (morphTimerRef.current !== null) {
        window.clearTimeout(morphTimerRef.current);
      }
    };
  }, []);

  const triggerHaptic = (ms = 8) => {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(ms);
    }
  };

  const triggerMorphPulse = () => {
    setIsMorphing(true);
    if (morphTimerRef.current !== null) {
      window.clearTimeout(morphTimerRef.current);
    }
    morphTimerRef.current = window.setTimeout(() => {
      setIsMorphing(false);
      morphTimerRef.current = null;
    }, 220);
  };

  const commitTab = (nextTab: Exclude<AppTab, 'profile'>) => {
    if (nextTab !== activeTab) {
      triggerHaptic(8);
      triggerMorphPulse();
      setActiveTab(nextTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getIndexFromClientX = (clientX: number): number => {
    const el = dockRef.current;
    if (!el) return activeIndex;
    const rect = el.getBoundingClientRect();
    const pad = 6;
    const innerWidth = Math.max(1, rect.width - pad * 2);
    const slotWidth = innerWidth / ITEM_COUNT;
    const raw = (clientX - rect.left - pad - slotWidth / 2) / slotWidth;
    return rubberbandIndex(raw);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerIdRef.current = e.pointerId;
    startXRef.current = e.clientX;
    didScrubRef.current = false;
    lastHapticIdxRef.current = activeIndex;
    setIsPressed(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    const dx = Math.abs(e.clientX - startXRef.current);
    if (!didScrubRef.current && dx > 6) {
      didScrubRef.current = true;
      setIsScrubbing(true);
    }
    if (didScrubRef.current) {
      const nextPos = getIndexFromClientX(e.clientX);
      setScrubPosition(nextPos);
      const nearest = Math.min(MAX_INDEX, Math.max(0, Math.round(nextPos)));
      if (nearest !== lastHapticIdxRef.current) {
        lastHapticIdxRef.current = nearest;
        triggerHaptic(6);
      }
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    const wasScrubbing = didScrubRef.current;
    didScrubRef.current = false;
    setIsPressed(false);
    setIsScrubbing(false);

    if (wasScrubbing) {
      const targetIndex = Math.min(
        MAX_INDEX,
        Math.max(0, Math.round(scrubPosition)),
      );
      setScrubPosition(targetIndex);
      commitTab(NAV_ITEMS[targetIndex].key);
    } else {
      const tapIndex = Math.min(
        MAX_INDEX,
        Math.max(0, Math.round(getIndexFromClientX(e.clientX))),
      );
      commitTab(NAV_ITEMS[tapIndex].key);
    }
  };

  const visualPosition = isScrubbing ? scrubPosition : activeIndex;
  const highlightedIndex = Math.min(
    MAX_INDEX,
    Math.max(0, Math.round(visualPosition)),
  );
  const lensExpanded = isScrubbing || isMorphing || isPressed;

  return (
    <nav
      aria-label="Điều hướng chính"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4"
      style={{
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
      }}
    >
      <div
        ref={dockRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        className="zattend-floating-dock pointer-events-auto relative grid h-[58px] w-[284px] max-w-full touch-none select-none grid-cols-4 items-center rounded-full p-1.5"
      >
        {/* iOS 26 Liquid Glass sliding & scrubbing lens */}
        <span
          aria-hidden="true"
          className={`zattend-dock-lens pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(25%-3px)] rounded-full ${
            isScrubbing ? 'zattend-dock-lens--scrubbing' : ''
          } ${lensExpanded ? 'zattend-dock-lens--expanded' : ''}`}
          style={{
            transform: `translate3d(${visualPosition * 100}%, 0, 0) scale(${
              lensExpanded ? '1.12, 1.07' : '1, 1'
            })`,
          }}
        />

        {NAV_ITEMS.map((item, idx) => {
          const isActive = highlightedIndex === idx;
          return (
            <button
              key={item.key}
              type="button"
              aria-label={item.label}
              title={item.label}
              aria-current={activeTab === item.key ? 'page' : undefined}
              onClick={(e) => {
                // Pointer events handle touch/mouse; keep onClick for keyboard activation
                if (e.detail === 0) {
                  commitTab(item.key);
                }
              }}
              className={`relative z-10 flex h-full items-center justify-center rounded-full transition-transform duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff]/50 ${
                isActive
                  ? 'scale-[1.08] text-[#0068ff]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon
                icon={isActive ? item.activeIcon : item.icon}
                size={23}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
};
