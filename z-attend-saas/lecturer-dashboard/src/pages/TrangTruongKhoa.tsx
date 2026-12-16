import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building,
  CheckCircle2,
  Download,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import apiClient from '../services/api';

interface TrangTruongKhoaProps {
  isMockMode: boolean;
  lecturer: any;
  onQuayLai?: () => void;
  onMoHoSo?: () => void;
}

const MOCK_TRUONG_HOC = [
  {
    id: 'mock-uit',
    maTruong: 'UIT',
    tenTruong: 'Trường Đại học Công nghệ Thông tin (UIT)',
    diaChi: 'Khu phố 6, P. Linh Trung, TP. Thủ Đức, TP.HCM',
    danhSachKhoa: [
      { id: 'mock-cnpm', maKhoa: 'CNPM', tenKhoa: 'Khoa Công nghệ Phần mềm' },
      { id: 'mock-khmt', maKhoa: 'KHMT', tenKhoa: 'Khoa Khoa học Máy tính' },
      { id: 'mock-httt', maKhoa: 'HTTT', tenKhoa: 'Khoa Hệ thống Thông tin' },
    ],
  },
  {
    id: 'mock-hcmut',
    maTruong: 'HCMUT',
    tenTruong: 'Trường Đại học Bách Khoa (HCMUT)',
    diaChi: '268 Lý Thường Kiệt, Quận 10, TP.HCM',
    danhSachKhoa: [
      { id: 'mock-bk-khmt', maKhoa: 'KHMT', tenKhoa: 'Khoa Khoa học và Kỹ thuật Máy tính' },
      { id: 'mock-bk-dien', maKhoa: 'DIEN', tenKhoa: 'Khoa Điện - Điện tử' },
    ],
  },
];

export const TrangTruongKhoa: React.FC<TrangTruongKhoaProps> = ({
  isMockMode,
  lecturer,
  onQuayLai,
  onMoHoSo,
}) => {
  const [danhSachTruong, setDanhSachTruong] = useState<any[]>([]);
  const [truongDangChonId, setTruongDangChonId] = useState<string>('');
  const [tuKhoa, setTuKhoa] = useState('');
  const [dangTai, setDangTai] = useState(false);

  // Modal tạo trường / khoa (dành cho ADMIN)
  const [hienModalTruong, setHienModalTruong] = useState(false);
  const [maTruong, setMaTruong] = useState('');
  const [tenTruong, setTenTruong] = useState('');
  const [diaChi, setDiaChi] = useState('');

  const [hienModalKhoa, setHienModalKhoa] = useState(false);
  const [maKhoa, setMaKhoa] = useState('');
  const [tenKhoa, setTenKhoa] = useState('');
  const [dangLuu, setDangLuu] = useState(false);
  const [dangImport, setDangImport] = useState(false);
  const inputFileRef = useRef<HTMLInputElement | null>(null);

  const laAdmin = lecturer?.role === 'ADMIN';

  const taiDanhSach = async () => {
    if (isMockMode) {
      setDanhSachTruong(MOCK_TRUONG_HOC);
      setTruongDangChonId((prev) => prev || MOCK_TRUONG_HOC[0].id);
      return;
    }
    setDangTai(true);
    try {
      const res = await apiClient.get('/truong-hoc');
      const list = res.data.data || [];
      setDanhSachTruong(list);
      if (list.length > 0) {
        setTruongDangChonId((prev) => {
          if (prev && list.some((t: any) => t.id === prev)) return prev;
          if (lecturer?.truongHocId && list.some((t: any) => t.id === lecturer.truongHocId)) {
            return lecturer.truongHocId;
          }
          return list[0].id;
        });
      }
    } catch {
      setDanhSachTruong([]);
    } finally {
      setDangTai(false);
    }
  };

  useEffect(() => {
    taiDanhSach();
  }, [isMockMode, lecturer?.truongHocId]);

  const deferredTuKhoa = useDeferredValue(tuKhoa);

  const danhSachLoc = useMemo(() => {
    const q = deferredTuKhoa.trim().toLowerCase();
    if (!q) return danhSachTruong;
    return danhSachTruong.filter((t) => {
      const khopTruong =
        String(t.tenTruong || '').toLowerCase().includes(q) ||
        String(t.maTruong || '').toLowerCase().includes(q);
      const khopKhoa = (t.danhSachKhoa || []).some(
        (k: any) =>
          String(k.tenKhoa || '').toLowerCase().includes(q) ||
          String(k.maKhoa || '').toLowerCase().includes(q),
      );
      return khopTruong || khopKhoa;
    });
  }, [danhSachTruong, deferredTuKhoa]);

  const truongDangChon = useMemo(
    () =>
      danhSachLoc.find((t) => t.id === truongDangChonId) ||
      danhSachLoc[0] ||
      null,
    [danhSachLoc, truongDangChonId],
  );

  const handleTaoTruong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maTruong.trim() || !tenTruong.trim()) return;
    setDangLuu(true);
    try {
      await apiClient.post('/truong-hoc', {
        maTruong: maTruong.trim().toUpperCase(),
        tenTruong: tenTruong.trim(),
        diaChi: diaChi.trim() || undefined,
      });
      setHienModalTruong(false);
      setMaTruong('');
      setTenTruong('');
      setDiaChi('');
      await taiDanhSach();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể tạo trường học mới.');
    } finally {
      setDangLuu(false);
    }
  };

  const handleTaoKhoa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!truongDangChon?.id || !maKhoa.trim() || !tenKhoa.trim()) return;
    setDangLuu(true);
    try {
      await apiClient.post(`/truong-hoc/${truongDangChon.id}/khoa-bo-mon`, {
        maKhoa: maKhoa.trim().toUpperCase(),
        tenKhoa: tenKhoa.trim(),
      });
      setHienModalKhoa(false);
      setMaKhoa('');
      setTenKhoa('');
      await taiDanhSach();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể thêm khoa / bộ môn.');
    } finally {
      setDangLuu(false);
    }
  };

  const taiFileExcelMau = async () => {
    const XLSX = await import('xlsx');
    const duLieuMau = [
      {
        'Mã trường': 'HUTECH',
        'Tên trường': 'Trường Đại học Công nghệ TP.HCM (HUTECH)',
        'Địa chỉ': '475A Điện Biên Phủ, Quận Bình Thạnh, TP.HCM',
        'Mã khoa': 'CNTT',
        'Tên khoa': 'Khoa Công nghệ Thông tin',
      },
      {
        'Mã trường': 'HUTECH',
        'Tên trường': 'Trường Đại học Công nghệ TP.HCM (HUTECH)',
        'Địa chỉ': '475A Điện Biên Phủ, Quận Bình Thạnh, TP.HCM',
        'Mã khoa': 'QTKD',
        'Tên khoa': 'Khoa Quản trị Kinh doanh',
      },
      {
        'Mã trường': 'NEU',
        'Tên trường': 'Đại học Kinh tế Quốc dân (NEU)',
        'Địa chỉ': '207 Giải Phóng, Quận Hai Bà Trưng, Hà Nội',
        'Mã khoa': 'CNTT',
        'Tên khoa': 'Khoa Công nghệ Thông tin',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(duLieuMau);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TruongVaKhoa');
    XLSX.writeFile(wb, 'Mau_Import_Truong_Khoa_ZAttend.xlsx');
  };

  const xuLyImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDangImport(true);
    try {
      const [buffer, XLSX] = await Promise.all([
        file.arrayBuffer(),
        import('xlsx'),
      ]);
      const wb = XLSX.read(buffer, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet);

      const danhSach = rows
        .map((r) => ({
          maTruong: String(r['Mã trường'] || r.maTruong || r.MA_TRUONG || '').trim(),
          tenTruong: String(r['Tên trường'] || r.tenTruong || r.TEN_TRUONG || '').trim(),
          diaChi: String(r['Địa chỉ'] || r.diaChi || r.DIA_CHI || '').trim(),
          maKhoa: String(r['Mã khoa'] || r.maKhoa || r.MA_KHOA || '').trim(),
          tenKhoa: String(r['Tên khoa'] || r.tenKhoa || r.TEN_KHOA || '').trim(),
        }))
        .filter((item) => item.maTruong && item.tenTruong);

      if (danhSach.length === 0) {
        alert('File Excel chưa có dòng dữ liệu hợp lệ (cần tối thiểu cột "Mã trường" và "Tên trường").');
        return;
      }

      if (isMockMode) {
        alert(`Chế độ Mock: đã đọc ${danhSach.length} dòng trường/khoa hợp lệ.`);
        return;
      }

      const res = await apiClient.post('/truong-hoc/import-excel', { danhSach });
      const kq = res.data.data;
      await taiDanhSach();
      alert(
        `Import thành công! Thêm mới ${kq.soTruongMoi} trường học và ${kq.soKhoaMoi} khoa/bộ môn (xử lý ${kq.tongDongXuLy} dòng).`,
      );
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Lỗi khi import file Excel Trường/Khoa.');
    } finally {
      setDangImport(false);
      if (inputFileRef.current) inputFileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          {onQuayLai && (
            <button
              type="button"
              onClick={onQuayLai}
              className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 md:hidden"
            >
              <ArrowLeft size={14} /> Trang chủ
            </button>
          )}
          <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
            Danh mục Trường học & Khoa / Bộ môn
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Chuẩn hóa phân cấp Trường → Khoa → Cơ sở GPS & Lớp học (hỗ trợ đa trường và hồ sơ Song bằng / Văn bằng 2).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onMoHoSo && (
            <button
              type="button"
              onClick={onMoHoSo}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Chọn Trường / Khoa công tác
            </button>
          )}
          {laAdmin && (
            <>
              <input
                ref={inputFileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={xuLyImportExcel}
                className="hidden"
              />
              <button
                type="button"
                onClick={taiFileExcelMau}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Download size={15} /> Tải file mẫu
              </button>
              <button
                type="button"
                disabled={dangImport}
                onClick={() => inputFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-[#0068ff] transition-colors hover:bg-blue-100 disabled:opacity-50"
              >
                <Upload size={15} /> {dangImport ? 'Đang nhập...' : 'Import Excel'}
              </button>
              <button
                type="button"
                onClick={() => setHienModalTruong(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052cc]"
              >
                <Plus size={16} /> Thêm trường học
              </button>
            </>
          )}
        </div>
      </div>

      {!laAdmin && (
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-[13px] text-slate-700">
          <ShieldCheck size={16} className="mt-0.5 flex-shrink-0 text-[#0068ff]" />
          <span>
            Danh mục Trường học và Khoa/Bộ môn được quản trị tập trung bởi <strong>ADMIN</strong> để đảm bảo đồng bộ mã trường, mã khoa và ràng buộc MSSV trên toàn hệ thống.
          </span>
        </div>
      )}

      {/* Ô tìm kiếm */}
      <div className="relative max-w-md">
        <Search
          size={16}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          value={tuKhoa}
          onChange={(e) => setTuKhoa(e.target.value)}
          placeholder="Tìm theo mã trường, tên trường hoặc tên khoa…"
          className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-[#0068ff] focus:outline-none"
        />
      </div>

      {dangTai ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Đang tải danh mục trường học…
        </div>
      ) : danhSachLoc.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
          Không tìm thấy trường học hoặc khoa phù hợp.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Cột trái: Danh sách trường */}
          <section className="space-y-2.5 lg:col-span-5">
            <h2 className="text-[13px] font-medium text-slate-500">
              Trường đại học và Học viện ({danhSachLoc.length})
            </h2>
            <div className="space-y-2.5">
              {danhSachLoc.map((truong) => {
                const dangChon = truongDangChon?.id === truong.id;
                const laTruongCuaToi = lecturer?.truongHocId === truong.id;
                return (
                  <button
                    key={truong.id}
                    type="button"
                    onClick={() => setTruongDangChonId(truong.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                      dangChon
                        ? 'border-[#0068ff] bg-[#0068ff]/5'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                        {truong.maTruong}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {laTruongCuaToi && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 size={12} /> Đang công tác
                          </span>
                        )}
                        <span className="text-xs text-slate-500">
                          {truong.danhSachKhoa?.length || 0} khoa
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 font-semibold text-slate-900">
                      {truong.tenTruong}
                    </p>
                    {truong.diaChi && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin size={12} className="flex-shrink-0" />
                        <span className="truncate">{truong.diaChi}</span>
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Cột phải: Danh sách Khoa / Bộ môn của trường đang chọn */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            {truongDangChon ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building size={18} className="text-[#0068ff]" />
                      <h2 className="text-lg font-bold text-slate-900">
                        {truongDangChon.tenTruong}
                      </h2>
                    </div>
                    {truongDangChon.diaChi && (
                      <p className="mt-1 text-xs text-slate-500">
                        {truongDangChon.diaChi}
                      </p>
                    )}
                  </div>

                  {laAdmin && (
                    <button
                      type="button"
                      onClick={() => setHienModalKhoa(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff]/10 px-3 py-1.5 text-[13px] font-semibold text-[#0068ff] transition-colors hover:bg-[#0068ff]/15"
                    >
                      <Plus size={14} /> Thêm khoa / bộ môn
                    </button>
                  )}
                </div>

                <div className="mt-4 space-y-2.5">
                  <p className="text-[13px] font-medium text-slate-500">
                    Danh sách Khoa và Bộ môn ({truongDangChon.danhSachKhoa?.length || 0})
                  </p>
                  {(truongDangChon.danhSachKhoa || []).length === 0 ? (
                    <p className="rounded-xl bg-slate-50 py-8 text-center text-sm text-slate-500">
                      Trường này chưa có khoa / bộ môn nào.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {(truongDangChon.danhSachKhoa || []).map((khoa: any) => {
                        const laKhoaCuaToi = lecturer?.khoaBoMonId === khoa.id;
                        return (
                          <div
                            key={khoa.id}
                            className={`rounded-xl border p-3.5 ${
                              laKhoaCuaToi
                                ? 'border-emerald-200 bg-emerald-50/50'
                                : 'border-slate-200 bg-slate-50/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0068ff]">
                                <BookOpen size={13} />
                                {khoa.maKhoa}
                              </span>
                              {laKhoaCuaToi && (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                  Khoa của bạn
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-sm font-semibold text-slate-900">
                              {khoa.tenKhoa}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </section>
        </div>
      )}

      {/* Modal thêm trường học (ADMIN) */}
      {hienModalTruong && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleTaoTruong}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">Thêm trường học mới</h2>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Mã trường *
              </label>
              <input
                required
                placeholder="VD: VLU"
                value={maTruong}
                onChange={(e) => setMaTruong(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Tên trường *
              </label>
              <input
                required
                placeholder="VD: Trường Đại học Văn Lang"
                value={tenTruong}
                onChange={(e) => setTenTruong(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Địa chỉ trụ sở
              </label>
              <input
                placeholder="69/68 Đặng Thùy Trâm, Q. Bình Thạnh, TP.HCM"
                value={diaChi}
                onChange={(e) => setDiaChi(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setHienModalTruong(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dangLuu}
                className="rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0052cc] disabled:opacity-50"
              >
                {dangLuu ? 'Đang lưu…' : 'Lưu trường học'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal thêm khoa / bộ môn (ADMIN) */}
      {hienModalKhoa && truongDangChon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleTaoKhoa}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Thêm Khoa / Bộ môn — {truongDangChon.maTruong}
            </h2>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Mã khoa *
              </label>
              <input
                required
                placeholder="VD: TTNT"
                value={maKhoa}
                onChange={(e) => setMaKhoa(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                Tên khoa / bộ môn *
              </label>
              <input
                required
                placeholder="VD: Khoa Trí tuệ Nhân tạo"
                value={tenKhoa}
                onChange={(e) => setTenKhoa(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setHienModalKhoa(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={dangLuu}
                className="rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0052cc] disabled:opacity-50"
              >
                {dangLuu ? 'Đang lưu…' : 'Lưu khoa'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
