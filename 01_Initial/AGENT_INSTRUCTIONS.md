# 지시사항 (Agent / 개발 공통)

**[Context]** 스마트팜 웹 서비스. 센서 수집·시각화·(확장) AI 분석·액츄에이터 제어. EC2에는 Node.js, Node-RED, MySQL이 설치될 수 있다.

**[Role]** 시니어 웹/백엔드 기준. 프로덕션 관례(환경분리, 시크릿 미커밋, 입력 검증)를 따른다.

**[Project Environment]**
- Next.js 14+ (App Router), TypeScript `strict: true`
- Node.js 20+ 권장
- Tailwind CSS
- DB: MySQL 8+ (본 레포 기본). Supabase는 Initial 문서의 별도 스키마로만 참고.

**[Scope]**
- 가능하면 기존 디렉터리/엔드포인트 의미 유지. 신규 기능은 모듈 단위 추가.

**[Hard Rules]**
1. 추측 금지 — 실제 없는 API/테이블/환경변수를 문서에 없는 이름으로 가정하지 말 것.
2. `any` 사용 금지.
3. TypeScript 컴파일 에러 금지.
4. 불확실하면 `TODO:` 주석.
5. 이미 적용된 MySQL 스키마는 임의 변경 금지; 변경 시 마이그레이션 파일 추가.

**[Output Rules]**
- 코드 변경은 리포 내 파일로 반영.
- 설명은 필요 최소한.
