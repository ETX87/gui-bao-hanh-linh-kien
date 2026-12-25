import { Hono } from "hono";
import type { Env } from "../types";
import { verifySessionMiddleware } from "../middleware/session";
import { loadUser } from "../middleware/loadUser";
import { docMoiCongTac, ghiCongTac, QUY_TAC, type CheDo, type QuyTac } from "../lib/tuDongHoa";

// TDH-048 - cong tac + nhat ky (lib/tuDongHoa.ts). Doi che do: chi Admin he thong. Xem: + Admin BH, Ke toan.
const app = new Hono<{ Bindings: Env }>();
app.use("*", verifySessionMiddleware, loadUser);

app.get("/che-do", async (c) => {
  const m = await docMoiCongTac(c.env.DB);
  return c.json(Object.fromEntries(QUY_TAC.map((q) => [q, m[q].che_do])));
});

app.get("/", async (c) => {
  const u = c.get("user");
  if (!u.la_qtri && !u.la_admin_bh && !u.la_ke_toan) return c.json({ error: "FORBIDDEN" }, 403);
  const db = c.env.DB;
  const [dem, log] = await db.batch([
    db.prepare("SELECT quy_tac, che_do, ket_qua, count(*) AS n FROM tu_dong_hoa_log WHERE luc >= datetime('now', '+7 hours', '-7 days') GROUP BY 1, 2, 3"),
    db.prepare("SELECT * FROM tu_dong_hoa_log WHERE luc >= datetime('now', '+7 hours', '-7 days') ORDER BY id DESC LIMIT 1000"),
  ]);
  const m = await docMoiCongTac(db);
  return c.json({ sua_duoc: u.la_qtri, quy_tac: QUY_TAC.map((q) => ({ quy_tac: q, ...m[q], dem: (dem.results as { quy_tac: string }[]).filter((d) => d.quy_tac === q) })), log: log.results });
});

app.put("/:quyTac", async (c) => {
  const u = c.get("user");
  if (!u.la_qtri) return c.json({ error: "FORBIDDEN" }, 403);
  const q = c.req.param("quyTac") as QuyTac;
  const b = await c.req.json<{ che_do?: CheDo; ly_do?: string }>().catch(() => ({}) as { che_do?: CheDo; ly_do?: string });
  if (!QUY_TAC.includes(q) || !b.che_do || !["tat", "thu", "bat"].includes(b.che_do)) return c.json({ error: "INVALID_BODY" }, 400);
  if (!b.ly_do?.trim()) return c.json({ error: "MISSING_LY_DO" }, 400);
  await ghiCongTac(c.env.DB, q, b.che_do, b.ly_do.trim(), u.email);
  return c.json({ ok: true });
});

export default app;
