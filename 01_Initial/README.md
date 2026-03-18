# 01_Initial — SmartFarm (EC2: Node.js · MySQL · MQTT)

## 1. MySQL
```sql
CREATE DATABASE smartfarm CHARACTER SET utf8mb4;
CREATE USER 'smartfarm'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL ON smartfarm.* TO 'smartfarm'@'localhost';
FLUSH PRIVILEGES;
```
```bash
mysql -u smartfarm -p smartfarm < mysql/migrations/001_initial.sql
```

## 2. Mosquitto
`mqtt/mosquitto.conf` 참고. EC2에서 브로커가 1883으로 떠 있어야 합니다.

## 한 번에 로컬 실행 (Windows)
1. `services/mqtt-ingest/.env` 와 `web/.env.local` 에 **MYSQL_PASSWORD** 입력.
2. PowerShell:
   ```powershell
   cd D:\WorkSpace\Study\MyCode\Cursor\SmartFarm-Project\01_Initial\scripts
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned   # 최초 1회
   .\run-all-local.ps1
   ```
   → Mosquitto(있으면) + mqtt-ingest + Next.js 가 각각 새 창에서 실행됩니다.

## 3. MQTT → DB 수집
```bash
cd services/mqtt-ingest
copy .env.example .env   # Linux: cp
# .env 편집 후
npm install
npm run start
```

## 4. 웹 (Next.js)
```bash
cd web
copy .env.local.example .env.local
# MYSQL_* , MQTT_URL 설정
npm install
npm run dev
```
- 대시보드: http://localhost:3000  
- API: `GET /api/sensors`, `GET /api/sensors/history?sensor_type=temperature`, `POST /api/actuators`

## 5. Node-RED
브로커 동일 호스트로 MQTT in/out 노드 연결 후 DB는 MySQL 노드 또는 HTTP → Next API 호출로 연동 가능.

## 6. Arduino
`arduino/smartfarm_uno_r4/` — 펌웨어 TODO. 토픽은 `mqtt/topics.md`.
