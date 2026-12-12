import { z } from "zod";
import { kst } from "./data.ts";
export type Secrets = {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_REFRESH_TOKEN?: string;
  CREMA_DEVICE_KEY?: string;
};
export type Agenda = {
  state: "ready" | "locked" | "offline" | "denied";
  events: { title: string; start: string; allDay: boolean }[];
};
const event = z.object({
  summary: z.string().optional(),
  start: z.object({
    date: z.string().optional(),
    dateTime: z.string().optional(),
  }),
});
const unavailable = (state: Agenda["state"]): Agenda => ({ state, events: [] });
export async function agenda(
  env: Secrets,
  authorization?: string,
  now = Date.now(),
): Promise<Agenda> {
  const {
    GOOGLE_CLIENT_ID: client_id,
    GOOGLE_CLIENT_SECRET: client_secret,
    GOOGLE_REFRESH_TOKEN: refresh_token,
    CREMA_DEVICE_KEY: key,
  } = env;
  if (
    !key ||
    key.length < 32 ||
    !client_id ||
    !client_secret ||
    !refresh_token ||
    !authorization
  )
    return unavailable("locked");
  const enc = new TextEncoder();
  const hash = (s: string) => crypto.subtle.digest("SHA-256", enc.encode(s));
  const a = new Uint8Array(await hash(authorization)),
    b = new Uint8Array(await hash("Bearer " + key));
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff) return unavailable("denied");
  try {
    const token = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      redirect: "error",
      body: new URLSearchParams({
        client_id,
        client_secret,
        refresh_token,
        grant_type: "refresh_token",
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!token.ok) throw Error();
    const { access_token } = z
      .object({ access_token: z.string() })
      .parse(await token.json());
    const query = new URLSearchParams({
      timeMin: new Date(now).toISOString(),
      timeMax: kst(now + 172800000).slice(0, 10) + "T00:00:00+09:00",
      timeZone: "Asia/Seoul",
      singleEvents: "true",
      orderBy: "startTime",
      maxResults: "5",
      fields: "items(summary,start)",
    });
    const r = await fetch(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events?" +
        query,
      {
        headers: { Authorization: "Bearer " + access_token },
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!r.ok) throw Error();
    const { items } = z
      .object({ items: event.array().default([]) })
      .parse(await r.json());
    return {
      state: "ready",
      events: items.map(({ summary, start }) => ({
        title: (summary || "일정").replace(/\s+/g, " ").trim().slice(0, 64),
        start: start.date ?? kst(Date.parse(start.dateTime!)).slice(0, 16),
        allDay: !!start.date,
      })),
    };
  } catch {
    return unavailable("offline");
  }
}
