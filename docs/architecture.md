# 구조와 결정

TanStack Start의 웹 미리보기와 Hono 경로를 한 Worker에 둡니다. cf/config와 Cloudflare Vite 플러그인으로 빌드합니다. 직접 연결이 기본이며 Mac Studio 중계는 보류했습니다.

- GET /health는 외부 API와 무관한 연결 검사입니다.
- GET /api/v1/weather와 /api/v1/dashboard는 JSON입니다. city=goyang을 붙일 수 있습니다. 기본은 서울입니다.
- GET /api/v1/screen은 1448×1072 좌표의 텍스트, 선, 원 배열입니다. 웹 SVG와 Android Canvas가 같은 layout.ts 결과를 그립니다. 기기 시계와 배터리는 로컬에서 채웁니다. PNG 생성에 필요한 서버 한글 폰트와 이미지 메모리를 피하고 화면 배치를 서버에서 바꿀 수 있습니다. 폰트 차이와 도형 규약 변경은 기기 확인이 필요합니다.
- dashboard와 screen에서만 기기 Bearer 키를 검사합니다. 키가 없으면 일정은 반환하지 않습니다. 응답은 private, no-store입니다. Google 인증 정보는 서버에만 둡니다.
- Open-Meteo 예보와 대기질은 지역별 Cache API로 30분 재사용하고 장애 시 최대 하루 전 데이터를 사용합니다. 실패는 5분간 재호출하지 않습니다. 캐시는 지역별로 조기 축출될 수 있습니다. [비상업용 한도](https://open-meteo.com/en/pricing)와 CAMS 출처 표기를 유지합니다.
- /data는 구형 앱의 16칸 문자열, /api/v1/finance는 호환용입니다. 새 앱과 웹은 두 경로를 호출하지 않습니다. Yahoo chart는 로컬에서 일부 종목만 성공했고 호출 한도와 사용 허용 범위를 확인하지 못했습니다. [이용 조건](https://legal.yahoo.com/us/en/yahoo/terms/product-atos/apiforydn/index.html)을 검토하기 전 외부 공개를 보류합니다. 대체 후보는 국내 지수용 KRX와 환율용 한국은행 ECOS입니다.

[Android TLS 지원표](https://developer.android.com/reference/javax/net/ssl/SSLSocket)에 따르면 API 14에서 TLS 1.2를 전제할 수 없습니다. Probe는 기본 프로토콜, 암호군, 기본 신뢰 저장소로 검증한 HTTPS 결과를 표시합니다. SNI 전송과 루트 체인은 실기기에서 별도로 확인합니다. 인증서 우회는 허용하지 않습니다. 실패 시 별도 호환 TLS 구현 또는 로컬 게이트웨이를 다시 검토합니다. 사설망 HTTP 설정으로는 일정 키를 전송하지 않습니다.

분 단위 상단 부분 무효화와 야간 화면 유지 해제를 사용합니다. 2015년 순정 카르타의 전용 리프레시 API는 확인하지 못해 제조사별 브로드캐스트를 보내지 않습니다.
