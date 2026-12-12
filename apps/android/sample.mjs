import assert from "node:assert/strict";
import { layout } from "../worker/src/layout.ts";
import snapshot from "../worker/src/sample.json" with { type: "json" };

const schedule = {
  state: "ready",
  events: [
    { title: "아침 산책", start: "2026-12-13T08:00", allDay: false },
    { title: "주간 계획 정리", start: "2026-12-13T10:30", allDay: false },
    { title: "친구와 점심", start: "2026-12-13T12:00", allDay: false },
  ],
};
const marks = layout({ ...snapshot, schedule }, snapshot.forecast.at);
for (const mark of marks) {
  if (mark[0].endsWith(" 갱신")) mark[0] = "오프라인 예시";
  if (mark[0].startsWith("음력 ")) mark[0] = "샘플 12.12";
  if (mark[0] === "새로고침") mark[0] = "샘플";
}
for (const label of ["오프라인 예시", "$clock", "$date", "아침 산책"])
  assert(marks.some(([text]) => text === label));
assert(marks.length <= 600);
process.stdout.write(JSON.stringify(marks));
