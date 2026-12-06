import React, { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import apiClient from '../services/api';

export const LeaveReviewPage: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/leave-requests');
      setRequests(res.data.data || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await apiClient.patch(`/leave-requests/${id}/review`, { status });
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r)),
      );
    } catch {
      alert('Không thể cập nhật trạng thái đơn.');
    }
  };

  const getRiskBadge = (score: number) => {
    if (score >= 0.6) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
          <AlertTriangle size={14} /> Rủi ro Cao ({Math.round(score * 100)}%)
        </span>
      );
    }
    if (score >= 0.3) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
          <AlertTriangle size={14} /> Cần lưu ý ({Math.round(score * 100)}%)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
        <ShieldCheck size={14} /> Đáng tin cậy ({Math.round(score * 100)}%)
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800">
          Duyệt Đơn Xin Nghỉ Phép Thông Minh (Gemini 2.5 Flash)
        </h2>
        <p className="text-sm text-slate-500">
          AI tự động đọc giấy khám bệnh, đối chiếu họ tên/ngày khám và chấm điểm rủi ro
        </p>
      </div>

      {loading ? (
        <p className="text-slate-400">Đang tải danh sách đơn...</p>
      ) : requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-slate-400">
          <FileText size={36} className="mb-2" />
          <p className="font-medium text-slate-600">Chưa có đơn xin nghỉ phép nào</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const ai = req.aiExtractedData || {};
            return (
              <div
                key={req.id}
                className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-12"
              >
                <div className="lg:col-span-4">
                  <img
                    src={req.evidenceImageUrl}
                    alt="Giấy khám bệnh"
                    className="h-56 w-full rounded-xl border border-slate-200 object-cover"
                  />
                </div>

                <div className="flex flex-col justify-between lg:col-span-8">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-blue-600">
                          {req.classroom?.code} • {req.classroom?.name}
                        </span>
                        <h3 className="text-lg font-bold text-slate-800">
                          {req.student?.fullName} (MSSV: {req.student?.studentCode})
                        </h3>
                      </div>
                      {getRiskBadge(req.aiRiskScore || 0)}
                    </div>

                    <p className="mt-2 text-sm text-slate-600">
                      <strong>Ngày nghỉ:</strong> {req.targetDate} —{' '}
                      <strong>Lý do:</strong> {req.reason}
                    </p>

                    <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                        <Bot size={16} /> KẾT QUẢ BÓC TÁCH TỪ GEMINI 2.5 FLASH
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
                        <p>
                          <strong>Cơ sở y tế:</strong> {ai.facilityName || 'N/A'}
                        </p>
                        <p>
                          <strong>Bệnh nhân:</strong> {ai.patientName || 'N/A'}
                        </p>
                        <p>
                          <strong>Chẩn đoán:</strong> {ai.diagnosis || 'N/A'}
                        </p>
                        <p>
                          <strong>Độ tin cậy:</strong>{' '}
                          {ai.confidenceScore
                            ? `${Math.round(ai.confidenceScore * 100)}%`
                            : 'N/A'}
                        </p>
                      </div>
                      {ai.summaryForTeacher && (
                        <p className="mt-2 text-xs font-medium text-indigo-900">
                          💡 {ai.summaryForTeacher}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-3 border-t border-slate-100 pt-3">
                    {req.status === 'PENDING' ? (
                      <>
                        <button
                          onClick={() => handleReview(req.id, 'REJECTED')}
                          className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle size={16} /> Từ chối
                        </button>
                        <button
                          onClick={() => handleReview(req.id, 'APPROVED')}
                          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle size={16} /> Duyệt (Có phép)
                        </button>
                      </>
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          req.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {req.status === 'APPROVED' ? 'Đã duyệt' : 'Đã từ chối'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
