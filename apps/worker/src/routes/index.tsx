import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { layout } from "../layout";
import { kst } from "../data";
import snapshot from "../sample.json";
import type { Agenda } from "../calendar";
type Data = Omit<typeof snapshot, "forecast" | "air"> &
  Awaited<ReturnType<typeof import("../weather").weather>> & {
    schedule: Agenda;
  };
const sample: Data = {
  ...snapshot,
  schedule: {
    state: "ready",
    events: [
      { title: "아침 산책", start: "2026-12-13T08:00", allDay: false },
      { title: "주간 계획 정리", start: "2026-12-13T10:30", allDay: false },
      { title: "친구와 점심", start: "2026-12-13T12:00", allDay: false },
    ],
  },
};
import "./style.css";
export const Route = createFileRoute("/")({ component: Preview });
function Preview() {
  const [key, setKey] = useState("");
  const [source, setSource] = useState("sample"),
    [zoom, setZoom] = useState(100),
    [time, setTime] = useState(0);
  const [data, setData] = useState<Data>(sample),
    [status, setStatus] = useState("");
  useEffect(() => {
    const tick = () => setTime(Date.now());
    tick();
    const timer = setInterval(tick, 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const ctl = new AbortController();
    if (source === "sample") {
      setData(sample);
      setStatus("");
      return;
    }
    const load = async () => {
      setStatus("불러오는 중");
      try {
        const r = await fetch("/api/v1/dashboard?city=" + source, {
          signal: ctl.signal,
          headers: key ? { Authorization: "Bearer " + key } : {},
          redirect: "error",
        });
        if (!r.ok) throw Error();
        setData(await r.json());
        setStatus("");
      } catch {
        if (!ctl.signal.aborted) setStatus("연결 실패 · 이전 화면");
      }
    };
    load();
    const timer = setInterval(load, 1800000);
    return () => {
      ctl.abort();
      clearInterval(timer);
    };
  }, [source, key]);
  const t = data === sample ? snapshot.forecast.at : time;
  const labels: Record<string, string> = {
    $device: "Wi-Fi   —      배터리   —      화면 유지   —",
    $date: new Date(kst(t)).toLocaleDateString("ko-KR", {
      timeZone: "UTC",
      dateStyle: "full",
    }),
    $clock: kst(t).slice(11, 16),
  };
  return (
    <>
      <header>
        <strong>Carta Desk</strong>
        <select
          disabled={!time}
          aria-label="데이터"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        >
          <option value="sample">저장된 샘플</option>
          <option value="seoul">실시간 서울</option>
          <option value="goyang">실시간 고양</option>
        </select>
        <input
          disabled={!time}
          aria-label="배율"
          type="range"
          min="40"
          max="150"
          step="5"
          value={zoom}
          onChange={(e) => setZoom(+e.target.value)}
        />
        {zoom}% <a href="/download">APK 다운로드</a>
        {source !== "sample" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!window.isSecureContext) {
                setStatus("HTTPS 연결이 필요합니다");
                return;
              }
              setKey(String(new FormData(e.currentTarget).get("key") || ""));
              e.currentTarget.reset();
            }}
          >
            <input
              type="password"
              autoComplete="off"
              name="key"
              placeholder="기기 접근 키"
              aria-label="기기 접근 키"
            />
            <button>일정 연결</button>
          </form>
        )}
        <span role="status">{status}</span>
      </header>
      <main style={{ width: zoom + "%", maxWidth: (1448 * zoom) / 100 }}>
        <svg viewBox="0 0 1448 1072" aria-label="카르타 흑백 미리보기">
          {layout(data, t).map(([s, x, y, u, v], i) =>
            !s ? (
              <line
                key={i}
                x1={x}
                y1={y}
                x2={u}
                y2={v}
                stroke="black"
                strokeWidth={2.5}
              />
            ) : s === "@" ? (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={u}
                stroke="black"
                strokeWidth={3}
                fill="white"
              />
            ) : (
              <text
                key={i}
                x={x}
                y={y}
                fontSize={u}
                fontWeight={u >= 30 ? 700 : 500}
              >
                {labels[s] ?? s}
              </text>
            ),
          )}
        </svg>
      </main>
    </>
  );
}
