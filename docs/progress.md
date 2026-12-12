기존 APK는 16개 필드와 LAN HTTP를 사용한다. 원본 build.sh는 평문 자격 증명 때문에 로컬에서만 보존한다.

## 로컬 검증

1. Node 26, pnpm 11, Wrangler 및 프로젝트 cf 인증, JDK 17, SDK 36 확인. ADB 기기 없음.
2. 독립 저장소와 pnpm workspace 생성. 다운로드 원본을 변경하지 않음.
3. 기존 test.p12를 찾지 못해 별도 패키지와 전용 키 사용. API 14 서명 검증과 Android 4.0.1.2 API 스텁 컴파일 통과.
4. cf build, strict typecheck, 로컬 서울과 고양 예보 및 16칸 호환 응답 확인. 금융 데이터는 새 화면에서 제외.
5. Probe APK 빌드 완료. 실기기 TLS, SNI, 루트 인증서 확인은 보류.
6. Playwright 1448×1072 캡처와 지역, 배율, 접근 키 검사 통과. Google Calendar는 모의 응답으로 검증. 실제 OAuth 인증 미설정.
7. 앱 Canvas와 절전 설정 빌드 완료. 실제 기기 폰트와 터치는 미확인.
8. 다운로드 페이지와 빌드 산출물 SHA-256 일치. 실기기 무선 업데이트 미확인.
9. 사용자가 0.2 무선 설치 성공 확인. 실기기 HTTPS, Wi-Fi 끊김, 날짜 전환, 잔상과 야간 배터리 확인은 남아 있음.

## 2026-12-13 운영 배포

사용자 승인 후 cf deploy --prebuilt로 crema.proagent.kr에 배포. 서버 인증서를 검증하고 /health, 서울 날씨와 대기질, 서울·고양 화면 응답, 다운로드 페이지 및 APK 두 개의 로컬 원본 일치를 확인했다. Google Calendar는 사용자 요청으로 보류했고 비밀 변수를 등록하지 않았다.
