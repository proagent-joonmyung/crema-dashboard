import { weather } from "./weather.ts";
import { finance } from "./finance.ts";
export async function legacyDashboard(city: string) {
  const [w, markets] = await Promise.all([weather(city), finance()]);
  return { ...w, markets };
}
export type Data = Awaited<ReturnType<typeof legacyDashboard>>;
export function condition(code: number) {
  return code < 2
    ? "맑음"
    : code < 4
      ? "흐림"
      : code < 50
        ? "안개"
        : code >= 95
          ? "뇌우"
          : (code >= 71 && code <= 77) || code === 85 || code === 86
            ? "눈"
            : "비";
}
export function kst(t: number) {
  return new Date(t + 32400000).toISOString();
}
export function price(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
export function legacy({ city, forecast, markets }: Data) {
  const f = forecast.value;
  return [
    ...(f
      ? [
          city + "   " + f.now.temperature_2m + "°",
          "습도 " +
            f.now.relative_humidity_2m +
            "%   " +
            f.now.time.slice(-5) +
            (forecast.error ? " 이전" : " 기준"),
          ...f.days.map(
            (d) =>
              d.date.slice(5) +
              "   " +
              condition(d.code) +
              "   " +
              Math.round(d.low) +
              "° / " +
              Math.round(d.high) +
              "°    " +
              d.rain +
              "%",
          ),
        ]
      : ["날씨 수신 실패", ...Array(8).fill("—")]),
    ...markets
      .slice(0, 6)
      .map(
        ({ name, value: v, error }) =>
          name +
          "   " +
          (v
            ? price(v.price) +
              "  " +
              kst(v.time).slice(5, 10) +
              (error ? " 이전" : "")
            : "—"),
      ),
    "Open-Meteo · Yahoo Finance",
  ].join("|");
}
