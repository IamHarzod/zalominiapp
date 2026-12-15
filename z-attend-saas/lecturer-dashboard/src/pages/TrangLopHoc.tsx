import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Upload, Download, MapPin, Bot, Pencil } from 'lucide-react';
import apiClient from '../services/api';
import { MOCK_CLASSROOMS, MOCK_RISK_RESULTS } from '../data/mockData';
import { SearchableSelectDropdown } from '../components/searchable_select_dropdown';

interface TrangLopHocProps {
  isMockMode: boolean;
  truongLocId?: string;
}

export const TrangLopHoc: React.FC<TrangLopHocProps> = ({
  isMockMode,
  truongLocId = '',
}) => {
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [danhSachCoSo, setDanhSachCoSo] = useState<any[]>([]);
  const [danhSachTruong, setDanhSachTruong] = useState<any[]>([]);
  const [coSoId, setCoSoId] = useState('');
  const [truongHocId, setTruongHocId] = useState('');
  const [khoaBoMonId, setKhoaBoMonId] = useState('');
  const [dangSuaId, setDangSuaId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [lat, setLat] = useState(10.7769);
  const [long, setLong] = useState(106.7009);
  const [radius, setRadius] = useState(50);

  const [riskClassName, setRiskClassName] = useState('');
  const [riskResults, setRiskResults] = useState<any[]>([]);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  const fetchClassrooms = async () => {
    if (isMockMode) {
      setClassrooms(MOCK_CLASSROOMS);
      setRiskClassName(MOCK_CLASSROOMS[0].name);
      setRiskResults(MOCK_RISK_RESULTS);
      return;
    }
    try {
      const [res, resCoSo, resTruong] = await Promise.all([
        apiClient.get('/classrooms'),
        apiClient.get('/co-so-day-hoc').catch(() => ({ data: { data: [] } })),
        apiClient.get('/truong-hoc').catch(() => ({ data: { data: [] } })),
      ]);
      setDanhSachCoSo(resCoSo.data.data || []);
      setDanhSachTruong(resTruong.data.data || []);
      const list = res.data.data || [];
      setClassrooms(list.length > 0 ? list : MOCK_CLASSROOMS);
    } catch {
      setClassrooms(MOCK_CLASSROOMS);
    }
  };

  useEffect(() => {
    fetchClassrooms();
  }, [isMockMode]);

  const handleGetMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLat(Number(pos.coords.latitude.toFixed(6)));
      setLong(Number(pos.coords.longitude.toFixed(6)));
    });
  };

  const danhSachKhoaCuaTruong = useMemo(() => {
    const t = danhSachTruong.find((item) => item.id === truongHocId);
    return t?.danhSachKhoa || [];
  }, [danhSachTruong, truongHocId]);

  const classroomsHienThi = useMemo(() => {
    if (!truongLocId) return classrooms;
    return classrooms.filter((c) => c.truongHocId === truongLocId);
  }, [classrooms, truongLocId]);

  const moModalTaoMoi = () => {
    setDangSuaId(null);
    setCode('');
    setName('');
    setRoomCode('');
    setCoSoId('');
    setTruongHocId(truongLocId || '');
    setKhoaBoMonId('');
    setLat(10.7769);
    setLong(106.7009);
    setRadius(50);
    setShowModal(true);
  };

  const moModalSuaLop = (cls: any) => {
    setDangSuaId(cls.id);
    setCode(cls.code || '');
    setName(cls.name || '');
    setRoomCode(cls.roomCode || '');
    setCoSoId(cls.coSoId || '');
    setTruongHocId(cls.truongHocId || '');
    setKhoaBoMonId(cls.khoaBoMonId || '');
    setLat(Number(cls.defaultLat || 10.7769));
    setLong(Number(cls.defaultLong || 106.7009));
    setRadius(Number(cls.allowedRadius || 50));
    setShowModal(true);
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMockMode) {
      setShowModal(false);
      return;
    }

    try {
      const payload = {
        code,
        name,
        roomCode,
        truongHocId: truongHocId || '',
        khoaBoMonId: khoaBoMonId || '',
        coSoId: coSoId || undefined,
        defaultLat: Number(lat),
        defaultLong: Number(long),
        allowedRadius: Number(radius),
      };
      if (dangSuaId) {
        await apiClient.patch(`/classrooms/${dangSuaId}`, payload);
      } else {
        await apiClient.post('/classrooms', payload);
      }
      setShowModal(false);
      setDangSuaId(null);
      setCode('');
      setName('');
      setRoomCode('');
      setCoSoId('');
      setTruongHocId('');
      setKhoaBoMonId('');
      fetchClassrooms();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Lỗi lưu lớp học');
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
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(evt.target?.result, { type: 'binary' });
      const rows: any[] = XLSX.utils.sheet_to_json(
        workbook.Sheets[workbook.SheetNames[0]],
      );
      const students = rows
        .map((r) => ({
          studentCode: String(r.MSSV || r.studentCode || '').trim(),
          fullName: String(r['Họ và Tên'] || r['Họ và tên'] || r.fullName || '').trim(),
          phoneNumber: r.SDT ? String(r.SDT) : undefined,
        }))
        .filter((s) => s.studentCode && s.fullName);

      if (isMockMode) {
        alert(`[Mock] Đã đọc thành công ${students.length} sinh viên từ file Excel.`);
        return;
      }

      const res = await apiClient.post(`/classrooms/${classId}/import-students`, {
        students,
      });
      alert(`Đã import thành công ${res.data.data.importedCount} sinh viên.`);
      fetchClassrooms();
    };
    reader.readAsBinaryString(file);
  };

  const handleDownloadSampleExcel = async () => {
    const XLSX = await import('xlsx');
    const sample = [
      { MSSV: '2311061023', 'Họ và tên': 'Đặng Lê Việt Hoàng', SDT: '0912345678' },
      { MSSV: '2311060812', 'Họ và tên': 'Nguyễn Minh Khôi', SDT: '0987654321' },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DanhSachSinhVien');
    XLSX.writeFile(wb, 'Mau_Import_SinhVien.xlsx');
  };

  const handleEvaluateRisk = async (cls: any) => {
    setEvaluatingId(cls.id);
    if (isMockMode) {
      setTimeout(() => {
        setRiskClassName(cls.name);
        setRiskResults(MOCK_RISK_RESULTS);
        setEvaluatingId(null);
      }, 300);
      return;
    }

    try {
      const res = await apiClient.post(`/ai/evaluate-class-risk/${cls.id}`);
      setRiskClassName(cls.name);
      setRiskResults(res.data.data.results || []);
    } catch {
      setRiskClassName(cls.name);
      setRiskResults(MOCK_RISK_RESULTS);
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleExportRiskReport = async () => {
    if (riskResults.length === 0) return;
    const XLSX = await import('xlsx');
    const rows = riskResults.map((r, i) => ({
      STT: i + 1,
      MSSV: r.studentCode,
      'Họ và tên': r.fullName,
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
            Quản lý lớp học và dự báo cấm thi
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Thiết lập tọa độ phòng học, nhập danh sách sinh viên Excel và chạy phân tích AI.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadSampleExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download size={16} /> File Excel mẫu
          </button>
          <button
            onClick={moModalTaoMoi}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc]"
          >
            <Plus size={16} /> Tạo lớp mới
          </button>
        </div>
      </div>

      {/* Class Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {classroomsHienThi.map((cls) => (
          <article
            key={cls.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="flex items-center justify-between text-[13px] text-slate-500">
                <span className="font-semibold text-[#0068ff]">{cls.code}</span>
                <div className="flex items-center gap-2">
                  <span>{cls.roomCode}</span>
                  <button
                    type="button"
                    onClick={() => moModalSuaLop(cls)}
                    title="Chỉnh sửa Trường, Khoa và thông tin lớp"
                    className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Pencil size={14} />
                  </button>
                </div>
              </div>
              <h2 className="mt-2 text-base font-semibold text-slate-900">
                {cls.name}
              </h2>
              <div className="mt-3 space-y-1 text-[13px] text-slate-600 tabular-nums">
                {(cls.truongHoc?.maTruong || cls.khoaBoMon?.tenKhoa) && (
                  <p className="font-medium text-[#0068ff]">
                    {[cls.truongHoc?.maTruong, cls.khoaBoMon?.tenKhoa]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                {cls.coSoDayHoc?.tenCoSo && (
                  <p className="font-medium text-slate-800">
                    Cơ sở: {cls.coSoDayHoc.tenCoSo}
                  </p>
                )}
                <p>
                  GPS: {cls.defaultLat}, {cls.defaultLong} (R = {cls.allowedRadius} m)
                </p>
                <p>Sĩ số: {cls.enrollments?.length || 0} sinh viên</p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
              <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50">
                <Upload size={14} /> Import Excel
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
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
              >
                <Bot size={14} />
                {evaluatingId === cls.id ? 'Đang tính…' : 'Dự báo AI'}
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* AI Risk Table */}
      {riskResults.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Cảnh báo cấm thi AI · {riskClassName}
            </h2>
            <button
              onClick={handleExportRiskReport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Download size={14} /> Xuất báo cáo Excel
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[13px] font-semibold text-slate-600">
                <tr>
                  <th className="px-6 py-3">MSSV</th>
                  <th className="px-4 py-3">Họ và tên</th>
                  <th className="px-4 py-3">Vắng / Muộn</th>
                  <th className="px-4 py-3">Điểm rủi ro</th>
                  <th className="px-4 py-3">Mức độ</th>
                  <th className="px-6 py-3">Tin nhắn Zalo ZNS gợi ý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {riskResults.map((sv) => (
                  <tr key={sv.studentId} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-semibold tabular-nums text-[#0068ff]">
                      {sv.studentCode}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      {sv.fullName}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-slate-600">
                      {sv.absentCount} vắng · {sv.lateCount} muộn
                    </td>
                    <td className="px-4 py-3.5 font-bold tabular-nums text-slate-900">
                      {sv.aiRiskScore}/100
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${
                          sv.aiRiskLevel === 'CRITICAL'
                            ? 'bg-rose-50 text-rose-700'
                            : sv.aiRiskLevel === 'WARNING'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {sv.aiRiskLevel}
                      </span>
                    </td>
                    <td className="max-w-md px-6 py-3.5 text-[13px] text-slate-600">
                      {sv.aiDraftedMessage || 'Chưa cần nhắc nhở'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setShowModal(false)}
        >
          <form
            onSubmit={handleCreateClassroom}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {dangSuaId ? 'Chỉnh sửa lớp học phần' : 'Tạo lớp học phần mới'}
            </h2>
            {danhSachTruong.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-medium text-slate-600">
                    Trường giảng dạy
                  </label>
                  <SearchableSelectDropdown
                    className="mt-1"
                    value={truongHocId}
                    placeholder="Mặc định theo hồ sơ GV"
                    options={[
                      { value: '', label: 'Mặc định theo hồ sơ GV' },
                      ...danhSachTruong.map((t) => ({
                        value: t.id,
                        label: t.tenTruong,
                        subLabel: t.maTruong,
                      })),
                    ]}
                    onChange={(val) => {
                      setTruongHocId(val);
                      setKhoaBoMonId('');
                    }}
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-slate-600">
                    Khoa / Ngành
                  </label>
                  <SearchableSelectDropdown
                    className="mt-1"
                    value={khoaBoMonId}
                    disabled={!truongHocId}
                    placeholder="Môn chung / Đại cương"
                    options={[
                      { value: '', label: 'Môn chung / Đại cương toàn trường' },
                      ...danhSachKhoaCuaTruong.map((k: any) => ({
                        value: k.id,
                        label: k.tenKhoa,
                        subLabel: k.maKhoa,
                      })),
                    ]}
                    onChange={(val) => setKhoaBoMonId(val)}
                  />
                </div>
              </div>
            )}
            <div>
              <label className="block text-[13px] font-medium text-slate-600">Mã lớp</label>
              <input
                required
                placeholder="IT001_K15"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">Tên môn học</label>
              <input
                required
                placeholder="Phát triển Ứng dụng Di động"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">Phòng học</label>
              <input
                required
                placeholder="Phòng B2.04"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {danhSachCoSo.length > 0 && (
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  Cơ sở dạy học (điểm neo GPS)
                </label>
                <select
                  value={coSoId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setCoSoId(id);
                    const cs = danhSachCoSo.find((item) => item.id === id);
                    if (cs) {
                      setLat(Number(cs.viDo));
                      setLong(Number(cs.kinhDo));
                      setRadius(Number(cs.banKinhMacDinh || 50));
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Tự nhập tọa độ thủ công</option>
                  {danhSachCoSo.map((cs) => (
                    <option key={cs.id} value={cs.id}>
                      {cs.tenCoSo} ({cs.banKinhMacDinh} m)
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-medium text-slate-600">Vĩ độ (Lat)</label>
                <input
                  type="number"
                  step="any"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-slate-600">Kinh độ (Long)</label>
                <input
                  type="number"
                  step="any"
                  value={long}
                  onChange={(e) => setLong(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleGetMyLocation}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-100 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-200"
            >
              <MapPin size={14} /> Lấy tọa độ GPS hiện tại
            </button>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Bán kính hợp lệ (m)
              </label>
              <input
                type="number"
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc]"
              >
                Lưu lớp học
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
