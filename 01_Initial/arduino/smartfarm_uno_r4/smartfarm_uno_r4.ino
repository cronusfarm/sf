/**
 * SmartFarm Arduino Uno R4 WiFi
 *
 * - Board: Arduino UNO R4 WiFi
 * - Sensors:
 *   - Temperature/Humidity: DHT11 on D2
 *   - EC: TDS meter on A0 (dummy random for now)
 *   - pH: analog pH sensor on A1 (dummy random for now)
 * - Actuators:
 *   - LED: D3
 *   - Pump: D4
 *   - Fan1: D5
 *   - Fan2: D6
 *
 * MQTT topics (aligns with SmartFarm web service):
 *   Publish:
 *     - smartfarm/sensors/all   (JSON: temperature, humidity, ec, ph, timestamp, device_id)
 *   Subscribe:
 *     - smartfarm/actuators/led
 *     - smartfarm/actuators/pump
 *     - smartfarm/actuators/fan1
 *     - smartfarm/actuators/fan2
 *
 * Required libraries:
 *   - WiFiS3 (bundled with Arduino UNO R4 WiFi core)
 *   - PubSubClient (Arduino Library Manager)
 *   - DHT sensor library (Adafruit DHT sensor library)
 */

#include <Arduino.h>
#include <WiFiS3.h>
#include <PubSubClient.h>
#include <DHT.h>

// ---------- WiFi / MQTT configuration ----------

// TODO: fill your WiFi SSID/password
const char *WIFI_SSID = "YOUR_WIFI_SSID";
const char *WIFI_PASS = "YOUR_WIFI_PASSWORD";

// For local Mosquitto use "192.168.x.x" over TCP 1883.
// For HiveMQ Cloud use the TCP endpoint (not wss) and port 8883 + TLS client.
// This sketch assumes unencrypted TCP for simplicity; for production use TLS.
const char *MQTT_HOST = "192.168.0.10";  // change to your broker IP/host
const uint16_t MQTT_PORT = 1883;
const char *MQTT_USERNAME = "";          // optional
const char *MQTT_PASSWORD = "";          // optional

const char *DEVICE_ID = "arduino_uno_r4";

// ---------- Pins ----------

constexpr uint8_t PIN_DHT = 2;
constexpr uint8_t PIN_LED = 3;
constexpr uint8_t PIN_PUMP = 4;
constexpr uint8_t PIN_FAN1 = 5;
constexpr uint8_t PIN_FAN2 = 6;

constexpr uint8_t PIN_EC = A0;
constexpr uint8_t PIN_PH = A1;

// ---------- DHT11 ----------

constexpr uint8_t DHT_TYPE = DHT11;
DHT dht(PIN_DHT, DHT_TYPE);

// ---------- WiFi / MQTT globals ----------

WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

unsigned long lastPublishMs = 0;
const unsigned long PUBLISH_INTERVAL_MS = 5000;

// ---------- Helpers ----------

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) {
    return;
  }

  Serial.print("Connecting to WiFi: ");
  Serial.println(WIFI_SSID);

  WiFi.begin(WIFI_SSID, WIFI_PASS);

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 20000) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi connected, IP=");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("WiFi connect failed");
  }
}

void mqttCallback(char *topic, uint8_t *payload, unsigned int length) {
  String t(topic);
  String body;
  body.reserve(length);
  for (unsigned int i = 0; i < length; i++) {
    body += static_cast<char>(payload[i]);
  }

  Serial.print("MQTT message on ");
  Serial.print(t);
  Serial.print(": ");
  Serial.println(body);

  // Simple JSON: {"state":true}
  bool turnOn = body.indexOf("\"state\":true") >= 0 || body.indexOf("\"state\": true") >= 0;

  if (t == "smartfarm/actuators/led") {
    digitalWrite(PIN_LED, turnOn ? HIGH : LOW);
  } else if (t == "smartfarm/actuators/pump") {
    digitalWrite(PIN_PUMP, turnOn ? HIGH : LOW);
  } else if (t == "smartfarm/actuators/fan1") {
    digitalWrite(PIN_FAN1, turnOn ? HIGH : LOW);
  } else if (t == "smartfarm/actuators/fan2") {
    digitalWrite(PIN_FAN2, turnOn ? HIGH : LOW);
  }
}

void connectMqtt() {
  if (mqttClient.connected()) {
    return;
  }

  mqttClient.setServer(MQTT_HOST, MQTT_PORT);
  mqttClient.setCallback(mqttCallback);

  Serial.print("Connecting MQTT to ");
  Serial.print(MQTT_HOST);
  Serial.print(":");
  Serial.println(MQTT_PORT);

  String clientId = "smartfarm-uno-r4-";
  clientId += String(random(0xffff), HEX);

  bool ok;
  if (MQTT_USERNAME && MQTT_USERNAME[0] != '\0') {
    ok = mqttClient.connect(clientId.c_str(), MQTT_USERNAME, MQTT_PASSWORD);
  } else {
    ok = mqttClient.connect(clientId.c_str());
  }

  if (!ok) {
    Serial.print("MQTT connect failed, rc=");
    Serial.println(mqttClient.state());
    return;
  }

  Serial.println("MQTT connected, subscribing to actuator topics");

  mqttClient.subscribe("smartfarm/actuators/led");
  mqttClient.subscribe("smartfarm/actuators/pump");
  mqttClient.subscribe("smartfarm/actuators/fan1");
  mqttClient.subscribe("smartfarm/actuators/fan2");
}

// Dummy EC / pH generators (replace with real sensor code later)

float readDummyEc() {
  // Example: EC range 1.0 ~ 3.0 mS/cm
  float base = 1.0f;
  float span = 2.0f;
  float r = static_cast<float>(random(0, 1000)) / 1000.0f;
  return base + span * r;

  // 실제 EC 센서 코드 예시 (주석 처리):
  // int raw = analogRead(PIN_EC);
  // float voltage = (raw / 1023.0) * 5.0;
  // float ec = someCalibration(voltage);
  // return ec;
}

float readDummyPh() {
  // Example: pH range 5.5 ~ 7.0
  float base = 5.5f;
  float span = 1.5f;
  float r = static_cast<float>(random(0, 1000)) / 1000.0f;
  return base + span * r;

  // 실제 pH 센서 코드 예시 (주석 처리):
  // int raw = analogRead(PIN_PH);
  // float voltage = (raw / 1023.0) * 5.0;
  // float ph = someCalibration(voltage);
  // return ph;
}

void publishSensors() {
  if (!mqttClient.connected()) {
    return;
  }

  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();

  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("DHT read failed");
    // keep going: use previous or skip
  }

  float ec = readDummyEc();
  float ph = readDummyPh();

  unsigned long ts = millis();

  // JSON payload aligned with backend
  // { "temperature": 25.5, "humidity": 60.0, "ec": 2.5, "ph": 6.5, "timestamp": 1704067200000, "device_id": "arduino_uno_r4" }
  char buf[196];
  snprintf(
      buf,
      sizeof(buf),
      "{\"temperature\":%.2f,\"humidity\":%.2f,\"ec\":%.2f,\"ph\":%.2f,\"timestamp\":%lu,\"device_id\":\"%s\"}",
      temperature,
      humidity,
      ec,
      ph,
      ts,
      DEVICE_ID);

  const char *topic = "smartfarm/sensors/all";
  if (mqttClient.publish(topic, buf)) {
    Serial.print("Published sensors: ");
    Serial.println(buf);
  } else {
    Serial.println("Failed to publish sensors");
  }
}

// ---------- Arduino lifecycle ----------

void setup() {
  Serial.begin(115200);
  delay(2000);

  pinMode(PIN_LED, OUTPUT);
  pinMode(PIN_PUMP, OUTPUT);
  pinMode(PIN_FAN1, OUTPUT);
  pinMode(PIN_FAN2, OUTPUT);

  digitalWrite(PIN_LED, LOW);
  digitalWrite(PIN_PUMP, LOW);
  digitalWrite(PIN_FAN1, LOW);
  digitalWrite(PIN_FAN2, LOW);

  dht.begin();

  randomSeed(analogRead(A3));  // for dummy EC/pH

  connectWiFi();
  connectMqtt();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }
  if (!mqttClient.connected()) {
    connectMqtt();
  }
  mqttClient.loop();

  unsigned long now = millis();
  if (now - lastPublishMs >= PUBLISH_INTERVAL_MS) {
    lastPublishMs = now;
    publishSensors();
  }
}

