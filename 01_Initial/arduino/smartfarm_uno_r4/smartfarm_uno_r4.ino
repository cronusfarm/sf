/**
 * SmartFarm Arduino Uno R4 — skeleton
 * TODO: Wire DHT/SHT, EC, pH; LED/PWM, pump relay, fan relays.
 * Libraries: PubSubClient, WiFi (Uno R4 WiFi) or Ethernet — match your shield.
 */
#include <Arduino.h>

// #include <WiFiS3.h>
// #include <PubSubClient.h>

const char *MQTT_HOST = "192.168.0.1";  // TODO: broker IP
const uint16_t MQTT_PORT = 1883;
const char *DEVICE_ID = "arduino_uno_r4";

void setup() {
  Serial.begin(115200);
  // TODO: WiFi.begin / mqtt.setServer / mqtt.setCallback / subscribe smartfarm/actuators/+
}

void loop() {
  // TODO: mqtt.loop(); read sensors; publish JSON to smartfarm/sensors/all
  delay(5000);
}
