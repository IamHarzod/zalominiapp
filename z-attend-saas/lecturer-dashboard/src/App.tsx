import { useEffect, useState } from 'react';
import { QrCode, BookOpen, Bot, ShieldCheck } from 'lucide-react';
import apiClient from './services/api';
import { LiveCheckinPage } from './pages/LiveCheckinPage';
import { ClassroomsPage } from './pages/ClassroomsPage';
import { LeaveReviewPage } from './pages/LeaveReviewPage';

export function App() {
  const [activeTab, setActiveTab] = useState<'live' | 'classes' | 'ai'>('live');
  const [lecturer, setLecturer] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    apiClient
      .post('/auth/dev-lecturer-login')
      .then((res) => {
        localStorage.setItem('lecturer_token', res.data.data.accessToken);
        setLecturer(res.data.data.user);
      })
      .catch(() => {})
      .finally(() => setAuthReady(true));
  }, []);

  if (!authReady) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-600">
        Đang kết nối hệ thống Z-Attend...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-64 flex-col justify-between border-r border-slate-200 bg-white">
        <div>
          <div className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900">Z-Attend</h1>
              <p className="text-[11px] font-medium text-blue-600">
                Lecturer SaaS Portal
              </p>
            </div>
          </div>

          <nav className="space-y-1.5 p-4">
            <button
              onClick={() => setActiveTab('live')}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                activeTab === 'live'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <QrCode size={18} /> Màn chiếu Live QR
            </button>
            <button
              onClick={() => setActiveTab('classes')}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                activeTab === 'classes'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookOpen size={18} /> Lớp, Excel & AI Risk
            </button>
            <button
              onClick={() => setActiveTab('ai')}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                activeTab === 'ai'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Bot size={18} /> Duyệt đơn AI
            </button>
          </nav>
        </div>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-800">
              {lecturer?.fullName || 'Chưa kết nối Server'}
            </p>
            <p className="text-[11px] text-slate-500">Giảng viên</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-8">
        {!lecturer && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            ⚠️ Chưa kết nối được tới Backend (http://localhost:4000/api/v1). Hãy bật Docker và chạy <code>npm run start:dev</code> trong thư mục <code>backend</code>.
          </div>
        )}

        {activeTab === 'live' && <LiveCheckinPage />}
        {activeTab === 'classes' && <ClassroomsPage />}
        {activeTab === 'ai' && <LeaveReviewPage />}
      </main>
    </div>
  );
}

export default App;
