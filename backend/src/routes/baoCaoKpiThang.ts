import { Hono } from "hono";
import type { Env } from "../types";
import { verifySessionMiddleware } from "../middleware/session";
import { loadUser } from "../middleware/loadUser";
import { docBanChot, dsBanChot, luuBanChot, mocChotCua, tinhKpiThang, KPI_THANG_PHIEN_BAN } from "../lib/baoCaoKpiThang";
import { nowVN } from "../lib/vnTime";
import { tinhNangSuat } from "../lib/nangSuatVaiTro";

// 03/12/2026 (v1.192) - BC KPIs thang (ban chot, lib/baoCaoKpiThang.ts). Quyen nhu BC KPIs: Admin he thong, Admin BH, View.
//   GET  /danh-sach        -> cac thang da co ban chot (moc, luc tao, nguoi tao, so dong) + moc chot neu tinh bay gio
//   GET  /?thang=YYYY-MM   -> ban chot da luu (khong tinh lai); chua co -> { chua_co: true }
//   POST /tinh {thang, tinh_lai} -> chua co ban chot (hoac tinh_lai = true) thi tinh + luu; con lai tra ban dang luu.
const r = new Hono<{ Bindings: Env }>();
r.use("*", verifySessionMiddleware, loadUser);
r.use("*", async (c, next) => {
  const u = c.get("user");
  if (!(u.la_qtri || u.la_admin_bh || u.la_view)) return c.json({ error: "FORBIDDEN" }, 403);
  await next();
});

r.get("/danh-sach", async (c) => {
  const ds = await dsBanChot(c.env.DB);
  return c.json({ items: ds, phien_ban: KPI_THANG_PHIEN_BAN, bay_gio: nowVN() });
});

r.get("/", async (c) => {
  const thang = c.req.query("thang") || "";
  if (!mocChotCua(thang)) return c.json({ error: "INVALID_THANG" }, 400);
  const b = await docBanChot(c.env.DB, thang);
  if (!b) return c.json({ chua_co: true, thang, moc_du_kien: mocChotCua(thang)!.moc });
  return c.json(b);
});

// 10/12/2026 (v1.222): tab "Nang suat theo vai tro" - tinh truc tiep tu nhat ky moi lan mo (khong luu ban chot), lib/nangSuatVaiTro.ts.
r.get("/nang-suat", async (c) => {
  const b = await tinhNangSuat(c.env.DB, c.req.query("thang") || "");
  if (!b) return c.json({ error: "INVALID_THANG" }, 400);
  return c.json(b);
});

r.post("/tinh", async (c) => {
  const body = await c.req.json<{ thang?: string; tinh_lai?: boolean }>().catch(() => ({}) as { thang?: string; tinh_lai?: boolean });
  const thang = body.thang || "";
  if (!mocChotCua(thang)) return c.json({ error: "INVALID_THANG" }, 400);
  if (!body.tinh_lai) {
    const cu = await docBanChot(c.env.DB, thang);
    if (cu) return c.json(cu);
  }
  const b = await tinhKpiThang(c.env.DB, thang, c.get("user").email);
  if (!b) return c.json({ error: "INVALID_THANG" }, 400);
  await luuBanChot(c.env.DB, b);
  return c.json(b);
});

export default r;
