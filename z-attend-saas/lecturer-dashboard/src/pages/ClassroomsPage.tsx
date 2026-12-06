import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Plus,
  Upload,
  Download,
  MapPin,
  BookOpen,
  Users,
  Bot,
  AlertTriangle,
} from 'lucide-react';
import apiClient from '../services/api';

export const ClassroomsPage: React.FC = () => {
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [lat, setLat] = useState(10.7769);
  const [long, setLong] = useState(106.7009);
  const [radius, setRadius] = useState(100);

  const [riskClassName, setRiskClassName] = useState('');
  const [riskResults, setRiskResults] = useState<any[]>([]);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  const fetchClassrooms = async () => {
    try {
      const res = await apiClient.get('/classrooms');
      setClassrooms(res.data.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const handleGetMyLocation = () => {
    if (!navigator.geolocation) {
      alert('Trình duyệt không hỗ trợ GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLong(Number(pos.coords.longitude.toFixed(6)));
      },
      () => alert('Không lấy được GPS. Hãy cấp quyền vị trí trên trình duyệt.'),
    );
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/classrooms', {
        code,
        name,
        roomCode,
        defaultLat: Number(lat),
        defaultLong: Number(long),
        allowedRadius: Number(radius),
      });
      setShowModal(false);
      setCode('');
      setName('');
      setRoomCode('');
      fetchClassrooms();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Lỗi tạo lớp học');
    }
  };

  const handleImportExcel = async (
    classId: string,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const workbook = XLSX.read(evt.target?.result, { type: 'binary' });
      const rows: any[] = XLSX.utils.sheet_to_json(
        workbook.Sheets[workbook.SheetNames[0]],
      );
      const students = rows
        .map((r) => ({
          studentCode: String(r.MSSV || r.studentCode || r['Mã SV'] || '').trim(),
          fullName: String(r['Họ và Tên'] || r.fullName || r.Name || '').trim(),
          phoneNumber: r.SDT || r.phoneNumber ? String(r.SDT || r.phoneNumber) : undefined,
        }))
        .filter((s) => s.studentCode && s.fullName);

      try {
        const res = await apiClient.post(`/classrooms/${classId}/import-students`, {
          students,
        });
        alert(`Đã Import thành công ${res.data.data.importedCount} sinh viên!`);
        fetchClassrooms();
      } catch {
        alert('Lỗi import danh sách Excel.');
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleDownloadSampleExcel = () => {
    const sample = [
      { MSSV: '2021001', 'Họ và Tên': 'Nguyễn Văn A', SDT: '0912345678' },
      { MSSV: '2021002', 'Họ và Tên': 'Trần Thị B', SDT: '0987654321' },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DanhSachSinhVien');
    XLSX.writeFile(wb, 'Mau_Import_SinhVien.xlsx');
  };

  const handleEvaluateRisk = async (cls: any) => {
    setEvaluatingId(cls.id);
    try {
      const res = await apiClient.post(`/ai/evaluate-class-risk/${cls.id}`);
      setRiskClassName(cls.name);
      setRiskResults(res.data.data.results || []);
    } catch {
      alert('Không thể chạy AI đánh giá rủi ro cấm thi.');
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleExportRiskReport = () => {
    if (riskResults.length === 0) return;
    const rows = riskResults.map((r, i) => ({
      STT: i + 1,
      MSSV: r.studentCode,
      'Họ và Tên': r.fullName,
      'Số buổi vắng': r.absentCount,
      'Đi muộn': r.lateCount,
      'Điểm rủi ro AI': r.aiRiskScore,
      'Mức cảnh báo': r.aiRiskLevel,
      'Tin nhắn Zalo ZNS': r.aiDraftedMessage || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'CanhBaoCamThi');
    XLSX.writeFile(wb, 'BaoCao_CanhBao_CamThi_AI.xlsx');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Quản lý Lớp học, Excel & Cảnh báo Cấm thi AI
          </h2>
          <p className="text-sm text-slate-500">
            Cấu hình tọa độ GPS phòng học, Import/Export Excel và dự báo cấm thi bằng Gemini
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadSampleExcel}
            className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download size={16} /> Tải Excel mẫu
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={18} /> Tạo Lớp mới
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {classrooms.map((cls) => (
          <div
            key={cls.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  {cls.code}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {cls.roomCode}
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-800">{cls.name}</h3>
              <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                <p className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-emerald-600" />
                  GPS: {cls.defaultLat}, {cls.defaultLong} (R = {cls.allowedRadius}m)
                </p>
                <p className="flex items-center gap-1.5">
                  <Users size={14} className="text-blue-600" />
                  Sĩ số: {cls.enrollments?.length || 0} sinh viên
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50/50 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                <Upload size={14} /> Import Excel Sinh viên (.xlsx)
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={(e) => handleImportExcel(cls.id, e)}
                  className="hidden"
                />
              </label>
              <button
                onClick={() => handleEvaluateRisk(cls)}
                disabled={evaluatingId === cls.id}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Bot size={14} />
                {evaluatingId === cls.id
                  ? 'AI đang phân tích...'
                  : 'Chạy AI Dự báo Cấm thi'}
              </button>
            </div>
          </div>
        ))}

        {classrooms.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-slate-400">
            <BookOpen size={36} className="mb-2" />
            <p className="font-medium text-slate-600">Chưa có lớp học nào</p>
          </div>
        )}
      </div>

      {/* Bảng kết quả AI Dự báo Cấm thi */}
      {riskResults.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="font-bold text-slate-800">
              Cảnh báo Cấm thi AI – {riskClassName}
            </h3>
            <button
              onClick={handleExportRiskReport}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download size={14} /> Xuất Excel Báo cáo
            </button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">MSSV</th>
                <th className="px-4 py-3">Họ tên</th>
                <th className="px-4 py-3">Vắng / Muộn</th>
                <th className="px-4 py-3">AI Risk Score</th>
                <th className="px-4 py-3">Mức độ</th>
                <th className="px-4 py-3">Tin nhắn Zalo ZNS (AI soạn)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {riskResults.map((sv) => (
                <tr key={sv.studentId} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-blue-700">
                    {sv.studentCode}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {sv.fullName}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {sv.absentCount} vắng / {sv.lateCount} muộn
                  </td>
                  <td className="px-4 py-3 font-extrabold text-slate-900">
                    {sv.aiRiskScore}/100
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        sv.aiRiskLevel === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-700'
                          : sv.aiRiskLevel === 'WARNING'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {sv.aiRiskLevel !== 'SAFE' && <AlertTriangle size={12} />}
                      {sv.aiRiskLevel}
                    </span>
                  </td>
                  <td className="max-w-md px-4 py-3 text-xs text-slate-600">
                    {sv.aiDraftedMessage || (
                      <span className="text-slate-400">Không cần nhắc nhở</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreateClassroom}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-800">Tạo Lớp học phần mới</h3>
            <div>
              <label className="block text-xs font-medium text-slate-600">Mã lớp</label>
              <input
                required
                placeholder="VD: IT001_K15"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Tên môn học</label>
              <input
                required
                placeholder="VD: Phát triển Ứng dụng Di động"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Phòng học</label>
              <input
                required
                placeholder="VD: B2.04"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">Vĩ độ (Lat)</label>
                <input
                  type="number"
                  step="any"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Kinh độ (Long)</label>
                <input
                  type="number"
                  step="any"
                  value={long}
                  onChange={(e) => setLong(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleGetMyLocation}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <MapPin size={14} /> Lấy tọa độ GPS hiện tại của tôi
            </button>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Bán kính hợp lệ (mét)
              </label>
              <input
                type="number"
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-700"
              >
                Lưu Lớp học
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
