import React, { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import apiClient from '../services/api';
import { MOCK_LEAVE_REQUESTS } from '../data/mockData';

interface LeaveReviewPageProps {
  isMockMode: boolean;
}

export const LeaveReviewPage: React.FC<LeaveReviewPageProps> = ({ isMockMode }) => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isMockMode) {
      setRequests(MOCK_LEAVE_REQUESTS);
      return;
    }

    setLoading(true);
    apiClient
      .get('/leave-requests')
      .then((res) => {
        const data = res.data.data || [];
        setRequests(data.length > 0 ? data : MOCK_LEAVE_REQUESTS);
      })
      .catch(() => setRequests(MOCK_LEAVE_REQUESTS))
      .finally(() => setLoading(false));
  }, [isMockMode]);

  const handleReview = useCallback(
    async (id: string, status: 'APPROVED' | 'REJECTED') => {
      if (!isMockMode) {
        try {
          await apiClient.patch(`/leave-requests/${id}/review`, { status });
        } catch {
          // Fallback update local state in demo
        }
      }
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r)),
      );
    },
    [isMockMode],
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
          Duyệt đơn xin nghỉ phép bằng Gemini 2.5 Flash
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Đối chiếu ảnh giấy khám bệnh gốc với dữ liệu trích xuất tự động và điểm rủi ro AI.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Đang tải danh sách đơn…</p>
      ) : (
        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {requests.map((req) => {
            const ai = req.aiExtractedData || {};
            const riskPct = Math.round((req.aiRiskScore || 0) * 100);
            const isHighRisk = (req.aiRiskScore || 0) >= 0.6;
            const isMedRisk = !isHighRisk && (req.aiRiskScore || 0) >= 0.3;

            return (
              <article
                key={req.id}
                className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12"
              >
                <div className="lg:col-span-4">
                  {req.evidenceImageUrl &&
                  !req.evidenceImageUrl.includes('placehold.co') ? (
                    <img
                      src={req.evidenceImageUrl}
                      alt={`Minh chứng của ${req.student?.fullName}`}
                      width={400}
                      height={208}
                      loading="lazy"
                      className="h-52 w-full rounded-xl border border-slate-200 bg-slate-50 object-cover"
                    />
                  ) : (
                    <div className="flex h-52 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-rose-200 bg-rose-50/60 px-4 text-center">
                      <span className="text-sm font-semibold text-rose-700">
                        Không có ảnh minh chứng
                      </span>
                      <span className="mt-1 text-xs text-rose-600">
                        Sinh viên chưa tải lên ảnh giấy khám bệnh thật.
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-between lg:col-span-8">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-medium text-[#0068ff]">
                          {req.classroom?.code} · {req.classroom?.name}
                        </p>
                        <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
                          {req.student?.fullName}{' '}
                          <span className="font-normal tabular-nums text-slate-500">
                            ({req.student?.studentCode})
                          </span>
                        </h2>
                      </div>

                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-[13px] font-semibold tabular-nums ${
                          isHighRisk
                            ? 'bg-rose-50 text-rose-700'
                            : isMedRisk
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isHighRisk
                          ? `Rủi ro cao (${riskPct}%)`
                          : isMedRisk
                          ? `Cần lưu ý (${riskPct}%)`
                          : `Đáng tin cậy (${Math.round((ai.confidenceScore ?? 0) * 100)}%)`}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-600">
                      Ngày xin nghỉ:{' '}
                      <strong className="tabular-nums text-slate-900">
                        {req.targetDate}
                      </strong>{' '}
                      · Lý do: {req.reason}
                    </p>

                    <div className="mt-4 rounded-xl bg-slate-50 p-4 text-[13px]">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-slate-700">
                        <p>
                          <span className="text-slate-500">Cơ sở y tế:</span>{' '}
                          <strong className="text-slate-900">
                            {ai.facilityName || 'N/A'}
                          </strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Bệnh nhân:</span>{' '}
                          <strong className="text-slate-900">
                            {ai.patientName || 'N/A'}
                          </strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Chẩn đoán:</span>{' '}
                          <strong className="text-slate-900">
                            {ai.diagnosis || 'N/A'}
                          </strong>
                        </p>
                        <p>
                          <span className="text-slate-500">Độ tin cậy ảnh:</span>{' '}
                          <strong className="tabular-nums text-slate-900">
                            {ai.confidenceScore
                              ? `${Math.round(ai.confidenceScore * 100)}%`
                              : 'N/A'}
                          </strong>
                        </p>
                      </div>
                      {ai.summaryForTeacher && (
                        <p className="mt-2.5 border-t border-slate-200 pt-2.5 text-slate-800">
                          {ai.summaryForTeacher}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-3">
                    {req.status === 'PENDING' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReview(req.id, 'REJECTED')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                        >
                          <X size={16} aria-hidden="true" /> Từ chối
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(req.id, 'APPROVED')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068ff] focus-visible:ring-offset-2"
                        >
                          <Check size={16} aria-hidden="true" /> Duyệt có phép
                        </button>
                      </>
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 text-[13px] font-semibold ${
                          req.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {req.status === 'APPROVED' ? 'Đã duyệt' : 'Đã từ chối'}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
