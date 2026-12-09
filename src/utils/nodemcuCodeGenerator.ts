export interface NodeMcuConfig {
  ssid: string;
  password: string;
  wifiMode: 'ap' | 'sta';
  lamp1Pin: string;
  lamp2Pin: string;
  acIrPin: string;
  ldrPin: string;
  voiceRxPin: string;
  voiceTxPin: string;
  voiceTriggerPin: string;
  ldrThreshold: number;
  defaultAcTemp: number;
  enableVoiceSensor: boolean;
  enableLightSensor: boolean;
}

export const DEFAULT_NODEMCU_CONFIG: NodeMcuConfig = {
  ssid: 'kelas alpha',
  password: 'abcd',
  wifiMode: 'ap',
  lamp1Pin: 'D1',
  lamp2Pin: 'D2',
  acIrPin: 'D5',
  ldrPin: 'A0',
  voiceRxPin: 'D6',
  voiceTxPin: 'D7',
  voiceTriggerPin: 'D8',
  ldrThreshold: 350,
  defaultAcTemp: 24,
  enableVoiceSensor: true,
  enableLightSensor: true,
};

export const PIN_TO_GPIO: Record<string, string> = {
  D0: 'GPIO16',
  D1: 'GPIO5',
  D2: 'GPIO4',
  D3: 'GPIO0',
  D4: 'GPIO2',
  D5: 'GPIO14',
  D6: 'GPIO12',
  D7: 'GPIO13',
  D8: 'GPIO15',
  A0: 'ADC0',
};

function sanitizeCString(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function generateNodeMcuCode(cfg: NodeMcuConfig): string {
  const ssidSafe = sanitizeCString(cfg.ssid);
  const passSafe = sanitizeCString(cfg.password);
  const isShortApPass = cfg.wifiMode === 'ap' && cfg.password.length > 0 && cfg.password.length < 8;

  return `/*
 * ============================================================
 * RuangKamar 3D — Firmware NodeMCU ESP8266
 * Mode WiFi : ${cfg.wifiMode === 'ap' ? 'Access Point (SoftAP)' : 'Station (Client WiFi)'}
 * SSID      : "${cfg.ssid}"
 * Sandi     : "${cfg.password}"
 * Fitur     : Kontrol Lampu 1, Lampu 2, AC (IR), Sensor Cahaya LDR, & Voice Sensor
 * ============================================================
 */

#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
${cfg.enableVoiceSensor ? '#include <SoftwareSerial.h>\n' : ''}
// --- Konfigurasi WiFi ---
const char* WIFI_SSID = "${ssidSafe}";
const char* WIFI_PASS = "${passSafe}";

// --- Pemetaan Pin NodeMCU ESP8266 ---
const uint8_t PIN_LAMP1_RELAY   = ${cfg.lamp1Pin};  // ${PIN_TO_GPIO[cfg.lamp1Pin] ?? cfg.lamp1Pin} - Relay Lampu Utama
const uint8_t PIN_LAMP2_RELAY   = ${cfg.lamp2Pin};  // ${PIN_TO_GPIO[cfg.lamp2Pin] ?? cfg.lamp2Pin} - Relay Lampu Belajar
const uint8_t PIN_AC_IR_LED     = ${cfg.acIrPin};   // ${PIN_TO_GPIO[cfg.acIrPin] ?? cfg.acIrPin} - Pemancar IR AC
const uint8_t PIN_LDR_SENSOR    = ${cfg.ldrPin};    // ${PIN_TO_GPIO[cfg.ldrPin] ?? cfg.ldrPin} - Sensor Cahaya (LDR)
${
  cfg.enableVoiceSensor
    ? `const uint8_t PIN_VOICE_RX      = ${cfg.voiceRxPin};  // ${PIN_TO_GPIO[cfg.voiceRxPin] ?? cfg.voiceRxPin} - TX Modul Voice Sensor -> RX NodeMCU
const uint8_t PIN_VOICE_TX      = ${cfg.voiceTxPin};  // ${PIN_TO_GPIO[cfg.voiceTxPin] ?? cfg.voiceTxPin} - RX Modul Voice Sensor <- TX NodeMCU
const uint8_t PIN_VOICE_TRIG    = ${cfg.voiceTriggerPin}; // ${PIN_TO_GPIO[cfg.voiceTriggerPin] ?? cfg.voiceTriggerPin} - Pin Trigger Digital Voice / Suara`
    : '// Voice Sensor dinonaktifkan pada konfigurasi ini'
}

// --- Parameter Otomasi ---
const int LDR_NIGHT_THRESHOLD   = ${cfg.ldrThreshold}; // Nilai <= threshold dianggap malam/gelap
bool lamp1On                    = true;
bool lamp2On                    = true;
bool acOn                       = true;
int  acTargetTemp               = ${cfg.defaultAcTemp};
bool lightSensorAuto            = ${cfg.enableLightSensor ? 'true' : 'false'};
bool lastIsNight                = false;

ESP8266WebServer server(80);
${cfg.enableVoiceSensor ? 'SoftwareSerial voiceSerial(PIN_VOICE_RX, PIN_VOICE_TX);' : ''}

void applyOutputs() {
  // Modul relay umumnya active-LOW (ubah ke HIGH/LOW sesuai tipe relay Anda)
  digitalWrite(PIN_LAMP1_RELAY, lamp1On ? LOW : HIGH);
  digitalWrite(PIN_LAMP2_RELAY, lamp2On ? LOW : HIGH);
}

void sendAcIrSignal(bool powerOn, int tempC) {
  // Placeholder sinyal IR untuk unit AC (gunakan library IRremoteESP8266 untuk merk spesifik)
  digitalWrite(PIN_AC_IR_LED, powerOn ? HIGH : LOW);
  delay(20);
  digitalWrite(PIN_AC_IR_LED, LOW);
  Serial.printf("[AC] Power=%s Target=%d C\\n", powerOn ? "ON" : "OFF", tempC);
}

${
  cfg.enableVoiceSensor
    ? `void handleVoiceCommandId(uint8_t cmdId) {
  // Pemetaan ID perintah Voice Recognition Module (Elechouse V3 / DFVoice)
  switch (cmdId) {
    case 0x01: // "Nyalakan Lampu 1"
      lamp1On = true;
      break;
    case 0x02: // "Matikan Lampu 1"
      lamp1On = false;
      break;
    case 0x03: // "Nyalakan Lampu 2"
      lamp2On = true;
      break;
    case 0x04: // "Matikan Lampu 2"
      lamp2On = false;
      break;
    case 0x05: // "Nyalakan AC"
      acOn = true;
      sendAcIrSignal(acOn, acTargetTemp);
      break;
    case 0x06: // "Matikan AC"
      acOn = false;
      sendAcIrSignal(acOn, acTargetTemp);
      break;
    case 0x07: // "Mode Belajar"
      lamp1On = false;
      lamp2On = true;
      acOn = true;
      acTargetTemp = 25;
      sendAcIrSignal(acOn, acTargetTemp);
      break;
    default:
      break;
  }
  applyOutputs();
}

void readVoiceSensor() {
  // 1. Pembacaan UART dari modul Voice Recognition
  if (voiceSerial.available() >= 1) {
    uint8_t cmd = voiceSerial.read();
    Serial.printf("[VOICE] Kode perintah diterima: 0x%02X\\n", cmd);
    handleVoiceCommandId(cmd);
  }

  // 2. Fallback trigger digital (misal sensor suara/tepuk tangan DO)
  static unsigned long lastTrigMs = 0;
  if (digitalRead(PIN_VOICE_TRIG) == HIGH && millis() - lastTrigMs > 600) {
    lastTrigMs = millis();
    lamp1On = !lamp1On;
    applyOutputs();
    Serial.println("[VOICE] Trigger digital mendeteksi suara -> Toggle Lampu 1");
  }
}`
    : ''
}

void readLightSensor() {
  if (!lightSensorAuto) return;
  int ldrValue = analogRead(PIN_LDR_SENSOR);
  bool isNight = (ldrValue <= LDR_NIGHT_THRESHOLD);

  if (isNight != lastIsNight) {
    lastIsNight = isNight;
    // Malam: lampu otomatis menyala · Pagi: lampu otomatis mati
    lamp1On = isNight;
    lamp2On = isNight;
    applyOutputs();
    Serial.printf("[LDR] Nilai=%d -> %s (Lampu otomatis %s)\\n",
                  ldrValue, isNight ? "MALAM" : "PAGI", isNight ? "NYALA" : "MATI");
  }
}

void sendCorsJson(const String& json) {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", json);
}

void handleStatus() {
  int ldrValue = analogRead(PIN_LDR_SENSOR);
  String json = "{";
  json += "\\"lamp1\\":" + String(lamp1On ? "true" : "false") + ",";
  json += "\\"lamp2\\":" + String(lamp2On ? "true" : "false") + ",";
  json += "\\"acOn\\":" + String(acOn ? "true" : "false") + ",";
  json += "\\"acTemp\\":" + String(acTargetTemp) + ",";
  json += "\\"lightSensorAuto\\":" + String(lightSensorAuto ? "true" : "false") + ",";
  json += "\\"ldrRaw\\":" + String(ldrValue);
  json += "}";
  sendCorsJson(json);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LAMP1_RELAY, OUTPUT);
  pinMode(PIN_LAMP2_RELAY, OUTPUT);
  pinMode(PIN_AC_IR_LED, OUTPUT);
${cfg.enableVoiceSensor ? '  pinMode(PIN_VOICE_TRIG, INPUT);\n  voiceSerial.begin(9600);' : ''}
  applyOutputs();

${
  cfg.wifiMode === 'ap'
    ? `  // Jalankan NodeMCU sebagai Access Point ("${ssidSafe}")
  WiFi.mode(WIFI_AP);
  ${
    isShortApPass
      ? `// Catatan: ESP8266 SoftAP WPA2 mensyaratkan sandi minimal 8 karakter pada hardware asli.
  // Sandi "${passSafe}" (< 8 karakter) mungkin ditolak SDK ESP8266 sehingga AP terbuka atau perlu >= 8 karakter.
  bool apReady = WiFi.softAP(WIFI_SSID, WIFI_PASS);`
      : `bool apReady = WiFi.softAP(WIFI_SSID, WIFI_PASS);`
  }
  Serial.println(apReady ? "[WIFI] Access Point aktif" : "[WIFI] Gagal membuat AP");
  Serial.print("[WIFI] IP Access Point: ");
  Serial.println(WiFi.softAPIP()); // Default: 192.168.4.1`
    : `  // Hubungkan NodeMCU ke Router WiFi
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");
  }
  Serial.print("\\n[WIFI] Terhubung, IP: ");
  Serial.println(WiFi.localIP());`
}

  server.on("/api/status", HTTP_GET, handleStatus);

  server.on("/api/lamp1", HTTP_GET, []() {
    if (server.hasArg("on")) {
      lamp1On = (server.arg("on") == "1" || server.arg("on") == "true");
    } else {
      lamp1On = !lamp1On;
    }
    applyOutputs();
    handleStatus();
  });

  server.on("/api/lamp2", HTTP_GET, []() {
    if (server.hasArg("on")) {
      lamp2On = (server.arg("on") == "1" || server.arg("on") == "true");
    } else {
      lamp2On = !lamp2On;
    }
    applyOutputs();
    handleStatus();
  });

  server.on("/api/ac", HTTP_GET, []() {
    if (server.hasArg("on")) {
      acOn = (server.arg("on") == "1" || server.arg("on") == "true");
    }
    if (server.hasArg("temp")) {
      int t = server.arg("temp").toInt();
      acTargetTemp = constrain(t, 16, 30);
    }
    sendAcIrSignal(acOn, acTargetTemp);
    handleStatus();
  });

  server.on("/api/sensor", HTTP_GET, []() {
    if (server.hasArg("auto")) {
      lightSensorAuto = (server.arg("auto") == "1" || server.arg("auto") == "true");
    }
    handleStatus();
  });

  server.begin();
  Serial.println("[HTTP] WebServer siap pada port 80");
}

void loop() {
  server.handleClient();
  readLightSensor();
${cfg.enableVoiceSensor ? '  readVoiceSensor();' : ''}
  delay(50);
}
`;
}
