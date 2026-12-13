import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import apiClient from './services/api';
import { MOCK_LECTURER } from './data/mockData';
import { LiveCheckinPage } from './pages/LiveCheckinPage';

const ClassroomsPage = lazy(() =>
  import('./pages/ClassroomsPage').then((m) => ({ default: m.ClassroomsPage })),
);
const LeaveReviewPage = lazy(() =>
  import('./pages/LeaveReviewPage').then((m) => ({ default: m.LeaveReviewPage })),
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);

type TabKey = 'live' | 'classes' | 'ai' | 'profile';

const NAV_ITEMS: Array<{ key: Exclude<TabKey, 'profile'>; label: string }> = [
  { key: 'live', label: 'Màn chiếu QR' },
  { key: 'classes', label: 'Lớp học & Dự báo AI' },
  { key: 'ai', label: 'Duyệt đơn nghỉ' },
];

const TAB_FALLBACK = (
  <div className="py-12 text-center text-sm text-slate-500">Đang tải…</div>
);

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('live');
  const [lecturer, setLecturer] = useState<any>(null);
  const [isMockMode, setIsMockMode] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);

  const loginLecturer = useCallback(() => {
    setLoggedOut(false);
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

  useEffect(() => {
    loginLecturer();
  }, [loginLecturer]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('lecturer_token');
    setLecturer(null);
    setActiveTab('live');
    setLoggedOut(true);
  }, []);

  if (loggedOut) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0068ff] text-xl font-extrabold text-white">
            Z
          </div>
          <h1 className="text-xl font-bold text-slate-900">Z-Attend Giảng viên</h1>
          <p className="mt-2 text-sm text-slate-500">
            Bạn đã đăng xuất khỏi hệ thống quản lý điểm danh.
          </p>
          <button
            type="button"
            onClick={loginLecturer}
            className="mt-6 w-full rounded-xl bg-[#0068ff] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc]"
          >
            Đăng nhập lại tài khoản Giảng viên
          </button>
        </div>
      </div>
    );
  }

  const lecturerName = lecturer?.fullName || MOCK_LECTURER.fullName;
  const lecturerInitial = lecturerName
    .trim()
    .split(/\s+/)
    .slice(-1)[0]
    ?.charAt(0)
    .toUpperCase();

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
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  aria-current={activeTab === item.key ? 'page' : undefined}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] ${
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
            {isMockMode && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                Mock Preview
              </span>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              title="Chỉnh sửa thông tin cá nhân"
              className={`flex items-center gap-2.5 rounded-full border py-1 pr-3 pl-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] ${
                activeTab === 'profile'
                  ? 'border-[#0068ff] bg-[#0068ff]/5'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#0068ff] text-xs font-bold text-white">
                {lecturer?.avatarUrl ? (
                  <img
                    src={lecturer.avatarUrl}
                    alt={lecturerName}
                    width={32}
                    height={32}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  lecturerInitial
                )}
              </span>
              <span className="font-semibold text-slate-900">{lecturerName}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={TAB_FALLBACK}>
          {activeTab === 'live' && <LiveCheckinPage isMockMode={isMockMode} />}
          {activeTab === 'classes' && <ClassroomsPage isMockMode={isMockMode} />}
          {activeTab === 'ai' && <LeaveReviewPage isMockMode={isMockMode} />}
          {activeTab === 'profile' && (
            <ProfilePage
              lecturer={lecturer || MOCK_LECTURER}
              isMockMode={isMockMode}
              onUpdated={(updated) => setLecturer(updated)}
              onBack={() => setActiveTab('live')}
              onLogout={handleLogout}
            />
          )}
        </Suspense>
      </main>
    </div>
  );
}

export default App;
