# SmartFarm Web — PRD

## 1. 목적
Arduino Uno R4 기반 스마트팜에서 **온도·습도·EC·pH** 센서 수집 및 **LED·양액펌프·팬×2** 제어를 **MQTT**로 연동하고, 웹에서 **대시보드·제어·이력**을 제공한다.

## 2. 범위
| 구분 | 내용 |
|------|------|
| 하드웨어 | 센서 4종, 액츄에이터 4종, Arduino Uno R4 |
| 통신 | MQTT (Mosquitto), 토픽 규칙은 `mqtt/topics.md` |
| 백엔드 | Node.js, MySQL (EC2), MQTT 수집 서비스 (`services/mqtt-ingest`) |
| 웹 | Next.js App Router, TypeScript, Tailwind, REST API |
| 선택 | Node-RED로 MQTT 브로커 연동·프로토타입 가능 |

## 3. 비범위 (초기)
- Supabase 전환은 별도 마이그레이션 과제로 둔다.
- AI 분석 파이프라인은 DB 테이블·API 확장으로 대비만 한다.

## 4. MQTT 요약
- 센서: `smartfarm/sensors/{temperature|humidity|ec|ph|all}`
- 제어(구독): `smartfarm/actuators/{led|pump|fan1|fan2|all}`
- 상태(Publish): `smartfarm/actuators/{id}/status`

## 5. DB 요약 (MySQL)
- `sensor_data`, `actuator_control`, `actuator_status`, `system_settings`, `sensor_thresholds` 등 (`mysql/migrations/001_initial.sql`)

## 6. 단계 (Initial.txt Phase 정렬)
1. 브로커·DB·환경변수
2. Arduino 펌웨어 (MQTT publish/subscribe)
3. mqtt-ingest 가동 → DB 적재
4. Next API + 대시보드
5. 자동제어·알림·배포

## 7. 성공 기준
- 브로커에 센서 메시지 발행 시 DB에 행 적재
- 웹에서 최신 센서값 조회 및 액츄에이터 제어 MQTT 발행
