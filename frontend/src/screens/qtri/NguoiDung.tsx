import { useEffect, useMemo, useState } from "react";
import { useIsMobile } from "../../hooks/useIsMobile";
import { api, errorMessage } from "../../lib/api";
import { useToast } from "../../ui/Toast";
import { usePagedApi } from "../../hooks/usePagedApi";
import { Card, Btn, Badge, Spinner, Select } from "../../ui/primitives";
import { Pagination } from "../../ui/Pagination";
import { Modal } from "../../ui/Modal";
import { Field, Input } from "../../ui/primitives";
import type { AppUser } from "../../lib/types";
import { MIEN_USER_OPTIONS } from "../../lib/mien";
import { DoiTacTraXacBtn } from "./DoiTac";
import { ThanhViec } from "../../components/ThanhViec";
import { useTimTren } from "../../ui/TimTren";
import { ChonNhieuLoc } from "../../ui/ChonNhieuLoc";
import { ColHeader, colActive, type FilterCol } from "../../ui/ColumnFilter";
import type { ListFilters } from "../../ui/FilterBar";

const ROLE_FLAGS: Array<{ flag: keyof AppUser; label: string }> = [
  { flag: "la_ktv_dvbh", label: "KTV" },
  { flag: "la_ve_tinh", label: "Vệ tinh" },
  { flag: "la_kho", label: "Kho" },
  { flag: "la_admin_bh", label: "Admin BH" },
  { flag: "la_nv_sua_chua", label: "NV sửa chữa" },
  { flag: "la_ql_nv", label: "QL NV sửa chữa" },
  { flag: "la_ke_toan", label: "Kế toán" },
  { flag: "la_giam_sat", label: "Giám sát" },
  { flag: "la_view", label: "View" },
  { flag: "la_tra_xac", label: "Trả xác" },
  { flag: "la_qtri", label: "Admin hệ thống" },
];

// Man "Nguoi dung" (qtri).
// Phat hien 13 vong ra soat UX: (1) them o tim (server ?q=); (2) gom cac thay doi co vai tro roi
// LUU 1 LAN thay vi moi tick = 1 request + reload ca bang (nhap nhay); (3) nut "Xoa" chuyen sang
// bien the im (ghost) thay vi do choi loi.

type PendingFlags = Record<string, Partial<Record<keyof AppUser, boolean>>>;

export function QtriNguoiDungScreen({ currentEmail }: { currentEmail: string }) {
  const isMobile = useIsMobile();
  const toast = useToast();
  const [qInput, setQInput] = useState("");
  const timTren = useTimTren(qInput, setQInput, "Tìm người dùng theo email / tên…");
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(qInput), 300);
    return () => clearTimeout(t);
  }, [qInput]);
  const [loc, setLoc] = useState<UserLoc>(LOC_RONG);
  // 08/12/2026 (v1.217): sap xep tren tieu de cot -> gui server (?sort=&dir=, bang phan trang server).
  const [sortSt, setSortSt] = useState<{ k: string; d: "asc" | "desc" }>({ k: "", d: "asc" });
  const qs = useMemo(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    for (const [k, v] of Object.entries(loc)) if (v) p.set(k, v);
    if (sortSt.k) {
      p.set("sort", sortSt.k);
      p.set("dir", sortSt.d);
    }
    const str = p.toString();
    return str ? `?${str}` : "";
  }, [q, loc, sortSt]);
  const soLoc = Object.values(loc).filter(Boolean).length;
  // 08/12/2026 (v1.217): tieu de cot loc kieu Excel noi THANG vao bo loc server san co (cung state `loc` voi thanh loc tren): Người dùng = o tim,
  // Duyệt / Miền = chon nhieu, Khoá = 1 gia tri, moi cot vai tro = "có vai trò này" (cac cot vai tro gop thanh ?vai_tro=a,b - khop 1 trong cac vai tro).
  const vaiTroDs = loc.vai_tro.split(",").filter(Boolean);
  const fltUser: ListFilters = {
    q: "",
    setQ: () => {},
    qInput: "",
    values: { ...loc, ten: qInput, ...Object.fromEntries(ROLE_FLAGS.map((r) => [`vt_${String(r.flag)}`, vaiTroDs.includes(String(r.flag)) ? "1" : ""])) },
    set: (k, v) => {
      if (k === "ten") return setQInput(v);
      if (k.startsWith("vt_")) {
        const f = k.slice(3);
        return setLoc((s) => {
          const ds = s.vai_tro.split(",").filter((x) => x && x !== f);
          return { ...s, vai_tro: (v ? [...ds, f] : ds).join(",") };
        });
      }
      setLoc((s) => ({ ...s, [k]: v }));
    },
    setMany: (v) => Object.entries(v).forEach(([k, x]) => fltUser.set(k, x)),
    clear: () => {
      setLoc(LOC_RONG);
      setQInput("");
      setSortSt({ k: "", d: "asc" });
    },
    active: soLoc + (qInput ? 1 : 0),
    query: "",
    loc: {},
    reloadLoc: () => {},
    sort: sortSt.k,
    dir: sortSt.d,
    setSort: (k, dir) =>
      setSortSt((s) => {
        if (dir === "") return { k: "", d: "asc" };
        if (dir) return { k, d: dir };
        if (s.k !== k) return { k, d: "asc" };
        return s.d === "asc" ? { k, d: "desc" } : { k: "", d: "asc" };
      }),
  };
  const thUser = (col: FilterCol, className: string, label?: string) => (
    <th key={col.key} className={`${className} ${col.filter && colActive(fltUser, col.filter) ? "act" : ""}`}>
      <ColHeader col={col} flt={fltUser}>{label}</ColHeader>
    </th>
  );
  const { items: users, total, page, pageCount, setPage, loading, reload } = usePagedApi<AppUser>(`/users${qs}`, "users");
  const [addOpen, setAddOpen] = useState(false);
  const [pending, setPending] = useState<PendingFlags>({});
  const [saving, setSaving] = useState(false);

  // Doi trang/tim -> bo cac thay doi chua luu (tranh luu nham cho user khong con hien).
  useEffect(() => {
    setPending({});
  }, [qs, page]);

  const pendingCount = useMemo(() => Object.values(pending).reduce((s, m) => s + Object.keys(m).length, 0), [pending]);

  const effFlag = (email: string, flag: keyof AppUser, row: AppUser): boolean => {
    const p = pending[email]?.[flag];
    return p === undefined ? !!row[flag] : p;
  };

  const toggleFlag = (email: string, flag: keyof AppUser, row: AppUser) => {
    setPending((prev) => {
      const cur = { ...(prev[email] || {}) };
      const next = !effFlag(email, flag, row);
      if (next === !!row[flag]) delete cur[flag];
      else cur[flag] = next;
      const out = { ...prev, [email]: cur };
      if (Object.keys(cur).length === 0) delete out[email];
      return out;
    });
  };

  const savePending = async () => {
    setSaving(true);
    try {
      for (const [email, flags] of Object.entries(pending)) {
        for (const [flag, value] of Object.entries(flags)) {
          await api.patch(`/users/${encodeURIComponent(email)}`, { flag, value });
        }
      }
      toast(`Đã lưu ${pendingCount} thay đổi vai trò.`, "ok");
      setPending({});
      reload();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  };

  const setTrangThai = async (email: string, v: string) => {
    try {
      await api.patch(`/users/${encodeURIComponent(email)}`, { trang_thai_duyet: v });
      reload();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const setMien = async (email: string, v: string) => {
    try {
      await api.patch(`/users/${encodeURIComponent(email)}`, { mien: v || null });
      reload();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  // 13/11/2026: Admin khai bao ten hien thi cho tai khoan khong co tren danh ba KTV / ETX (co ten ma CRM / ETX thi ten do uu tien).
  const suaTen = async (u: AppUser) => {
    if (u.ten_ktv) {
      toast("Tài khoản có trên danh bạ KTV — tên lấy theo mã CRM, sửa ở app Đặt mua linh kiện.", "error");
      return;
    }
    const ten = window.prompt(`Tên hiển thị cho ${u.email}
(Tài khoản có trên ETX nhân sự thì lần đồng bộ sau sẽ lấy tên ETX.)`, u.ten || "");
    if (ten === null) return;
    try {
      await api.patch(`/users/${encodeURIComponent(u.email)}`, { ten });
      toast("Đã lưu tên hiển thị.", "ok");
      reload();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const toggleKhoa = async (email: string, v: boolean) => {
    try {
      await api.patch(`/users/${encodeURIComponent(email)}`, { bi_khoa: v });
      reload();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const xoa = async (email: string) => {
    if (!confirm(`Xoá tài khoản ${email}?`)) return;
    try {
      await api.delete(`/users/${encodeURIComponent(email)}`);
      toast("Đã xoá.", "ok");
      reload();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };

  return (
    <Card className="p-3">
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--ink)]">👥 Người dùng ({total})</h3>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
          {!timTren && <Input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Tìm theo email / tên…" className="sm:!w-56" />}

        </div>
      </div>

      <UserFilterBar value={loc} onChange={setLoc} soLoc={soLoc} />

      {loading && users.length === 0 && <Spinner />}
      {!loading && users.length === 0 && (
        <p className="py-6 text-center text-sm text-[var(--ink-faint)]">{soLoc || q ? "Không có người dùng nào khớp bộ lọc." : "Chưa có người dùng."}</p>
      )}

      {/* v1.206: Them nguoi dung / Luu thay doi vai tro -> thanh viec day co dinh */}
      <ThanhViec
        buoc={pendingCount > 0 ? `${pendingCount} thay đổi chưa lưu` : "Người dùng"}
        vaiTro="Quản trị"
        buocXanh={pendingCount > 0}
        moTa={pendingCount > 0 ? `${pendingCount} thay đổi vai trò chưa lưu — bấm Lưu để áp dụng` : "Gán vai trò, miền, duyệt tài khoản"}
        chinh={pendingCount > 0 ? { label: "Lưu thay đổi", onClick: savePending, tat: saving } : { label: "+ Thêm người dùng", onClick: () => setAddOpen(true) }}
        phu={pendingCount > 0 ? [{ label: "Huỷ thay đổi", onClick: () => !saving && setPending({}), nguyHiem: true }, { label: "+ Thêm người dùng", onClick: () => setAddOpen(true) }] : []}
      />

      {isMobile ? (
        // Mobile (DESIGN_SYSTEM.md §6.5): ma tran 12 cot checkbox -> moi nguoi dung 1 the, co vai tro
        // xep luoi 2 cot (o cham lon), dung chung handler voi bang desktop (gom thay doi -> Luu 1 lan).
        <div className="space-y-2.5">
          {users.map((u) => {
            const rowDirty = !!pending[u.email] && Object.keys(pending[u.email]).length > 0;
            return (
              <div key={u.email} className={`rounded-xl border p-3.5 shadow-card ${rowDirty ? "border-[var(--brand-300)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-[var(--surface)]"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--ink)] truncate">
                      {u.ten_ktv || u.ten || "—"}
                      {!u.ten_ktv && (
                        <button type="button" onClick={() => suaTen(u)} className="ml-1 text-xs text-[var(--link)]" title="Khai báo tên hiển thị">
                          ✎
                        </button>
                      )}
                      {u.email === currentEmail && <span className="ml-1.5 text-xs text-[var(--ink-faint)]">(bạn)</span>}
                      <EtxTag u={u} />
                    </p>
                    <p className="text-xs text-[var(--ink-soft)] font-mono truncate">{u.email}</p>
                  </div>
                  {u.email !== currentEmail && (
                    <Btn variant="ghost" size="sm" onClick={() => xoa(u.email)} className="!text-[var(--red-600)] hover:!bg-[var(--red-50)] shrink-0">
                      ✕ Xoá
                    </Btn>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Select value={u.trang_thai_duyet} onChange={(e) => setTrangThai(u.email, e.target.value)}>
                    <option value="Cho duyet">Chờ duyệt</option>
                    <option value="Da duyet">Đã duyệt</option>
                    <option value="Tu choi">Từ chối</option>
                  </Select>
                  <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 text-sm">
                    <input type="checkbox" className="w-5 h-5" disabled={u.email === currentEmail} checked={u.bi_khoa} onChange={(e) => toggleKhoa(u.email, e.target.checked)} />
                    Khoá tài khoản
                  </label>
                  <Select value={u.mien || ""} onChange={(e) => setMien(u.email, e.target.value)} className="col-span-2">
                    {MIEN_USER_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        Miền: {o.label}
                      </option>
                    ))}
                  </Select>
                </div>
                {u.la_tra_xac && (
                  <div className="mt-2 text-sm">
                    Đối tác trả xác: <DoiTacTraXacBtn email={u.email} ids={u.doi_tac_ids ?? []} onDone={reload} />
                  </div>
                )}
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {ROLE_FLAGS.map((r) => (
                    <label key={r.flag} className="flex items-center gap-2 rounded-lg bg-[var(--surface-2)] px-2.5 py-2 text-sm text-[var(--ink-body)]">
                      <input
                        type="checkbox"
                        className="w-5 h-5"
                        checked={effFlag(u.email, r.flag, u)}
                        disabled={u.email === currentEmail && r.flag === "la_qtri"}
                        onChange={() => toggleFlag(u.email, r.flag, u)}
                      />
                      <span className="truncate">{r.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
          <table className="tbl w-full whitespace-nowrap">
            <thead>
              <tr className="bg-[var(--surface-2)] border-b border-[var(--line)]">
                {thUser(COL_USER.ten, "text-left text-xs font-semibold text-[var(--ink-soft)]")}
                {thUser(COL_USER.trang_thai, "text-left text-xs font-semibold text-[var(--ink-soft)]")}
                {thUser(COL_USER.mien, "text-left text-xs font-semibold text-[var(--ink-soft)]")}
                {thUser(COL_USER.khoa, "text-left text-xs font-semibold text-[var(--ink-soft)]")}
                {ROLE_FLAGS.map((r) =>
                  thUser(
                    { key: `vt_${String(r.flag)}`, label: r.label, filter: { type: "single", def: { key: `vt_${String(r.flag)}`, label: r.label, static: [{ value: "1", label: `Có vai trò ${r.label}` }] } } },
                    "text-center text-xs font-semibold text-[var(--ink-soft)]",
                  ),
                )}
                <th className="text-left text-xs font-semibold text-[var(--ink-soft)]">Đối tác trả xác</th>
                <th className="" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const rowDirty = !!pending[u.email] && Object.keys(pending[u.email]).length > 0;
                return (
                  <tr key={u.email} className={`border-b border-[var(--line)] last:border-0 ${rowDirty ? "bg-[var(--accent-soft)]" : ""}`}>
                    <td className="">
                      <span className="font-medium text-[var(--ink)]">{u.ten_ktv || u.ten || "—"}</span>
                      {!u.ten_ktv && (
                        <button type="button" onClick={() => suaTen(u)} className="ml-1 text-xs text-[var(--link)] font-semibold" title="Khai báo tên hiển thị">
                          ✎ tên
                        </button>
                      )}
                      {u.email === currentEmail && <span className="ml-1 text-[11px] text-[var(--ink-faint)]">(bạn)</span>}
                      <span className="ml-1.5 text-xs text-[var(--ink-soft)] font-mono">{u.email}</span>
                      <EtxTag u={u} />
                    </td>
                    <td className="">
                      <Select value={u.trang_thai_duyet} onChange={(e) => setTrangThai(u.email, e.target.value)} className="!py-1 !text-xs min-w-[108px]">
                        <option value="Cho duyet">Chờ duyệt</option>
                        <option value="Da duyet">Đã duyệt</option>
                        <option value="Tu choi">Từ chối</option>
                      </Select>
                    </td>
                    <td className="">
                      <Select value={u.mien || ""} onChange={(e) => setMien(u.email, e.target.value)} className="!py-1 !text-xs min-w-[168px]" title="Miền phụ trách (Kho / Admin BH / NV / Kế toán)">
                        {MIEN_USER_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="text-center">
                      {u.email === currentEmail ? (
                        <Badge tone="gray">—</Badge>
                      ) : (
                        <input type="checkbox" checked={u.bi_khoa} onChange={(e) => toggleKhoa(u.email, e.target.checked)} />
                      )}
                    </td>
                    {ROLE_FLAGS.map((r) => (
                      <td key={r.flag} className="text-center">
                        <input
                          type="checkbox"
                          checked={effFlag(u.email, r.flag, u)}
                          disabled={u.email === currentEmail && r.flag === "la_qtri"}
                          onChange={() => toggleFlag(u.email, r.flag, u)}
                        />
                      </td>
                    ))}
                    <td className="">{u.la_tra_xac ? <DoiTacTraXacBtn email={u.email} ids={u.doi_tac_ids ?? []} onDone={reload} /> : null}</td>
                    <td className="text-right">
                      {u.email !== currentEmail && (
                        <Btn variant="ghost" onClick={() => xoa(u.email)} className="!text-[var(--red-600)] !px-2">
                          Xoá
                        </Btn>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pageCount={pageCount} total={total} onChange={setPage} />
      {addOpen && <AddUserModal onClose={() => setAddOpen(false)} onDone={() => { setAddOpen(false); reload(); }} />}
    </Card>
  );
}

function AddUserModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [ten, setTen] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await api.post("/users", { email, ten });
      toast("Đã thêm người dùng.", "ok");
      onDone();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Thêm người dùng"
      onClose={onClose}
      maxWidthClass="max-w-sm"
      footerActions={
        <>
          <Btn onClick={onClose}>Huỷ</Btn>
          <Btn variant="primary" disabled={!email.trim() || busy} onClick={submit}>
            Thêm
          </Btn>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Email" required>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Tên hiển thị">
          <Input value={ten} onChange={(e) => setTen(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

// 16/10/2026: nhan trang thai ETX nhan su (lib/etxSync.ts backend).
function EtxTag({ u }: { u: AppUser }) {
  if (u.etx_trang_thai === "on") return <span className="ml-1.5 rounded px-1 text-[11px] font-semibold bg-[var(--green-50)] text-[var(--green-700)]" title="Đang làm việc trên ETX nhân sự">ETX</span>;
  if (u.etx_trang_thai === "off")
    return (
      <span className="ml-1.5 rounded px-1 text-[11px] font-semibold bg-[var(--red-50)] text-[var(--red-700)]" title={u.khoa_boi_etx ? "Tự khoá vì ETX báo nghỉ việc" : "ETX báo đã nghỉ việc"}>
        ETX nghỉ{u.khoa_boi_etx ? " · tự khoá" : ""}
      </span>
    );
  return null;
}

// 16/10/2026: bo loc danh sach nhan su (yeu cau "them cac cong cu filter o danh sach nhan su") - loc o server (GET /users).
const COL_USER: Record<"ten" | "trang_thai" | "mien" | "khoa", FilterCol> = {
  ten: { key: "ten", label: "Người dùng", filter: { type: "text", key: "ten", placeholder: "Email / tên / mã KTV…" }, sortKey: "ten" },
  trang_thai: { key: "trang_thai", label: "Duyệt", filter: { type: "multi", def: { key: "trang_thai", label: "Duyệt", static: [{ value: "Cho duyet", label: "Chờ duyệt" }, { value: "Da duyet", label: "Đã duyệt" }, { value: "Tu choi", label: "Từ chối" }] } }, sortKey: "trang_thai" },
  mien: { key: "mien", label: "Miền", filter: { type: "multi", def: { key: "mien", label: "Miền", static: [{ value: "MB", label: "Miền Bắc" }, { value: "MN", label: "Miền Nam" }, { value: "ALL", label: "Cả 2 miền" }, { value: "none", label: "(Chưa gán)" }] } }, sortKey: "mien" },
  khoa: { key: "khoa", label: "Khoá", filter: { type: "single", def: { key: "khoa", label: "Khoá", static: [{ value: "0", label: "Đang hoạt động" }, { value: "1", label: "Đã khoá" }, { value: "etx", label: "Tự khoá do nghỉ việc (ETX)" }] } }, sortKey: "khoa" },
};

interface UserLoc {
  trang_thai: string;
  khoa: string;
  vai_tro: string;
  mien: string;
  etx: string;
}
const LOC_RONG: UserLoc = { trang_thai: "", khoa: "", vai_tro: "", mien: "", etx: "" };

function UserFilterBar({ value, onChange, soLoc }: { value: UserLoc; onChange: (v: UserLoc) => void; soLoc: number }) {
  const set = (k: keyof UserLoc, v: string) => onChange({ ...value, [k]: v });
  const cell = "flex flex-col md:flex-row md:items-center gap-1 md:gap-1.5 min-w-0 [&>*:last-child]:flex-1 [&>*:last-child]:min-w-0";
  const lab = "shrink-0 text-[11px] font-semibold text-[var(--ink-soft)] whitespace-nowrap";
  // 31/10/2026: dien thoai - 5 o loc thu vao nut "Lọc".
  const [mo, setMo] = useState(false);
  return (
    <div className="fbar rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-2 py-1.5 mb-2">
      <button type="button" className="md:hidden rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-body)]" onClick={() => setMo((v) => !v)}>
        ⚙ Lọc{soLoc > 0 ? ` (${soLoc})` : ""} {mo ? "▴" : "▾"}
      </button>
      <div className={`${mo ? "grid mt-1.5" : "hidden"} md:grid md:mt-0 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-x-3 gap-y-1.5 items-center`}>
        <div className={cell}>
          <span className={lab}>Duyệt</span>
          {/* v1.208: chon NHIEU (backend GET /users nhan "a,b") */}
          <ChonNhieuLoc value={value.trang_thai} onChange={(v) => set("trang_thai", v)} title="Duyệt" options={[{ value: "Cho duyet", label: "Chờ duyệt" }, { value: "Da duyet", label: "Đã duyệt" }, { value: "Tu choi", label: "Từ chối" }]} />
        </div>
        <div className={cell}>
          <span className={lab}>Khoá</span>
          <Select value={value.khoa} onChange={(e) => set("khoa", e.target.value)}>
            <option value="">Tất cả</option>
            <option value="0">Đang hoạt động</option>
            <option value="1">Đã khoá</option>
            <option value="etx">Tự khoá do nghỉ việc (ETX)</option>
          </Select>
        </div>
        <div className={cell}>
          <span className={lab}>Vai trò</span>
          <ChonNhieuLoc value={value.vai_tro} onChange={(v) => set("vai_tro", v)} title="Vai trò" options={[...ROLE_FLAGS.map((r) => ({ value: String(r.flag), label: r.label })), { value: "none", label: "(Chưa có vai trò)" }]} />
        </div>
        <div className={cell}>
          <span className={lab}>Miền</span>
          <ChonNhieuLoc value={value.mien} onChange={(v) => set("mien", v)} title="Miền" options={[{ value: "MB", label: "Miền Bắc" }, { value: "MN", label: "Miền Nam" }, { value: "ALL", label: "Cả 2 miền" }, { value: "none", label: "(Chưa gán)" }]} />
        </div>
        <div className={cell}>
          <span className={lab}>ETX</span>
          <Select value={value.etx} onChange={(e) => set("etx", e.target.value)}>
            <option value="">Tất cả</option>
            <option value="on">Đang làm</option>
            <option value="off">Đã nghỉ</option>
            <option value="off_mo">Đã nghỉ nhưng chưa khoá</option>
            <option value="none">Không có trên ETX</option>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          {soLoc > 0 ? (
            <Btn size="sm" variant="ghost" onClick={() => onChange(LOC_RONG)}>
              ✕ Xoá lọc ({soLoc})
            </Btn>
          ) : (
            <span className="text-[11px] text-[var(--ink-faint)]">Chưa lọc</span>
          )}
        </div>
      </div>
    </div>
  );
}
