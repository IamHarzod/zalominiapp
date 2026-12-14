import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  MapPin,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import apiClient from '../services/api';

interface CoSoItem {
  id: string;
  tenCoSo: string;
  diaChi: string | null;
  viDo: number;
  kinhDo: number;
  banKinhMacDinh: number;
  ngayXoa?: string | null;
}

interface TrangCoSoDayHocProps {
  isMockMode: boolean;
  onQuayLai: () => void;
}

const CO_SO_MAU: CoSoItem[] = [
  {
    id: 'co-so-mock-1',
    tenCoSo: 'Cơ sở Thủ Đức — Khu E',
    diaChi: 'Khu Công nghệ cao, TP. Thủ Đức',
    viDo: 10.85512,
    kinhDo: 106.78542,
    banKinhMacDinh: 50,
    ngayXoa: null,
  },
];

export const TrangCoSoDayHoc: React.FC<TrangCoSoDayHocProps> = ({
  isMockMode,
  onQuayLai,
}) => {
  const [danhSachCoSo, setDanhSachCoSo] = useState<CoSoItem[]>([]);
  const [hienDaXoa, setHienDaXoa] = useState(false);
  const [dangTai, setDangTai] = useState(false);
  const [hienForm, setHienForm] = useState(false);

  const [tenCoSo, setTenCoSo] = useState('');
  const [diaChi, setDiaChi] = useState('');
  const [viDo, setViDo] = useState('10.7769');
  const [kinhDo, setKinhDo] = useState('106.7009');
  const [banKinhMacDinh, setBanKinhMacDinh] = useState(50);

  const taiDanhSach = async (baoGomDaXoa = hienDaXoa) => {
    if (isMockMode) {
      setDanhSachCoSo(CO_SO_MAU);
      return;
    }
    setDangTai(true);
    try {
      const res = await apiClient.get('/co-so-day-hoc', {
        params: { baoGomDaXoa: String(baoGomDaXoa) },
      });
      setDanhSachCoSo(res.data.data || []);
    } catch {
      setDanhSachCoSo([]);
    } finally {
      setDangTai(false);
    }
  };

  useEffect(() => {
    taiDanhSach(hienDaXoa);
  }, [isMockMode, hienDaXoa]);

  const layToaDoHienTai = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setViDo(pos.coords.latitude.toFixed(6));
      setKinhDo(pos.coords.longitude.toFixed(6));
    });
  };

  const xuLyTaoCoSo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenCoSo.trim()) return;

    if (isMockMode) {
      setDanhSachCoSo((prev) => [
        {
          id: `co-so-${Date.now()}`,
          tenCoSo: tenCoSo.trim(),
          diaChi: diaChi.trim() || null,
          viDo: Number(viDo),
          kinhDo: Number(kinhDo),
          banKinhMacDinh: Number(banKinhMacDinh),
        },
        ...prev,
      ]);
      setTenCoSo('');
      setDiaChi('');
      setHienForm(false);
      return;
    }

    try {
      await apiClient.post('/co-so-day-hoc', {
        tenCoSo: tenCoSo.trim(),
        diaChi: diaChi.trim() || undefined,
        viDo: Number(viDo),
        kinhDo: Number(kinhDo),
        banKinhMacDinh: Number(banKinhMacDinh),
      });
      setTenCoSo('');
      setDiaChi('');
      setHienForm(false);
      await taiDanhSach();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Không thể tạo cơ sở dạy học.');
    }
  };

  const xuLyXoaMem = async (id: string) => {
    if (isMockMode) {
      setDanhSachCoSo((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    await apiClient.delete(`/co-so-day-hoc/${id}`);
    await taiDanhSach();
  };

  const xuLyKhoiPhuc = async (id: string) => {
    if (isMockMode) return;
    await apiClient.patch(`/co-so-day-hoc/${id}/khoi-phuc`);
    await taiDanhSach();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onQuayLai}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Trang chủ
          </button>
          <div>
            <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900">
              Cơ sở dạy học
            </h1>
            <p className="text-sm text-slate-600">
              Quản lý điểm neo GPS dùng chung khi mở ca điểm danh (hỗ trợ xóa mềm).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-700">
            <input
              type="checkbox"
              checked={hienDaXoa}
              onChange={(e) => setHienDaXoa(e.target.checked)}
            />
            Hiện đã xóa mềm
          </label>
          <button
            type="button"
            onClick={() => setHienForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068ff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0052cc]"
          >
            <Plus size={16} aria-hidden="true" /> Thêm cơ sở
          </button>
        </div>
      </div>

      {hienForm && (
        <form
          onSubmit={xuLyTaoCoSo}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Thêm cơ sở dạy học mới
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Tên cơ sở *
              </label>
              <input
                type="text"
                required
                value={tenCoSo}
                onChange={(e) => setTenCoSo(e.target.value)}
                placeholder="VD: Cơ sở Thủ Đức — Tòa E"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Địa chỉ
              </label>
              <input
                type="text"
                value={diaChi}
                onChange={(e) => setDiaChi(e.target.value)}
                placeholder="VD: Xa lộ Hà Nội, TP. Thủ Đức"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Vĩ độ (Latitude)
              </label>
              <input
                type="number"
                step="any"
                required
                value={viDo}
                onChange={(e) => setViDo(e.target.value)}
                className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Kinh độ (Longitude)
              </label>
              <input
                type="number"
                step="any"
                required
                value={kinhDo}
                onChange={(e) => setKinhDo(e.target.value)}
                className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Bán kính điểm danh mặc định (m)
              </label>
              <input
                type="number"
                min={10}
                max={500}
                value={banKinhMacDinh}
                onChange={(e) => setBanKinhMacDinh(Number(e.target.value))}
                className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={layToaDoHienTai}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <MapPin size={15} aria-hidden="true" /> Lấy GPS hiện tại
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setHienForm(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0068ff] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0052cc]"
            >
              Lưu cơ sở
            </button>
          </div>
        </form>
      )}

      {dangTai ? (
        <p className="text-sm text-slate-500">Đang tải danh sách cơ sở…</p>
      ) : danhSachCoSo.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Building2 size={28} className="mx-auto text-slate-400" />
          <p className="mt-2 text-sm text-slate-600">
            Chưa có cơ sở dạy học nào. Bấm "Thêm cơ sở" để tạo điểm neo GPS.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {danhSachCoSo.map((cs) => (
            <div
              key={cs.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-900">{cs.tenCoSo}</p>
                  {cs.ngayXoa && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[12px] font-medium text-slate-600">
                      Đã xóa mềm
                    </span>
                  )}
                </div>
                {cs.diaChi && (
                  <p className="mt-0.5 text-[13px] text-slate-500">{cs.diaChi}</p>
                )}
                <p className="tabular-nums mt-1 text-[13px] text-slate-600">
                  GPS: {Number(cs.viDo).toFixed(6)}, {Number(cs.kinhDo).toFixed(6)} • Bán kính:{' '}
                  {cs.banKinhMacDinh}m
                </p>
              </div>

              <div className="flex items-center gap-2">
                {cs.ngayXoa ? (
                  <button
                    type="button"
                    onClick={() => xuLyKhoiPhuc(cs.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[13px] font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <RotateCcw size={14} aria-hidden="true" /> Khôi phục
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => xuLyXoaMem(cs.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[13px] font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 size={14} aria-hidden="true" /> Lưu trữ
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
