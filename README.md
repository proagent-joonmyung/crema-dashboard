# Crema Dashboard

크레마 카르타 가로 화면에 시계, 날씨, 대기질과 월간 달력을 표시합니다. Google Calendar를 연결한 경우 달력 자리에 일정을 표시합니다. 새 앱은 Cloudflare Worker에 직접 연결합니다. 맥은 개발과 서명에만 필요합니다.

![저장된 서울 예보와 월간 달력](docs/preview.png)

## 개발

Node 26, pnpm 11, JDK 17, Android SDK Platform 36과 Build Tools 36.0.0을 사용했습니다. SDK 위치가 기본값과 다르면 ANDROID_HOME을 지정합니다.

```sh
pnpm install --frozen-lockfile
pnpm build:apk
pnpm --dir apps/worker exec playwright install chromium --only-shell
pnpm test
pnpm build
pnpm dev
```

- pnpm dev:worker와 pnpm dev:preview도 같은 cf dev 서버를 시작합니다. 출력된 주소의 / 에서 샘플과 실시간 서울·고양을 선택합니다. 샘플은 고정된 날씨와 가상 일정입니다.
- pnpm build는 cf build와 TypeScript 검사입니다. APK 배포 페이지를 포함하려면 먼저 pnpm build:apk를 실행합니다.
- apps/worker/public에 Carta.apk, Probe.apk, release.json과 download.html이 생성됩니다. 키는 사용자 홈의 .config/crema-dashboard에 최초 생성됩니다. 해당 디렉터리를 안전하게 백업하고 다른 장비에서 같은 앱을 업데이트할 때 키를 새로 만들지 마세요.
- 운영 Worker는 crema-dashboard이며 [crema.proagent.kr](https://crema.proagent.kr)에 직접 연결합니다. workers.dev는 비활성화했습니다. 재배포는 사용자 승인 후 proagent.kr 존이 있는 계정의 CLOUDFLARE_ACCOUNT_ID를 해당 명령에 지정하고 pnpm deploy:worker를 실행합니다.

## 카르타에서 날씨 보기

[다운로드](https://crema.proagent.kr/download)에서 설치한 0.2 앱의 설정에서 서버 URL에 `https://crema.proagent.kr`을 입력합니다. 접근 키는 비워 둡니다. 기본 지역은 서울이며 고양을 선택할 수 있습니다. 날씨는 기본 30분 간격으로 갱신됩니다. 실제 Google 일정 연결은 보류했습니다.

## Google Calendar

Google Cloud 개인 프로젝트에서 Calendar API를 켜고 OAuth 클라이언트를 만듭니다. [Google OAuth 안내](https://developers.google.com/identity/protocols/oauth2/web-server#offline)에 따라 calendar.events.readonly 범위만 허용하고 offline 동의로 refresh token을 발급합니다. 채팅에 연결한 Google 계정은 Worker 권한으로 이전되지 않습니다.

로컬은 apps/worker/.dev.vars, 배포 환경은 Worker의 비밀 변수에 아래 이름으로 따로 설정합니다. 값을 Git, 로그, 쿼리 문자열에 넣지 마세요.

- GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN
- CREMA_DEVICE_KEY는 무작위로 생성한 32바이트 이상의 기기 전용 키를 16진수로 인코딩합니다. 앱 설정 또는 실시간 미리보기에서 입력합니다. 웹은 새로고침하면 잊습니다.

[기본 캘린더 일정](https://developers.google.com/workspace/calendar/api/v3/reference/events/list) 중 아직 끝나지 않은 오늘·내일 일정 최대 5건을 시간순으로 읽습니다. 제목과 시작 시각만 사용합니다. 앱의 마지막 화면과 기기 키는 Android 앱 전용 저장소에 남습니다. 공유 공간에 두기 전에 제목 노출을 고려하고 설정에서 접근 키와 일정을 삭제할 수 있습니다. 기기 분실 시 Worker의 키를 교체하세요.

## 설치와 업데이트

1. HTTPS 서비스 준비 후 /download에서 Probe.apk를 먼저 설치합니다. 브라우저가 HTTPS에 실패하면 신뢰하는 별도 경로로 진단 APK만 전달합니다. 파일 체크섬은 빌드 장비의 값과 비교합니다.
2. 진단 앱에 끝 슬래시 없는 HTTPS 주소를 입력합니다. /health 성공과 인증서 정보를 확인한 뒤 Carta.apk를 설치합니다. 열린서재의 추가 버튼이 없으면 빈 슬롯을 확인합니다.
3. 화면을 눌러 기본 URL과 선택적인 기기 접근 키를 저장합니다. 야간 절전은 시작과 종료를 같게 하면 해제됩니다. 화면이 꺼지면 앱의 주기 갱신도 중지됩니다.
4. 업데이트할 때 AndroidManifest.xml의 versionCode와 versionName을 올리고 build.sh의 변경 내역을 수정합니다. 앱 설정의 업데이트 확인은 저장된 HTTPS 서버를 사용합니다. 확인 후 다운로드하고 SHA-256, 패키지명, 버전, 서명을 검증해 Android 설치 화면을 엽니다.

기존 앱은 별도 패키지로 유지합니다. legacy/server.py와 원본 APK는 기존 LAN 방식으로만 동작합니다. 원본 빌드 스크립트는 자격 증명이 포함되어 로컬 legacy에만 남겼습니다. 옛 서명키 없이 같은 패키지를 다른 키로 교체하려면 삭제 후 재설치가 필요할 수 있습니다.

## 오프라인 시험

0.2부터 서버 URL을 비우면 내장 예시를 표시합니다. 시계와 기기 상태만 실시간이며 날씨와 일정은 고정 예시입니다. 열린서재에서 Carta.apk를 설치하고 Crema Dashboard를 실행합니다. 기존 Carta Desk는 유지합니다.
