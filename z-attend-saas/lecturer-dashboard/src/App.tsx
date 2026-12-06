import { useEffect, useState } from 'react';
import apiClient from './services/api';
import { MOCK_LECTURER } from './data/mockData';
import { LiveCheckinPage } from './pages/LiveCheckinPage';
import { ClassroomsPage } from './pages/ClassroomsPage';
import { LeaveReviewPage } from './pages/LeaveReviewPage';

type TabKey = 'live' | 'classes' | 'ai';

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('live');
  const [lecturer, setLecturer] = useState<any>(null);
  const [isMockMode, setIsMockMode] = useState(false);

  useEffect(() => {
    apiClient
      .post('/auth/dev-lecturer-login')
      .then((res) => {
        localStorage.setItem('lecturer_token', res.data.data.accessToken);
        setLecturer(res.data.data.user);
        setIsMockMode(false);
      })
      .catch(() => {
        setLecturer(MOCK_LECTURER);
        setIsMockMode(true);
      });
  }, []);

  const navItems: Array<{ key: TabKey; label: string }> = [
    { key: 'live', label: 'Màn chiếu QR' },
    { key: 'classes', label: 'Lớp học & Dự báo AI' },
    { key: 'ai', label: 'Duyệt đơn nghỉ' },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      {/* Compact Single-Line Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <span className="text-xl font-extrabold tracking-[-0.03em] text-[#0068ff]">
              Z-Attend
            </span>

            <nav aria-label="Điều hướng chính" className="flex items-center gap-1">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    activeTab === item.key
                      ? 'bg-[#0068ff]/10 font-semibold text-[#0068ff]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3 text-[13px] text-slate-600">
            <span className="font-semibold text-slate-900">
              {lecturer?.fullName || MOCK_LECTURER.fullName}
            </span>
            {isMockMode && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                Mock Preview
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'live' && <LiveCheckinPage isMockMode={isMockMode} />}
        {activeTab === 'classes' && <ClassroomsPage isMockMode={isMockMode} />}
        {activeTab === 'ai' && <LeaveReviewPage isMockMode={isMockMode} />}
      </main>
    </div>
  );
}

export default App;
