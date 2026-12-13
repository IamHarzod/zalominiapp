import React from 'react';
import { BottomNavigation, Icon } from 'zmp-ui';
import { useAtom } from 'jotai';
import { activeTabAtom, AppTab } from '@/state/auth.state';

export const AppBottomNavigation: React.FC = () => {
  const [activeTab, setActiveTab] = useAtom(activeTabAtom);

  return (
    <BottomNavigation
      fixed
      activeKey={activeTab}
      onChange={(key) => {
        setActiveTab(key as AppTab);
        window.scrollTo(0, 0);
      }}
      className="border-t border-slate-200 bg-white"
    >
      <BottomNavigation.Item
        key="home"
        label="Điểm danh"
        icon={<Icon icon="zi-qrline" />}
        activeIcon={<Icon icon="zi-qrline" />}
      />
      <BottomNavigation.Item
        key="classes"
        label="Lớp học"
        icon={<Icon icon="zi-list-1" />}
        activeIcon={<Icon icon="zi-list-1" />}
      />
      <BottomNavigation.Item
        key="history"
        label="Chuyên cần"
        icon={<Icon icon="zi-clock-1" />}
        activeIcon={<Icon icon="zi-clock-1-solid" />}
      />
      <BottomNavigation.Item
        key="leave"
        label="Xin nghỉ"
        icon={<Icon icon="zi-note" />}
        activeIcon={<Icon icon="zi-note-solid" />}
      />
    </BottomNavigation>
  );
};
