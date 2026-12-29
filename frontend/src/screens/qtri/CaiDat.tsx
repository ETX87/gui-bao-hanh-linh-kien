import { useEffect, useState } from "react";
import { MienBadge } from "../../ui/MienBadge";
import type { TuKhoa } from "../../lib/mien";
import type { Mien } from "../../lib/types";
import { api, errorMessage } from "../../lib/api";
import { useToast } from "../../ui/Toast";
import { Card, Btn, Input } from "../../ui/primitives";
import type { SettingItem } from "../../lib/types";
import { refreshLinhKien } from "../../hooks/useLinhKien";
import { OdooImportExportModal } from "../shared/OdooImportExportModal";
import { ScKhoCard } from "./ScKhoCard";
import { ScKhoKeoCard } from "./ScKhoKeoCard";
import { UserName, displayName } from "../../hooks/useUserNames";
import { mucDangMo } from "../../ui/TabScreen";
import { useRoute } from "../../router/Router";
import { useLocTaiCho, ThLoc, DongLoc, type CotLoc } from "../../ui/LocTaiCho";
import { BEN_LABEL, CHU_BUOC_LABEL, KHUNG_GIO_MAC_DINH, khungGio, loadBuoc, NGAY_LV, useBuoc } from "../../lib/buoc";

// "Cai dat he thong" (qtri) - gop 2 danh muc "Ly do cham"/"Ly do huy" ve 1 trang.
// Phat hien 15 vong ra soat UX: them SUA (doi ten) + XOA (truoc day chi bat/tat + them, go nham la
// ket vinh vien).

function SettingListCard({ title, path, coBen }: { title: string; path: string; coBen?: boolean }) {
  const toast = useToast();
  const [items, setItems] = useState<SettingItem[]>([]);
  const [text, setText] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");

  const load = () => api.get<{ items: SettingItem[] }>(path).then((r) => setItems(r.items));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  const add = async () => {
    if (!text.trim()) return;
    try {
      await api.post(path, { noi_dung: text.trim() });
      setText("");
      load();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const toggle = async (id: number, batTat: boolean) => {
    try {
      await api.patch(`${path}/${id}`, { bat_tat: batTat });
      load();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const saveEdit = async () => {
    if (editId === null || !editText.trim()) return;
    try {
      await api.patch(`${path}/${editId}`, { noi_dung: editText.trim() });
      setEditId(null);
      load();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const remove = async (id: number) => {
    if (!confirm("Xoá hẳn lý do này khỏi danh mục? (Các đơn/log cũ đã ghi nội dung này không bị ảnh hưởng.)")) return;
    try {
      await api.delete(`${path}/${id}`);
      load();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };

  return (
    <Card className="p-3">
      <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--ink)] mb-2">{title}</h3>
      <div className="space-y-1.5 mb-2">
        {items.map((it) =>
          editId === it.id ? (
            <div key={it.id} className="flex items-center gap-2 rounded-lg border border-[var(--brand-400)] px-2 py-1.5">
              <Input value={editText} onChange={(e) => setEditText(e.target.value)} className="flex-1 !py-1" autoFocus onKeyDown={(e) => e.key === "Enter" && saveEdit()} />
              <Btn variant="tint" size="sm" onClick={saveEdit}>
                Lưu
              </Btn>
              <Btn onClick={() => setEditId(null)} className="!py-1 !px-2.5">
                Huỷ
              </Btn>
            </div>
          ) : (
            <div key={it.id} className="flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-1.5 text-sm">
              <span className={`flex-1 ${!it.bat_tat ? "line-through text-[var(--ink-faint)]" : ""}`}>{it.noi_dung}</span>
              {coBen && (
                <select
                  value={it.ben || ""}
                  title="Bên chịu trách nhiệm khi chọn lý do này"
                  onChange={async (e) => {
                    try {
                      await api.patch(`${path}/${it.id}`, { ben: e.target.value });
                      load();
                    } catch (er) {
                      toast(errorMessage(er), "error");
                    }
                  }}
                  className="rounded border border-[var(--line)] bg-white px-1 py-0.5 text-xs"
                >
                  <option value="">— Bên —</option>
                  {Object.entries(BEN_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              )}
              <label className="flex items-center gap-1.5 text-xs text-[var(--ink-soft)]">
                <input type="checkbox" checked={it.bat_tat} onChange={(e) => toggle(it.id, e.target.checked)} /> Bật
              </label>
              <button
                onClick={() => {
                  setEditId(it.id);
                  setEditText(it.noi_dung);
                }}
                className="focus-ring text-xs text-[var(--accent-ink)] hover:underline"
              >
                Sửa
              </button>
              <button onClick={() => remove(it.id)} className="focus-ring text-xs text-[var(--red-600)] hover:underline">
                Xoá
              </button>
            </div>
          ),
        )}
      </div>
      <div className="flex gap-2">
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Thêm lý do mới..." className="flex-1" onKeyDown={(e) => e.key === "Enter" && add()} />
        <Btn variant="tint" onClick={add} disabled={!text.trim()}>
          Thêm
        </Btn>
      </div>
    </Card>
  );
}

interface OdooSyncStatus {
  last_run: { ok: boolean; keo_ve: number; bo_sung_ktv: number; bo_sung_id?: number; day_trang_thai: number; day_tom_tat_ca?: number; loi: string[]; luc: string } | null;
  tong: number;
  cho_gui: number;
  chua_ktv: number;
}

// Dong bo don bao hanh Odoo (dvbh -> suachua, cron 15 phut - backend/src/lib/odooSync.ts).
function OdooSyncCard() {
  const toast = useToast();
  const [st, setSt] = useState<OdooSyncStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => api.get<OdooSyncStatus>("/odoo-don/sync-status").then(setSt).catch((e) => toast(errorMessage(e), "error"));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const syncNow = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ ok: boolean; keo_ve: number; day_trang_thai: number; loi: string[] }>("/odoo-don/sync-now");
      toast(r.ok ? `Đã đồng bộ: kéo về ${r.keo_ve} đơn, đẩy ${r.day_trang_thai} trạng thái.` : `Đồng bộ lỗi: ${r.loi.join("; ")}`, r.ok ? "ok" : "error");
      await load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const lr = st?.last_run;
  const [importOpen, setImportOpen] = useState(false);
  return (
    <Card
      title="🧾 Đồng bộ đơn bảo hành Odoo"
      actions={
        <div className="flex gap-2">
          <Btn size="sm" onClick={() => setImportOpen(true)}>📤 File import Odoo</Btn>
          <Btn size="sm" variant="tint" disabled={busy} onClick={syncNow}>Đồng bộ ngay</Btn>
        </div>
      }
    >
      {importOpen && <OdooImportExportModal onClose={() => setImportOpen(false)} />}
      <p className="text-xs text-[var(--ink-soft)] mb-2">Tự động 15 phút/lần: kéo đơn Odoo từ DVBH về và đẩy trạng thái gửi sửa ngược lại DVBH.</p>
      {st && (
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-[var(--surface-2)] p-2"><div className="text-lg font-bold">{st.tong}</div><div className="text-[11px] text-[var(--ink-soft)]">Đơn đã kéo về</div></div>
          <div className="rounded-lg bg-[var(--surface-2)] p-2"><div className="text-lg font-bold">{st.cho_gui}</div><div className="text-[11px] text-[var(--ink-soft)]">Chờ gửi sửa</div></div>
          <div className="rounded-lg bg-[var(--surface-2)] p-2"><div className="text-lg font-bold">{st.chua_ktv}</div><div className="text-[11px] text-[var(--ink-soft)]">Chưa rõ KTV</div></div>
        </div>
      )}
      <p className={`mt-3 text-xs ${lr && !lr.ok ? "text-[var(--red-700)] font-semibold" : "text-[var(--ink-soft)]"}`}>
        {lr ? `Lần gần nhất ${lr.luc}: ${lr.ok ? "thành công" : "lỗi"} — kéo về ${lr.keo_ve}, bổ sung KTV ${lr.bo_sung_ktv}, bổ sung ID import ${lr.bo_sung_id ?? 0}, đẩy ${lr.day_trang_thai} trạng thái, ${lr.day_tom_tat_ca ?? 0} tóm tắt ca.${lr.loi.length ? " " + lr.loi.join("; ") : ""}` : "Chưa chạy lần nào."}
      </p>
    </Card>
  );
}

interface EtxStatus {
  lan_gan_nhat: {
    ok: boolean; luc: string; tong: number; dang_lam: number; nghi_viec: number; thay_doi: number; tu_duyet: number;
    khoa: number; mo_khoa: number; bo_qua_qtri: string[]; lan_dau: boolean; etx_dong_bo_luc: string | null; loi: string | null;
  } | null;
  tk_dang_lam: number;
  tk_khong_co_etx: number;
  nghi_ma_dang_mo: { email: string; ten: string | null; la_qtri: number }[];
  khoa_boi_etx: { email: string; ten: string | null }[];
  khu_vuc_gan_nhat: {
    ok: boolean; luc: string; tong: number; so_tai_khoan: number; them: number; xoa: number;
    bo_qua_chua_co_tk: number; bo_qua_khu_vuc_la: number; mien_cap_nhat: number; loi: string | null;
  } | null;
  tk_co_khu_vuc: number;
  tk_mien_tu_dong: number;
}

// Dong bo "ETX nhan su" (16/10/2026, backend/src/lib/etxSync.ts): tu duyet tai khoan co tren ETX, tu khoa khi nghi viec.
function EtxSyncCard() {
  const toast = useToast();
  const [st, setSt] = useState<EtxStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [xem, setXem] = useState<"" | "nghi" | "khoa">("");
  const [chon, setChon] = useState<Set<string>>(new Set());
  const load = () => api.get<EtxStatus>("/etx/status").then(setSt).catch((e) => toast(errorMessage(e), "error"));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [busyKv, setBusyKv] = useState(false);
  const kv = st?.khu_vuc_gan_nhat ?? null;
  const syncKv = async () => {
    setBusyKv(true);
    try {
      const r = await api.post<NonNullable<EtxStatus["khu_vuc_gan_nhat"]>>("/etx/khu-vuc-sync-now");
      toast(r.ok ? `Đã đồng bộ khu vực ${r.so_tai_khoan} tài khoản, cập nhật miền ${r.mien_cap_nhat}.` : `Đồng bộ lỗi: ${r.loi}`, r.ok ? "ok" : "error");
      load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusyKv(false);
    }
  };
  const syncNow = async () => {
    setBusy(true);
    try {
      const r = await api.post<NonNullable<EtxStatus["lan_gan_nhat"]>>("/etx/sync-now");
      toast(
        r.ok ? `Đã đồng bộ ${r.tong} nhân sự: tự duyệt ${r.tu_duyet}, khoá ${r.khoa}, mở khoá ${r.mo_khoa}.` : `Đồng bộ lỗi: ${r.loi}`,
        r.ok ? "ok" : "error",
      );
      await load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const khoa = async () => {
    if (!chon.size || !window.confirm(`Khoá ${chon.size} tài khoản ETX báo nghỉ việc?`)) return;
    setBusy(true);
    try {
      const r = await api.post<{ da_khoa: number }>("/etx/khoa-nghi-viec", { emails: [...chon] });
      toast(`Đã khoá ${r.da_khoa} tài khoản.`, "ok");
      setChon(new Set());
      await load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const lr = st?.lan_gan_nhat;
  const nghi = st?.nghi_ma_dang_mo ?? [];
  const daKhoa = st?.khoa_boi_etx ?? [];
  return (
    <Card title="👥 Đồng bộ ETX nhân sự" actions={<Btn size="sm" variant="tint" disabled={busy} onClick={syncNow}>Đồng bộ ngay</Btn>}>
      <p className="text-xs text-[var(--ink-soft)] mb-2">
        Mỗi ngày 1 lần, lấy danh bạ ETX từ linh-kien-app: tài khoản có trên ETX và đang làm việc được tự duyệt, chuyển sang nghỉ
        việc thì tự khoá, đi làm lại thì tự mở. Khu vực của KTV lấy theo danh bạ KTV đồng bộ từ linh-kien-app.
      </p>
      {st && (
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-[var(--surface-2)] p-2"><div className="text-lg font-bold">{st.tk_dang_lam}</div><div className="text-[11px] text-[var(--ink-soft)]">Tài khoản đang làm trên ETX</div></div>
          <button type="button" onClick={() => setXem(xem === "nghi" ? "" : "nghi")} className={`rounded-lg p-2 ${nghi.length ? "bg-[var(--amber-50)] ring-1 ring-[var(--amber-200)]" : "bg-[var(--surface-2)]"}`}>
            <div className="text-lg font-bold">{nghi.length}</div><div className="text-[11px] text-[var(--ink-soft)]">Đang mở nhưng ETX báo nghỉ ▾</div>
          </button>
          <button type="button" onClick={() => setXem(xem === "khoa" ? "" : "khoa")} className="rounded-lg bg-[var(--surface-2)] p-2">
            <div className="text-lg font-bold">{daKhoa.length}</div><div className="text-[11px] text-[var(--ink-soft)]">Đã tự khoá do nghỉ việc ▾</div>
          </button>
        </div>
      )}
      {xem === "nghi" && (
        <div className="mt-2 rounded-lg border border-[var(--line)] p-2 text-xs">
          {nghi.length ? (
            <>
              <div className="max-h-56 overflow-y-auto space-y-1">
                {nghi.map((u) => (
                  <label key={u.email} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      disabled={!!u.la_qtri}
                      checked={chon.has(u.email)}
                      onChange={(e) => {
                        const n = new Set(chon);
                        if (e.target.checked) n.add(u.email);
                        else n.delete(u.email);
                        setChon(n);
                      }}
                    />
                    <span className="font-medium">{u.ten || u.email}</span>
                    <span className="text-[var(--ink-faint)]">{u.email}</span>
                    {!!u.la_qtri && <span className="text-[var(--amber-700)]">(Admin hệ thống — không khoá tự động)</span>}
                  </label>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Btn size="sm" variant="danger" disabled={busy || !chon.size} onClick={khoa}>Khoá {chon.size || ""} tài khoản đã chọn</Btn>
                <span className="text-[var(--ink-faint)]">Lần đồng bộ đầu không tự khoá những người này (có CTV ETX báo nghỉ nhưng vẫn làm).</span>
              </div>
            </>
          ) : (
            <p className="text-[var(--ink-faint)]">Không có.</p>
          )}
        </div>
      )}
      {xem === "khoa" && (
        <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-[var(--line)] p-2 text-xs space-y-1">
          {daKhoa.length ? daKhoa.map((u) => <div key={u.email}><span className="font-medium">{u.ten || u.email}</span> <span className="text-[var(--ink-faint)]">{u.email}</span></div>) : <p className="text-[var(--ink-faint)]">Không có.</p>}
          {daKhoa.length > 0 && <p className="text-[var(--ink-faint)]">Mở lại ở màn Người dùng (bỏ tick "Khoá"), hoặc tự mở khi ETX báo đi làm lại.</p>}
        </div>
      )}
      <p className={`mt-3 text-xs ${lr && !lr.ok ? "text-[var(--red-700)] font-semibold" : "text-[var(--ink-soft)]"}`}>
        {lr
          ? lr.ok
            ? `Lần gần nhất ${lr.luc}: ${lr.tong} nhân sự (${lr.dang_lam} Gmail đang làm, ${lr.nghi_viec} đã nghỉ) — tự duyệt ${lr.tu_duyet}, khoá ${lr.khoa}, mở khoá ${lr.mo_khoa}.${lr.lan_dau ? " (Lần đầu: chỉ lưu danh bạ, không khoá ai.)" : ""}${lr.bo_qua_qtri.length ? ` Bỏ qua Admin hệ thống: ${lr.bo_qua_qtri.join(", ")}.` : ""}${lr.etx_dong_bo_luc ? ` linh-kien-app kéo ETX lúc ${lr.etx_dong_bo_luc}.` : ""}`
            : `Lần gần nhất ${lr.luc}: lỗi — ${lr.loi}`
          : "Chưa chạy lần nào."}
      </p>
      <div className="mt-4 border-t border-[var(--line)] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-[var(--ink)]">🗺 Khu vực phụ trách của nhân sự</div>
            <p className="text-xs text-[var(--ink-soft)]">
              Lấy từ linh-kien-app 1 lần/ngày. Tự suy miền cho tài khoản chưa gán miền tay (khu vực toàn MB → MB, toàn MN → MN, cả 2 → Cả 2).
            </p>
          </div>
          <Btn size="sm" variant="secondary" disabled={busyKv} onClick={syncKv}>{busyKv ? "Đang đồng bộ…" : "Đồng bộ ngay"}</Btn>
        </div>
        {st && (
          <p className="mt-1 text-xs text-[var(--ink-soft)]">
            {st.tk_co_khu_vuc} tài khoản có khu vực · {st.tk_mien_tu_dong} tài khoản đang dùng miền tự suy.
          </p>
        )}
        <p className={`mt-1 text-xs ${kv && !kv.ok ? "text-[var(--red-700)] font-semibold" : "text-[var(--ink-soft)]"}`}>
          {kv
            ? kv.ok
              ? `Lần gần nhất ${kv.luc}: ${kv.tong} lượt gán, ${kv.so_tai_khoan} tài khoản — thêm ${kv.them}, bỏ ${kv.xoa}, cập nhật miền ${kv.mien_cap_nhat}.${kv.bo_qua_chua_co_tk ? ` Bỏ qua ${kv.bo_qua_chua_co_tk} lượt của người chưa có tài khoản bên này.` : ""}${kv.bo_qua_khu_vuc_la ? ` Bỏ qua ${kv.bo_qua_khu_vuc_la} lượt khu vực chưa có.` : ""}`
              : `Lần gần nhất ${kv.luc}: lỗi — ${kv.loi}`
            : "Chưa chạy lần nào."}
        </p>
      </div>
    </Card>
  );
}

// Top linh kien xu ly thanh cong 30 ngay (05/10/2026 muc 7): moi ngay tu tinh 1 lan khi toi khung gio
// cai dat (cron 15 phut kiem tra), dung de xep thu tu danh sach chon linh kien.
function TopLinhKienCard() {
  const toast = useToast();
  const [gio, setGio] = useState<number | null>(null);
  const [last, setLast] = useState<{ so_lk: number; tinh_luc: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () =>
    api
      .get<{ gio: number; last: { so_lk: number; tinh_luc: string } | null }>("/linh-kien/top-settings")
      .then((r) => {
        setGio(r.gio);
        setLast(r.last);
      })
      .catch((e) => toast(errorMessage(e), "error"));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const saveGio = async (v: number) => {
    setGio(v);
    try {
      await api.patch("/linh-kien/top-settings", { gio: v });
      toast("Đã lưu khung giờ.", "ok");
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const tinhNgay = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ so_lk: number; tinh_luc: string }>("/linh-kien/top/tinh-ngay");
      setLast(r);
      refreshLinhKien();
      toast(`Đã tính lại: ${r.so_lk} linh kiện có lượt xử lý thành công trong 30 ngày.`, "ok");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="🔥 Top linh kiện (30 ngày)" actions={<Btn size="sm" variant="tint" disabled={busy} onClick={tinhNgay}>{busy ? "Đang tính…" : "Tính ngay"}</Btn>}>
      <p className="text-xs text-[var(--ink-soft)] mb-2">
        Mỗi ngày hệ thống tự đếm các linh kiện được xử lý thành công (Admin bảo hành đã xác nhận hoàn tất, không tính đơn từ chối) trong 30 ngày gần nhất, rồi đưa các linh kiện này lên đầu danh sách chọn linh kiện.
      </p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-[var(--ink)]">Khung giờ tính hằng ngày:</span>
        <select className="rounded-lg border border-[var(--field-border)] bg-[var(--field-bg)] px-2 py-1.5 text-sm" value={gio ?? ""} onChange={(e) => saveGio(Number(e.target.value))} disabled={gio === null}>
          {Array.from({ length: 24 }, (_, h) => (
            <option key={h} value={h}>
              {String(h).padStart(2, "0")}:00
            </option>
          ))}
        </select>
      </div>
      <p className="mt-3 text-xs text-[var(--ink-soft)]">{last ? `Lần tính gần nhất ${last.tinh_luc}: ${last.so_lk} linh kiện có lượt xử lý thành công.` : "Chưa tính lần nào."}</p>
    </Card>
  );
}

// 11/10/2026: chia 2 mien - tu khoa nhan dien mien tu ma khu vuc KTV + xem truoc + ap dung lai.
function MienCard() {
  const toast = useToast();
  const [tk, setTk] = useState<TuKhoa[]>([]);
  const [kv, setKv] = useState<{ khu_vuc: { ma: string | null; so_ktv: number; so_gan_tam: number; mien: Mien | null }[]; phieu_gui_chua_khai_bao: number } | null>(null);
  const [inp, setInp] = useState<Record<Mien, string>>({ MB: "", MN: "" });
  const [busy, setBusy] = useState(false);
  const load = () => {
    api.get<{ tu_khoa: TuKhoa[] }>("/mien/tu-khoa").then((r) => setTk(r.tu_khoa)).catch(() => undefined);
    api.get<NonNullable<typeof kv>>("/mien/khu-vuc").then(setKv).catch(() => undefined);
  };
  useEffect(load, []);
  const them = async (m: Mien) => {
    if (!inp[m].trim()) return;
    try {
      await api.post("/mien/tu-khoa", { mien: m, tu_khoa: inp[m] });
      setInp({ ...inp, [m]: "" });
      load();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const xoa = async (id: number) => {
    try {
      await api.delete(`/mien/tu-khoa/${id}`);
      load();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const apDungLai = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ so_thung: number; con_lai: number }>("/mien/ap-dung-lai");
      toast(`Đã gán miền cho ${r.so_thung} thùng. Còn ${r.con_lai} thùng chưa xác định được miền.`, "ok");
      load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const chuaKb = (kv?.khu_vuc || []).filter((r) => !r.mien);
  return (
    <Card
      className="md:col-span-2"
      title="🗺 Chia miền (Bắc / Nam)"
      actions={
        <Btn size="sm" disabled={busy || !kv?.phieu_gui_chua_khai_bao} onClick={apDungLai} title="Gán lại miền cho các thùng đang 'Chưa khai báo' theo từ khoá + miền gán tạm của KTV">
          Áp dụng lại cho {kv?.phieu_gui_chua_khai_bao ?? 0} thùng chưa khai báo
        </Btn>
      }
    >
      <p className="text-xs text-[var(--ink-soft)] mb-2">
        Đơn được gán miền theo mã khu vực của KTV tạo thùng: mã chứa từ khoá của đúng 1 miền → miền đó; không xác định được → <b>Chưa khai báo</b> (Kho, Admin BH, NV, Kế toán cả 2 miền đều thấy). Người xử lý gán miền phụ trách ở màn Người dùng.
      </p>
      <div className="grid md:grid-cols-3 gap-3">
        {(["MB", "MN"] as Mien[]).map((m) => (
          <div key={m} className="rounded-lg border border-[var(--line)] p-2">
            <p className="text-sm font-semibold mb-1.5">
              <MienBadge mien={m} /> — từ khoá
            </p>
            <div className="flex flex-wrap gap-1 mb-2">
              {tk
                .filter((x) => x.mien === m)
                .map((x) => (
                  <span key={x.id} className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-xs font-mono">
                    {x.tu_khoa}
                    <button className="text-[var(--red-600)]" title="Xoá" onClick={() => xoa(x.id)}>
                      ✕
                    </button>
                  </span>
                ))}
            </div>
            <div className="flex gap-1.5">
              <Input value={inp[m]} onChange={(e) => setInp({ ...inp, [m]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && them(m)} placeholder="VD: PTDV" />
              <Btn size="sm" onClick={() => them(m)}>
                Thêm
              </Btn>
            </div>
          </div>
        ))}
        <div className="rounded-lg border border-[var(--line)] p-2 max-h-56 overflow-y-auto">
          <p className="text-sm font-semibold mb-1.5">Khu vực → miền</p>
          {(kv?.khu_vuc || []).map((r) => (
            <div key={r.ma ?? "__null"} className="flex items-center justify-between gap-2 text-xs py-0.5">
              <span className="font-mono">{r.ma || "(không có mã)"}</span>
              <span className="flex items-center gap-1.5">
                <span className="text-[var(--ink-faint)]">{r.so_ktv} KTV{r.so_gan_tam ? ` · ${r.so_gan_tam} gán tạm` : ""}</span>
                <MienBadge mien={r.mien} short />
              </span>
            </div>
          ))}
          {chuaKb.length > 0 && <p className="mt-1 text-[11px] text-[var(--amber-700)]">{chuaKb.length} mã khu vực chưa thuộc miền nào.</p>}
        </div>
      </div>
    </Card>
  );
}

function AnhDriveCard() {
  const toast = useToast();
  const [st, setSt] = useState<{ con_lai: number; tren_drive: number; last: { chuyen: number; loi: number; loi_cuoi: string | null; luc: string } | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => api.get<typeof st>("/anh/drive-status").then(setSt).catch(() => undefined);
  useEffect(() => { void load(); }, []);
  const chuyen = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ chuyen: number; loi: number; con_lai: number }>("/anh/chuyen-drive", {});
      toast(`Đã chuyển ${r.chuyen} ảnh${r.loi ? `, ${r.loi} ảnh lỗi` : ""} — còn ${r.con_lai} ảnh trong D1.`, r.loi ? "info" : "ok");
      void load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="🖼 Ảnh lưu trên Google Drive" actions={<Btn size="sm" variant="tint" disabled={busy || !st?.con_lai} onClick={chuyen}>{busy ? "Đang chuyển…" : "Chuyển ngay"}</Btn>}>
      <p className="text-sm text-[var(--ink-soft)]">Mọi ảnh mới được tải lên Google Drive đã kết nối bên app Đặt mua linh kiện; D1 chỉ giữ link. Ảnh cũ còn trong D1 được chuyển dần mỗi 15 phút (25 ảnh / lần).</p>
      {st && (
        <div className="mt-2 text-sm">
          Trên Drive: <b>{st.tren_drive}</b> ảnh · Còn trong D1: <b className={st.con_lai ? "text-[var(--red-700)]" : ""}>{st.con_lai}</b> ảnh
          {st.last && <div className="text-xs text-[var(--ink-faint)] mt-1">Lần gần nhất {st.last.luc}: chuyển {st.last.chuyen}, lỗi {st.last.loi}{st.last.loi_cuoi ? ` (${st.last.loi_cuoi})` : ""}</div>}
        </div>
      )}
    </Card>
  );
}

// 23/11/2026: viec can giai trinh qua han -> App Nhiem vu eOffice (Cong nhiem vu, ma app bao-hanh-quan-tri).
const COT_XEM_GT: CotLoc<{ email: string; so: number; khan: number; mau: string[] }>[] = [
  { key: "nguoi", label: "Người nhận", kieu: "multi", get: (r) => r.email, nhan: (v) => displayName(v) },
  { key: "so", label: "Việc", kieu: "number", get: (r) => r.so },
  { key: "khan", label: "Gấp", kieu: "number", get: (r) => r.khan },
  { key: "mau", label: "Ví dụ", kieu: "text", get: (r) => r.mau.join(" | ") },
];
type CongLast = { ok: boolean; loi?: string; so_nguoi_co_viec?: number; so_viec?: number; viecMoi?: number; khongRo?: number; luc: string };
function CongNhiemVuCard() {
  const toast = useToast();
  const [st, setSt] = useState<{ co_khoa: boolean; last: CongLast | null; xem_truoc?: { email: string; so: number; khan: number; mau: string[] }[] } | null>(null);
  const [busy, setBusy] = useState("");
  const load = (xem = false) => api.get<typeof st>(`/buoc/cong-nhiem-vu${xem ? "?xem_truoc=1" : ""}`).then(setSt).catch(() => undefined);
  useEffect(() => { void load(); }, []);
  // 08/12/2026 (v1.217): loc + sap xep tieu de cot (tai cho) cho bang xem truoc.
  const L = useLocTaiCho(st?.xem_truoc ?? [], COT_XEM_GT);
  const day = async () => {
    setBusy("day");
    try {
      const r = await api.post<CongLast>("/buoc/cong-nhiem-vu/day", {});
      toast(r.ok ? `Đã đẩy ${r.so_viec} việc cho ${r.so_nguoi_co_viec} người lên App Nhiệm vụ.` : `Không đẩy được: ${r.loi}`, r.ok ? "ok" : "error");
      void load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy("");
    }
  };
  const xem = async () => { setBusy("xem"); await load(true); setBusy(""); };
  const l = st?.last;
  return (
    <Card
      title="📲 App Nhiệm vụ eOffice — việc cần giải trình"
      actions={
        <div className="flex gap-2">
          <Btn size="sm" disabled={!!busy} onClick={xem}>{busy === "xem" ? "Đang tính…" : "Xem trước"}</Btn>
          <Btn size="sm" variant="tint" disabled={!!busy || !st?.co_khoa} onClick={day}>{busy === "day" ? "Đang đẩy…" : "Đẩy ngay"}</Btn>
        </div>
      }
    >
      <p className="text-sm text-[var(--ink-soft)]">
        Mỗi 30 phút hệ thống gửi danh sách việc <b>quá SLA bước, chưa ai giải trình</b> sang App Nhiệm vụ (tab Liên kết) cho đúng người phải giải trình: Kho / Admin BH / Kế toán theo miền, NV sửa chữa theo đơn được giao, Giám sát theo khu vực KTV (bước KTV giữ, quá thêm thời gian chuyển GS). Giải trình xong thì việc tự gỡ.
      </p>
      {st && !st.co_khoa && <div className="mt-2 text-sm text-[var(--red-700)]">Chưa nạp khoá Cổng nhiệm vụ (secret TASK_FEED_KEY) — chưa gửi được.</div>}
      {l && (
        <div className="mt-2 text-xs text-[var(--ink-faint)]">
          Lần gần nhất {l.luc}: {l.ok ? `${l.so_viec} việc / ${l.so_nguoi_co_viec} người, ${l.viecMoi ?? 0} việc mới được báo${l.khongRo ? `, ${l.khongRo} người không tra ra trên eOffice` : ""}` : `lỗi ${l.loi}`}
        </div>
      )}
      {st?.xem_truoc && <DongLoc L={L} donVi="người" className="mt-2" />}
      {st?.xem_truoc && (
        <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-[var(--line)]">
          <table className="tbl w-full">
            <thead><tr><ThLoc L={L} k="nguoi" className="text-left" /><ThLoc L={L} k="so" /><ThLoc L={L} k="khan" /><ThLoc L={L} k="mau" className="text-left" /></tr></thead>
            <tbody>
              {L.rows.map((r) => (
                <tr key={r.email}>
                  <td><UserName email={r.email} /></td>
                  <td className="text-center">{r.so}</td>
                  <td className="text-center">{r.khan || ""}</td>
                  <td className="max-w-[420px] truncate" title={r.mau.join(" | ")}>{r.mau[0]}</td>
                </tr>
              ))}
              {!st.xem_truoc.length && <tr><td colSpan={4} className="text-center text-sm">Không có việc cần giải trình.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// 15/11/2026 (doi tac: quan tri theo buoc): SLA rieng tung buoc + so gio chuyen Giam sat giai trinh thay KTV.
// v1.200 (04/12/2026 - "SLA từ tháng 12 sửa lại theo từng mốc. tính theo giờ làm việc (8h làm việc - cảnh báo 2h cuối) - các mốc này có thể
// settings"): SLA tinh bang GIO LAM VIEC + moc canh bao "sap het han" tung buoc + khung gio lam viec trong tuan.
const THU = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const phut = (v: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};
// Moi ngay toi da 2 ca: "08:00-12:00, 13:00-17:00"; de trong = nghi.
const khungText = (ca: [number, number][]) => ca.map(([a, b]) => `${hhmm(a)}-${hhmm(b)}`).join(", ");
function docKhung(t: string): [number, number][] | null {
  if (!t.trim()) return [];
  const out: [number, number][] = [];
  for (const p of t.split(",")) {
    const [a, b] = p.split("-").map(phut);
    if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return null;
    out.push([a, b]);
  }
  return out;
}

function BuocSlaCard() {
  const toast = useToast();
  const { buoc, lenGs } = useBuoc();
  const [sla, setSla] = useState<Record<string, string>>({});
  const [canh, setCanh] = useState<Record<string, string>>({});
  const [khung, setKhung] = useState<string[]>([]);
  const [gs, setGs] = useState("");
  const [tuHuy, setTuHuy] = useState("");
  const [tuDong, setTuDong] = useState("");
  const [tuDongKhongLk, setTuDongKhongLk] = useState("");
  const [tuDongDaNhan, setTuDongDaNhan] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.get<{ tu_huy_ngay?: number; tu_dong_ca_ngay?: number; tu_dong_khong_lk_ngay?: number; tu_dong_da_nhan_ngay?: number }>("/buoc").then((r) => {
      setTuHuy(String(r.tu_huy_ngay ?? 10));
      setTuDong(String(r.tu_dong_ca_ngay ?? 30));
      setTuDongKhongLk(String(r.tu_dong_khong_lk_ngay ?? 7));
      setTuDongDaNhan(String(r.tu_dong_da_nhan_ngay ?? 1));
    }).catch(() => undefined);
  }, []);
  useEffect(() => {
    setSla(Object.fromEntries(buoc.map((b) => [b.gd, String(b.sla)])));
    setCanh(Object.fromEntries(buoc.map((b) => [b.gd, b.canh != null ? String(b.canh) : ""])));
    setKhung(khungGio().map(khungText));
    setGs(String(lenGs));
  }, [buoc, lenGs]);
  const gioTuan = khung.reduce((t, x) => t + (docKhung(x) ?? []).reduce((s, [a, b]) => s + (b - a) / 60, 0), 0);
  const luu = async () => {
    const kg = khung.map(docKhung);
    const sai = kg.findIndex((x) => !x);
    if (sai >= 0) {
      toast(`${THU[sai]}: khung giờ chưa đúng dạng "08:00-12:00, 13:00-17:00".`, "error");
      return;
    }
    setBusy(true);
    try {
      await api.put("/buoc/cau-hinh", {
        sla: Object.fromEntries(Object.entries(sla).map(([k, v]) => [k, Number(v)])),
        canh: Object.fromEntries(Object.entries(canh).map(([k, v]) => [k, v.trim() ? Number(v) : null])),
        len_gs: Number(gs),
        khung_gio: kg,
        ...(tuHuy.trim() ? { tu_huy_ngay: Number(tuHuy) } : {}),
        ...(tuDong.trim() ? { tu_dong_ca_ngay: Number(tuDong) } : {}),
        ...(tuDongKhongLk.trim() ? { tu_dong_khong_lk_ngay: Number(tuDongKhongLk) } : {}),
        ...(tuDongDaNhan.trim() ? { tu_dong_da_nhan_ngay: Number(tuDongDaNhan) } : {}),
      });
      await loadBuoc(true);
      toast("Đã lưu SLA từng bước.", "ok");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="🧭 SLA từng bước (giờ làm việc)" actions={<Btn size="sm" variant="tint" disabled={busy} onClick={luu}>{busy ? "Đang lưu…" : "Lưu"}</Btn>}>
      <div className="space-y-1">
        <p className="mb-2 text-xs text-[var(--ink-soft)]">
          Từ 12/2026 SLA chỉ đếm <b>giờ làm việc</b> theo khung giờ bên dưới (1 ngày = {NGAY_LV} giờ). <b>Cảnh báo</b> = đã dùng bao nhiêu giờ thì hiện
          “sắp hết hạn” (vàng) — để trống = 2 giờ cuối. Quá SLA = đỏ, bắt ghi lý do chậm / giải trình.
        </p>
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
          <span className="w-8" />
          <span className="flex-1">Bước</span>
          <span className="w-20 text-right">SLA (giờ)</span>
          <span className="w-20 text-right">Cảnh báo</span>
        </div>
        {buoc.filter((b) => !b.ket_thuc).map((b) => (
          <div key={b.gd} className="flex items-center gap-2 text-sm">
            <span className="w-8 text-xs font-bold text-[var(--ink-soft)]">{b.so}</span>
            <span className="min-w-0 flex-1 truncate" title={b.viec}>{b.ten} <span className="text-xs text-[var(--ink-soft)]">· {CHU_BUOC_LABEL[b.chu]}{b.giai_trinh === "ktv" ? " · KTV giải trình" : b.giai_trinh === "khong" ? " · tự xử lý" : ""}</span></span>
            <Input type="number" min={1} max={720} value={sla[b.gd] ?? ""} onChange={(e) => setSla((m) => ({ ...m, [b.gd]: e.target.value }))} className="!w-20 !py-1 text-right" title={`Mặc định ${b.sla_mac_dinh} giờ làm việc`} />
            <Input type="number" min={0.5} step={0.5} value={canh[b.gd] ?? ""} placeholder={String(b.canh_mac_dinh)} onChange={(e) => setCanh((m) => ({ ...m, [b.gd]: e.target.value }))} className="!w-20 !py-1 text-right" title="Đã dùng bao nhiêu giờ làm việc thì cảnh báo sắp hết hạn (để trống = 2 giờ cuối)" />
          </div>
        ))}
        <div className="mt-2 flex items-center gap-2 border-t border-[var(--line)] pt-2 text-sm">
          <span className="flex-1">Bước của KTV quá SLA thêm bao nhiêu giờ làm việc mà KTV chưa giải trình thì chuyển <b>Giám sát (TNGS)</b> giải trình</span>
          <Input type="number" min={0} max={720} value={gs} onChange={(e) => setGs(e.target.value)} className="!w-20 !py-1 text-right" />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="flex-1">Thùng KTV đã gửi quá bao nhiêu <b>ngày lịch</b> mà Kho chưa tiếp nhận thì <b>tự huỷ</b> (lý do “Không có hàng về kho”, KTV gửi lại được). 0 = tắt</span>
          <Input type="number" min={0} max={365} value={tuHuy} onChange={(e) => setTuHuy(e.target.value)} className="!w-20 !py-1 text-right" />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="flex-1">Đơn chờ NV sửa chữa <b>không đặt linh kiện</b> nào, quá bao nhiêu <b>ngày lịch</b> từ lúc giao NV mà NV chưa nộp kết quả thì <b>tự đóng</b> (“Đã bàn giao máy — kết thúc luôn”). 0 = tắt</span>
          <Input type="number" min={0} max={365} value={tuDongKhongLk} onChange={(e) => setTuDongKhongLk(e.target.value)} className="!w-20 !py-1 text-right" />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="flex-1">Đơn chờ NV sửa chữa có linh kiện đặt sửa <b>đều đã nhận hàng</b>, quá bao nhiêu <b>ngày lịch</b> từ lần nhận cuối mà NV chưa nộp kết quả thì <b>tự đóng</b>. 0 = tắt</span>
          <Input type="number" min={0} max={365} value={tuDongDaNhan} onChange={(e) => setTuDongDaNhan(e.target.value)} className="!w-20 !py-1 text-right" />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="flex-1">Đơn chờ NV sửa chữa đã <b>đủ linh kiện</b> (kể cả Kho đã gửi mà NV chưa bấm “Đã nhận” — hệ thống tự xác nhận) quá bao nhiêu <b>ngày lịch</b> thì <b>tự đóng</b>. 0 = tắt</span>
          <Input type="number" min={0} max={365} value={tuDong} onChange={(e) => setTuDong(e.target.value)} className="!w-20 !py-1 text-right" />
        </div>
        <div className="mt-3 border-t border-[var(--line)] pt-2">
          <div className="mb-1 flex items-center justify-between text-sm font-semibold">
            <span>🕗 Khung giờ làm việc</span>
            <span className="text-xs font-normal text-[var(--ink-soft)]">{Math.round(gioTuan * 10) / 10} giờ / tuần</span>
          </div>
          <p className="mb-1 text-xs text-[var(--ink-soft)]">Ghi dạng <b>08:00-12:00, 13:00-17:00</b>; để trống = ngày nghỉ. Ngoài các ca này đồng hồ SLA đứng yên.</p>
          {THU.map((t, i) => ({ t, i })).slice(1).concat([{ t: THU[0], i: 0 }]).map(({ t, i }) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="w-20">{t}</span>
              <Input value={khung[i] ?? ""} placeholder="Nghỉ" onChange={(e) => setKhung((k) => k.map((x, j) => (j === i ? e.target.value : x)))} className="!py-1 flex-1" />
            </div>
          ))}
          <div className="mt-1 text-right">
            <Btn size="sm" variant="ghost" onClick={() => setKhung(KHUNG_GIO_MAC_DINH.map(khungText))}>↺ Khung mặc định</Btn>
          </div>
        </div>
      </div>
    </Card>
  );
}

// v1.253 (29/12/2026 - "Quản trị => Cài đặt hệ thống => chia thành các tab"): 11 the chia 5 tab chu tren thanh tren (?muc=).
export const CAI_DAT_MUC = [
  { k: "sla", l: "SLA từng bước" },
  { k: "mien", l: "Chia miền" },
  { k: "ly_do", l: "Lý do chậm / huỷ" },
  { k: "ket_noi", l: "Kết nối app" },
  { k: "dong_bo", l: "Đồng bộ dữ liệu" },
];
const THE_THEO_MUC: Record<string, () => React.ReactNode> = {
  sla: () => <BuocSlaCard />,
  mien: () => <MienCard />,
  ly_do: () => (
    <>
      <SettingListCard title="⏱ Lý do chậm (gắn bên chịu trách nhiệm)" path="/settings/ly-do-cham" coBen />
      <SettingListCard title="🚫 Lý do huỷ" path="/settings/ly-do-tu-choi" />
    </>
  ),
  ket_noi: () => (
    <>
      <ScKhoKeoCard />
      <ScKhoCard />
      <CongNhiemVuCard />
    </>
  ),
  dong_bo: () => (
    <>
      <OdooSyncCard />
      <EtxSyncCard />
      <AnhDriveCard />
      <TopLinhKienCard />
    </>
  ),
};

export function QtriCaiDatScreen() {
  const { query } = useRoute();
  const muc = mucDangMo(CAI_DAT_MUC, query)!;
  // Tab da mo thi giu lai (chi an) -> doi tab khong mat noi dung dang go chua bam Luu; tab chua mo thi chua tai du lieu.
  const [daMo, setDaMo] = useState<string[]>([muc]);
  useEffect(() => setDaMo((ds) => (ds.includes(muc) ? ds : [...ds, muc])), [muc]);
  return (
    <>
      {CAI_DAT_MUC.filter((m) => m.k === muc || daMo.includes(m.k)).map((m) => (
        <div key={m.k} hidden={m.k !== muc}>
          <div className={`grid items-start gap-3 [&>.shadow-card]:p-4 ${m.k === "sla" || m.k === "mien" ? "max-w-4xl" : "md:grid-cols-2"}`}>{THE_THEO_MUC[m.k]()}</div>
        </div>
      ))}
    </>
  );
}
