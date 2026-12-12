import { agenda, type Secrets } from "./calendar.ts";
import type { Context } from "hono";
async function dashboard(c: Context<{ Bindings: Secrets }>) {
  c.header("Cache-Control", "private, no-store");
  c.header("Vary", "Authorization");
  const [data, schedule] = await Promise.all([
    weather(city(c.req.query("city"))),
    agenda(c.env, c.req.header("Authorization")),
  ]);
  return { ...data, schedule };
}
import { layout } from "./layout.ts";
import { legacyDashboard, legacy } from "./data.ts";
import { weather } from "./weather.ts";
import { finance } from "./finance.ts";
const city = (q?: string) => (q === "goyang" ? "고양" : "서울");
import start from "@tanstack/react-start/server-entry";
import { Hono } from "hono";
const app = new Hono<{ Bindings: Secrets }>();
app.get("/health", (c) => c.json({ ok: true }));
app.get("/api/v1/dashboard", async (c) => c.json(await dashboard(c)));
app.get("/api/v1/weather", async (c) =>
  c.json(await weather(city(c.req.query("city")))),
);
app.get("/api/v1/finance", async (c) => c.json(await finance()));
app.get("/data", async (c) =>
  c.text(legacy(await legacyDashboard(city(c.req.query("city"))))),
);
app.get("/api/v1/screen", async (c) => c.json(layout(await dashboard(c))));
app.all("*", (c) => start.fetch(c.req.raw));
export default app;
