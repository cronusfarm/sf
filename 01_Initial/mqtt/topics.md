# MQTT 토픽 (요약)

형식: `smartfarm/{category}/...` — 상세는 `01. Initial.txt` 섹션 4.

## 센서 (Publish)
- `smartfarm/sensors/temperature|humidity|ec|ph`
- `smartfarm/sensors/all` (JSON: temperature, humidity, ec, ph, timestamp, device_id)

## 액츄에이터 (Arduino Subscribe)
- `smartfarm/actuators/led|pump|fan1|fan2|all`

## 상태 (Arduino Publish)
- `smartfarm/actuators/{led|pump|fan1|fan2}/status`

## JSON 예시 (센서 단일)
`{"sensor":"temperature","value":25.5,"unit":"°C","timestamp":1704067200000,"device_id":"arduino_uno_r4"}`

## JSON 예시 (제어)
`{"state":true,"brightness":80,"timestamp":1704067200000}` — LED는 brightness를 value로 매핑 가능.
