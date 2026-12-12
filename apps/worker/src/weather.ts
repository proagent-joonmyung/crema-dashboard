import { z } from "zod";
import { cached } from "./cache.ts";
const n = z.number();
const daily = z.object({
  time: z.string().array().length(7),
  sunrise: z.string().array().length(7),
  sunset: z.string().array().length(7),
  weather_code: n.array().length(7),
  temperature_2m_min: n.array().length(7),
  temperature_2m_max: n.array().length(7),
  precipitation_probability_max: n.array().length(7),
});
const current = z.object({
  time: z.string(),
  temperature_2m: n,
  relative_humidity_2m: n,
  apparent_temperature: n,
  wind_speed_10m: n,
  weather_code: n,
  uv_index: n,
});
const hourly = z.object({
  time: z.string().array().min(48),
  temperature_2m: n.array().min(48),
  weather_code: n.array().min(48),
  precipitation_probability: n.array().min(48),
});
const fields = (v: z.ZodObject) =>
  Object.keys(v.shape)
    .filter((k) => k !== "time")
    .join(",");
export async function weather(city: string) {
  const coords =
    city === "고양"
      ? "latitude=37.6584&longitude=126.832"
      : "latitude=37.5665&longitude=126.978";
  const params = coords + "&timezone=Asia%2FSeoul";
  const [forecast, air] = await Promise.all([
    cached(
      "forecast/" + city,
      "https://api.open-meteo.com/v1/forecast?" +
        params +
        "&wind_speed_unit=ms&current=" +
        fields(current) +
        "&daily=" +
        fields(daily) +
        "&hourly=" +
        fields(hourly),
      (data) => {
        const {
          daily: d,
          current: c,
          hourly: h,
        } = z.object({ daily, current, hourly }).parse(data);
        const start = h.time.indexOf(c.time.slice(0, 13) + ":00");
        if (start < 0) throw Error();
        return {
          now: c,
          rise: d.sunrise[0].slice(-5),
          set: d.sunset[0].slice(-5),
          days: d.time.map((date, i) => ({
            date,
            code: d.weather_code[i],
            low: d.temperature_2m_min[i],
            high: d.temperature_2m_max[i],
            rain: d.precipitation_probability_max[i],
          })),
          hours: Array.from({ length: 9 }, (_, j) => {
            const i = start + 3 * j;
            return {
              time: h.time[i].slice(-5),
              temp: h.temperature_2m[i],
              code: h.weather_code[i],
              rain: h.precipitation_probability[i],
            };
          }),
        };
      },
    ),
    cached(
      "air/" + city,
      "https://air-quality-api.open-meteo.com/v1/air-quality?" +
        params +
        "&current=pm10,pm2_5",
      (d) =>
        z.object({ current: z.object({ pm10: n, pm2_5: n }) }).parse(d).current,
    ),
  ]);
  return { city, forecast, air };
}
