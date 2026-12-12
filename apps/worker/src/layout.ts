import Lunar from "korean-lunar-calendar";
import { condition, kst, type Data } from "./data.ts";
type Mark = [string, number, number, number, number];
export function layout(
  {
    city,
    air,
    forecast,
    schedule,
  }: Omit<Data, "markets"> & { schedule: import("./calendar").Agenda },
  epoch = Date.now(),
) {
  const marks: Mark[] = [];
  const text = (s: string, x: number, y: number, size = 26, width = 300) =>
    marks.push([s, x, y, size, width]);
  const line = (x: number, y: number, u: number, v: number) =>
    marks.push(["", x, y, u, v]);
  const icon = (code: number, x: number, y: number, r = 12, time?: string) => {
    const kind = condition(code);
    if (kind === "맑음" && time && f && (time < f.rise || time >= f.set)) {
      // Both renderers support lines, including the original APK.
      for (const depth of [1, 0.22]) {
        const point = (angle: number) => [
          x + r * (0.4 - 1.8 * depth * Math.cos(angle)),
          y + r * 1.6 * Math.sin(angle),
        ];
        let [px, py] = point(-Math.PI / 2);
        for (let i = 1; i <= 12; i++) {
          const [nx, ny] = point((i / 12 - 0.5) * Math.PI);
          line(px, py, nx, ny);
          px = nx;
          py = ny;
        }
      }
      return;
    }
    if (kind === "맑음") {
      marks.push(["@", x, y, r, 0]);
      for (let a = 0; a < 6.28; a += Math.PI / 4)
        line(
          x + 1.4 * r * Math.cos(a),
          y + 1.4 * r * Math.sin(a),
          x + 2 * r * Math.cos(a),
          y + 2 * r * Math.sin(a),
        );
    } else {
      for (const [dx, dy] of [
        [-1, 0],
        [0, -0.65],
        [1, 0],
      ])
        marks.push(["@", x + r * dx, y + r * dy, r, 0]);
      if (kind === "안개") line(x - 2 * r, y + r * 1.6, x + 2 * r, y + r * 1.6);
      else if (kind !== "흐림")
        for (const i of [-1, 0, 1])
          line(
            x + i * r,
            y + r * 1.3,
            x + i * r - (kind === "눈" ? 0 : r * 0.4),
            y + r * 2,
          );
    }
  };
  const f = forecast.value,
    a = air.value;
  const now = kst(epoch),
    cal = new Lunar();
  const date = now.slice(0, 10);
  const weekday = (d: string) => "일월화수목금토"[new Date(d).getUTCDay()];
  text(city, 36, 53, 34);
  text(
    f && forecast.at ? kst(forecast.at).slice(11, 16) + " 갱신" : "수신 대기",
    150,
    52,
  );
  if (air.error || forecast.error) text("일부 수신 실패", 330, 52, 22);
  text("$device", 555, 52, 24, 540);
  text("새로고침", 1140, 52);
  text("설정", 1336, 52);
  line(32, 81, 1416, 81);
  line(608, 107, 608, 1038);
  text("$date", 36, 145, 31, 360);
  if (cal.setSolarDate(+date.slice(0, 4), +date.slice(5, 7), +date.slice(8))) {
    const l = cal.getLunarCalendar();
    text(
      "음력 " + (l.intercalation ? "윤" : "") + l.month + "." + l.day,
      423,
      145,
      24,
      160,
    );
  }
  text("$clock", 23, 316, 185, 550);
  if (f) {
    text("일출  " + f.rise + "        일몰  " + f.set, 42, 368, 27);
    icon(f.now.weather_code, 106, 459, 29, f.now.time.slice(-5));
    text(f.now.temperature_2m + "°", 183, 494, 96, 260);
    text(condition(f.now.weather_code), 470, 485, 39);
    text(
      "체감 " + Math.round(f.now.apparent_temperature) + "°",
      38,
      563,
      31,
      170,
    );
    text("최저 " + Math.round(f.days[0].low) + "°", 222, 563, 31, 170);
    text("최고 " + Math.round(f.days[0].high) + "°", 407, 563, 31, 170);
  } else text("예보를 받지 못했습니다", 40, 470, 33, 530);
  line(34, 604, 576, 604);
  if (schedule.state === "locked") {
    const year = +date.slice(0, 4),
      month = +date.slice(5, 7),
      today = +date.slice(8);
    const offset = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const rows = Math.ceil((offset + count) / 7);
    const step = rows === 6 ? 54 : 63;
    text(month + "월", 38, 658, 38);
    text(year + "년", 472, 656, 27);
    const column = (i: number) => 73 + 78 * (i % 7);
    Array.from("일월화수목금토").forEach((label, i) =>
      text(label, column(i) - 14, 708, 28),
    );
    line(38, 725, 573, 725);
    for (let d = 1; d <= count; d++) {
      const cell = offset + d - 1,
        x = column(cell),
        y = 757 + Math.floor(cell / 7) * step;
      if (d === today) marks.push(["@", x, y, 25, 0]);
      text(String(d), x - (d < 10 ? 9 : 18), y + 11, 32, 48);
    }
  } else {
    text("다가오는 일정", 38, 662, 36);
    text("오늘 · 내일", 451, 660, 23, 125);
    const messages = {
      locked: "Google Calendar 연결 필요",
      offline: "일정 수신 실패",
      denied: "접근 키 확인",
      ready: "남은 일정이 없습니다",
    };
    if (!schedule.events.length)
      text(messages[schedule.state], 38, 759, 31, 530);
    schedule.events.forEach(({ start, title, allDay }, i) => {
      const day = start.slice(0, 10);
      const when =
        day > date
          ? "내일"
          : day < date || (!allDay && start < now.slice(0, 16))
            ? "진행 중"
            : "오늘";
      const y = 738 + i * 70;
      text(when, 38, y, 23, 85);
      text(
        allDay ? "종일" : start.slice(11, 16),
        143,
        y,
        i === 0 ? 35 : 28,
        106,
      );
      const label = Array.from(title);
      text(
        label.length > 10 ? label.slice(0, 9).join("") + "…" : title,
        265,
        y,
        i === 0 ? 32 : 27,
        310,
      );
    });
  }
  const values = [
    a?.pm10,
    a?.pm2_5,
    f?.now.uv_index,
    f?.now.relative_humidity_2m,
    f?.now.wind_speed_10m,
  ];
  ["미세먼지", "초미세먼지", "자외선", "습도", "풍속"].forEach((s, i) => {
    const x = 649 + i * 159;
    text(s, x, 141, 26);
    text(
      values[i] == null
        ? "—"
        : (i < 2 ? Math.round(values[i]) : Number(values[i].toFixed(1))) +
            ["", "", "", "%", " m/s"][i],
      x,
      195,
      39,
      135,
    );
  });
  line(643, 230, 1414, 230);
  text("24시간 예보", 645, 282, 32);
  text("강수 확률", 1300, 280, 25);
  text("주간 예보", 645, 624, 32);
  text("강수", 946, 623, 26);
  text("최저", 1050, 623, 26);
  text("최고", 1346, 623, 26);
  line(643, 574, 1414, 574);
  if (f) {
    const temps = f.hours.map((h) => h.temp),
      min = Math.min(...temps),
      span = Math.max(1, Math.max(...temps) - min);
    const y = (t: number) => 454 - ((t - min) / span) * 54;
    f.hours.forEach((h, i) => {
      const x = 680 + 87 * i;
      text(i ? h.time.slice(0, 2) + "시" : "현재", x - 23, 330, i ? 26 : 30);
      if (i) line(x - 87, y(temps[i - 1]), x, y(h.temp));
      text(Math.round(h.temp) + "°", x - 18, y(h.temp) - 14, 27);
      icon(h.code, x, 495, 11, h.time);
      text(
        h.rain + "%",
        x - (h.rain === 100 ? 33 : h.rain >= 10 ? 26 : 18),
        551,
        26,
      );
    });
    const low = Math.min(...f.days.map((d) => d.low)),
      high = Math.max(...f.days.map((d) => d.high));
    const pos = (t: number) =>
      1125 + ((t - low) / Math.max(1, high - low)) * 186;
    f.days.forEach((d, i) => {
      const y = 682 + i * 53;
      text(
        d.date.slice(5).replace("-", ".") + "  " + weekday(d.date),
        645,
        y,
        29,
      );
      icon(d.code, 807, y - 9, 9);
      text(condition(d.code), 851, y, 27);
      text(d.rain + "%", 941, y, 27);
      text(Math.round(d.low) + "°", 1042, y, 29);
      for (let j = -3; j <= 3; j += 2)
        line(pos(d.low), y - 10 + j, pos(d.high), y - 10 + j);
      text(Math.round(d.high) + "°", 1346, y, 29);
    });
  }
  text(
    schedule.state === "locked"
      ? "Open-Meteo  ·  CAMS      먼지 단위  μg/m³"
      : "Open-Meteo  ·  CAMS     /     Google Calendar",
    645,
    1054,
    17,
    740,
  );
  return marks;
}
