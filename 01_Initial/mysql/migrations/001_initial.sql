-- SmartFarm MySQL 8+ (EC2). See PRD.md / 01. Initial.txt
-- Re-run safe: CREATE TABLE IF NOT EXISTS, INSERT IGNORE.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS sensor_data (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  sensor_type VARCHAR(20) NOT NULL,
  value DECIMAL(10, 2) NOT NULL,
  unit VARCHAR(10) NOT NULL,
  device_id VARCHAR(50) NOT NULL DEFAULT 'arduino_uno_r4',
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  metadata JSON NULL,
  CONSTRAINT chk_sensor_type CHECK (sensor_type IN ('temperature', 'humidity', 'ec', 'ph')),
  KEY idx_sensor_data_type_time (sensor_type, created_at DESC),
  KEY idx_sensor_data_device_time (device_id, created_at DESC)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS actuator_control (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actuator_type VARCHAR(20) NOT NULL,
  action VARCHAR(20) NOT NULL,
  value TINYINT UNSIGNED NULL,
  state TINYINT(1) NULL,
  device_id VARCHAR(50) NOT NULL DEFAULT 'arduino_uno_r4',
  user_id VARCHAR(36) NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  metadata JSON NULL,
  CONSTRAINT chk_actuator_type CHECK (actuator_type IN ('led', 'pump', 'fan1', 'fan2')),
  CONSTRAINT chk_actuator_action CHECK (action IN ('on', 'off', 'set')),
  CONSTRAINT chk_actuator_value CHECK (value IS NULL OR (value >= 0 AND value <= 100)),
  KEY idx_actuator_control_type_time (actuator_type, created_at DESC)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS actuator_status (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actuator_type VARCHAR(20) NOT NULL,
  state TINYINT(1) NOT NULL DEFAULT 0,
  value TINYINT UNSIGNED NULL,
  device_id VARCHAR(50) NOT NULL DEFAULT 'arduino_uno_r4',
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  last_control_id BIGINT NULL,
  UNIQUE KEY uk_actuator_type (actuator_type),
  CONSTRAINT chk_actuator_status_type CHECK (actuator_type IN ('led', 'pump', 'fan1', 'fan2'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS system_settings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(50) NOT NULL,
  setting_value JSON NOT NULL,
  description TEXT NULL,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  updated_by VARCHAR(36) NULL,
  UNIQUE KEY uk_setting_key (setting_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sensor_thresholds (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  sensor_type VARCHAR(20) NOT NULL,
  min_value DECIMAL(10, 2) NULL,
  max_value DECIMAL(10, 2) NULL,
  warning_min DECIMAL(10, 2) NULL,
  warning_max DECIMAL(10, 2) NULL,
  device_id VARCHAR(50) NOT NULL DEFAULT 'arduino_uno_r4',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  updated_by VARCHAR(36) NULL,
  UNIQUE KEY uk_sensor_device (sensor_type, device_id)
) ENGINE=InnoDB;

INSERT IGNORE INTO actuator_status (actuator_type, state, value, device_id) VALUES
  ('led', 0, 0, 'arduino_uno_r4'),
  ('pump', 0, 0, 'arduino_uno_r4'),
  ('fan1', 0, 0, 'arduino_uno_r4'),
  ('fan2', 0, 0, 'arduino_uno_r4');

INSERT IGNORE INTO system_settings (setting_key, setting_value, description) VALUES
  ('sensor_collection_interval', JSON_QUOTE('5'), 'Sensor poll interval (seconds)'),
  ('data_retention_days', JSON_QUOTE('90'), 'Data retention (days)'),
  ('auto_control_enabled', CAST('false' AS JSON), 'Auto control enabled');
