import { useState } from 'react';
import { PIN_TO_GPIO, type NodeMcuConfig } from '../utils/nodemcuCodeGenerator';

type ModuleKey = 'nodemcu' | 'relay' | 'ir' | 'ldr' | 'voice';

interface NodeMcuWiringDiagramProps {
  config: NodeMcuConfig;
}

interface ModuleSpec {
  title: string;
  pins: string;
  voltage: string;
  desc: string;
}

export function NodeMcuWiringDiagram({ config }: NodeMcuWiringDiagramProps) {
  const [selectedModule, setSelectedModule] = useState<ModuleKey>('voice');

  const specs: Record<ModuleKey, ModuleSpec> = {
    nodemcu: {
      title: 'NodeMCU ESP8266 (ESP-12E)',
      pins: `AP: "${config.ssid}" · Sandi: "${config.password}"`,
      voltage: '3.3V Logic (Input USB 5V)',
      desc: 'Pengendali utama yang menjalankan Access Point WiFi, WebServer lokal, pembacaan LDR, kontrol relay/IR, dan modul Voice Sensor.',
    },
    relay: {
      title: 'Modul Relay 2-Channel (Lampu 1 & 2)',
      pins: `IN1 → ${config.lamp1Pin} (${PIN_TO_GPIO[config.lamp1Pin] ?? config.lamp1Pin}) · IN2 → ${config.lamp2Pin} (${PIN_TO_GPIO[config.lamp2Pin] ?? config.lamp2Pin})`,
      voltage: 'VCC 5V (VIN) · GND',
      desc: 'Saklar elektronik terisolasi optocoupler untuk memutus dan menyambungkan arus AC ke Lampu 1 (Plafon) dan Lampu 2 (Meja Belajar).',
    },
    ir: {
      title: 'Pemancar IR LED (Kontrol AC)',
      pins: `Sinyal → ${config.acIrPin} (${PIN_TO_GPIO[config.acIrPin] ?? config.acIrPin}) + Resistor 100Ω`,
      voltage: 'VCC 3.3V / 5V · GND',
      desc: 'Mengirimkan sinyal inframerah protokol AC untuk menyalakan, mematikan, serta mengatur suhu target 16–30 °C.',
    },
    ldr: {
      title: 'Sensor Cahaya (Modul LDR)',
      pins: `AO → ${config.ldrPin} (ADC0)`,
      voltage: 'VCC 3.3V · GND',
      desc: 'Membaca intensitas cahaya ruangan. Nilai <= ambang batas otomatis menyalakan lampu saat malam dan mematikannya saat pagi.',
    },
    voice: {
      title: 'Voice Sensor (Voice Recognition + Mic)',
      pins: `TX → ${config.voiceRxPin} (RX) · RX → ${config.voiceTxPin} (TX) · DO → ${config.voiceTriggerPin}`,
      voltage: 'VCC 3.3V / 5V · GND',
      desc: 'Mendeteksi perintah suara pengguna (seperti "Nyalakan Lampu 1", "Mode Belajar", "Matikan AC") via UART SoftwareSerial atau trigger digital.',
    },
  };

  const isDimmed = (mod: ModuleKey) => selectedModule !== 'nodemcu' && selectedModule !== mod;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#212733] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            Diagram Wiring NodeMCU ESP8266
          </h3>
          <p className="text-xs text-slate-400">
            Klik komponen pada diagram untuk melihat detail jalur pin dan tegangan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-rose-300">Merah: VCC</span>
          <span className="text-slate-500">·</span>
          <span className="text-slate-300">Abu: GND</span>
          <span className="text-slate-500">·</span>
          <span className="text-amber-300">Kuning: Relay</span>
          <span className="text-slate-500">·</span>
          <span className="text-sky-300">Biru: IR</span>
          <span className="text-slate-500">·</span>
          <span className="text-emerald-300">Hijau: LDR</span>
          <span className="text-slate-500">·</span>
          <span className="text-violet-300">Ungu: Voice Sensor</span>
        </div>
      </div>

      {/* Skema SVG Interaktif */}
      <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#141922] p-2">
        <svg
          viewBox="0 0 880 430"
          className="h-auto min-w-[680px] w-full select-none"
          role="img"
          aria-label="Diagram wiring NodeMCU ESP8266 terhubung ke Relay 2-Channel, Pemancar IR AC, Sensor Cahaya LDR, dan Voice Sensor"
        >
          {/* Grid latar halus */}
          <defs>
            <pattern id="wiring-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="rgba(148,163,184,0.06)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="880" height="430" fill="url(#wiring-grid)" rx="8" />

          {/* ================= JALUR KABEL ================= */}
          {/* Relay IN1 & IN2 -> NodeMCU D1, D2 */}
          <g opacity={isDimmed('relay') ? 0.25 : 1}>
            {/* VCC 5V (VIN) */}
            <path d="M 245 78 L 320 78 L 320 112 L 352 112" fill="none" stroke="#f43f5e" strokeWidth="2.5" />
            {/* GND */}
            <path d="M 245 102 L 306 102 L 306 138 L 352 138" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
            {/* IN1 -> D1 */}
            <path d="M 245 126 L 290 126 L 290 164 L 352 164" fill="none" stroke="#fbbf24" strokeWidth="2.8" />
            {/* IN2 -> D2 */}
            <path d="M 245 150 L 274 150 L 274 190 L 352 190" fill="none" stroke="#f59e0b" strokeWidth="2.8" />
          </g>

          {/* IR Transmitter -> NodeMCU D5 */}
          <g opacity={isDimmed('ir') ? 0.25 : 1}>
            {/* 3V3 */}
            <path d="M 245 294 L 326 294 L 326 242 L 352 242" fill="none" stroke="#f43f5e" strokeWidth="2.5" />
            {/* GND */}
            <path d="M 245 318 L 310 318 L 310 268 L 352 268" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
            {/* DATA -> D5 */}
            <path d="M 245 342 L 294 342 L 294 216 L 352 216" fill="none" stroke="#38bdf8" strokeWidth="2.8" />
          </g>

          {/* LDR Sensor -> NodeMCU A0 */}
          <g opacity={isDimmed('ldr') ? 0.25 : 1}>
            {/* 3V3 */}
            <path d="M 635 82 L 560 82 L 560 112 L 528 112" fill="none" stroke="#f43f5e" strokeWidth="2.5" />
            {/* GND */}
            <path d="M 635 106 L 574 106 L 574 138 L 528 138" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
            {/* AO -> A0 */}
            <path d="M 635 130 L 588 130 L 588 164 L 528 164" fill="none" stroke="#34d399" strokeWidth="2.8" />
          </g>

          {/* Voice Sensor -> NodeMCU D6, D7, D8 */}
          <g opacity={isDimmed('voice') ? 0.25 : 1}>
            {/* VCC */}
            <path d="M 635 268 L 556 268 L 556 190 L 528 190" fill="none" stroke="#f43f5e" strokeWidth="2.5" />
            {/* GND */}
            <path d="M 635 292 L 570 292 L 570 216 L 528 216" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
            {/* TX -> D6 */}
            <path d="M 635 316 L 584 316 L 584 242 L 528 242" fill="none" stroke="#a78bfa" strokeWidth="2.8" />
            {/* RX -> D7 */}
            <path d="M 635 340 L 598 340 L 598 268 L 528 268" fill="none" stroke="#c084fc" strokeWidth="2.8" />
            {/* DO -> D8 */}
            <path d="M 635 364 L 612 364 L 612 294 L 528 294" fill="none" stroke="#e879f9" strokeWidth="2.5" strokeDasharray="5 3" />
          </g>

          {/* ================= NODEMCU ESP8266 TENGAH ================= */}
          <g
            onClick={() => setSelectedModule('nodemcu')}
            className="cursor-pointer"
          >
            <rect
              x="352"
              y="62"
              width="176"
              height="306"
              rx="12"
              fill="#1e293b"
              stroke={selectedModule === 'nodemcu' ? '#fbbf24' : '#475569'}
              strokeWidth={selectedModule === 'nodemcu' ? '2.5' : '1.5'}
            />
            {/* Modul WiFi ESP-12E */}
            <rect x="384" y="84" width="112" height="84" rx="6" fill="#0f172a" stroke="#334155" />
            <text x="440" y="118" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700">
              ESP-12E
            </text>
            <text x="440" y="136" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="600">
              AP: {config.ssid.slice(0, 14)}
            </text>
            <text x="440" y="152" textAnchor="middle" fill="#94a3b8" fontSize="9">
              NodeMCU v3
            </text>

            {/* Port USB di bawah */}
            <rect x="415" y="346" width="50" height="26" rx="4" fill="#64748b" />
            <text x="440" y="363" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="700">
              USB 5V
            </text>

            {/* Pin Kiri */}
            {[
              { y: 112, label: 'VIN (5V)', color: '#f43f5e' },
              { y: 138, label: 'GND', color: '#94a3b8' },
              { y: 164, label: `${config.lamp1Pin} (${PIN_TO_GPIO[config.lamp1Pin] ?? config.lamp1Pin})`, color: '#fbbf24' },
              { y: 190, label: `${config.lamp2Pin} (${PIN_TO_GPIO[config.lamp2Pin] ?? config.lamp2Pin})`, color: '#f59e0b' },
              { y: 216, label: `${config.acIrPin} (${PIN_TO_GPIO[config.acIrPin] ?? config.acIrPin})`, color: '#38bdf8' },
              { y: 242, label: '3V3', color: '#f43f5e' },
              { y: 268, label: 'GND', color: '#94a3b8' },
            ].map((pin) => (
              <g key={`${pin.y}-${pin.label}`}>
                <circle cx="352" cy={pin.y} r="4.5" fill={pin.color} />
                <text x="363" y={pin.y + 3.5} fill="#cbd5e1" fontSize="10" fontFamily="monospace">
                  {pin.label}
                </text>
              </g>
            ))}

            {/* Pin Kanan */}
            {[
              { y: 112, label: '3V3', color: '#f43f5e' },
              { y: 138, label: 'GND', color: '#94a3b8' },
              { y: 164, label: `${config.ldrPin} (ADC0)`, color: '#34d399' },
              { y: 190, label: '3V3', color: '#f43f5e' },
              { y: 216, label: 'GND', color: '#94a3b8' },
              { y: 242, label: `${config.voiceRxPin} (RX)`, color: '#a78bfa' },
              { y: 268, label: `${config.voiceTxPin} (TX)`, color: '#c084fc' },
              { y: 294, label: `${config.voiceTriggerPin} (DO)`, color: '#e879f9' },
            ].map((pin) => (
              <g key={`r-${pin.y}-${pin.label}`}>
                <circle cx="528" cy={pin.y} r="4.5" fill={pin.color} />
                <text
                  x="517"
                  y={pin.y + 3.5}
                  textAnchor="end"
                  fill="#cbd5e1"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {pin.label}
                </text>
              </g>
            ))}
          </g>

          {/* ================= KIRI ATAS: RELAY 2-CHANNEL ================= */}
          <g onClick={() => setSelectedModule('relay')} className="cursor-pointer">
            <rect
              x="28"
              y="44"
              width="217"
              height="132"
              rx="10"
              fill="#1b2434"
              stroke={selectedModule === 'relay' ? '#fbbf24' : '#334155'}
              strokeWidth={selectedModule === 'relay' ? '2.5' : '1.5'}
            />
            <text x="44" y="66" fill="#fbbf24" fontSize="12" fontWeight="700">
              Relay 2-Channel
            </text>
            <text x="44" y="84" fill="#94a3b8" fontSize="10">
              CH1: Lampu 1 · CH2: Lampu 2
            </text>
            <rect x="44" y="98" width="66" height="54" rx="5" fill="#0f172a" stroke="#475569" />
            <text x="77" y="122" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600">
              Lampu 1
            </text>
            <text x="77" y="138" textAnchor="middle" fill="#fbbf24" fontSize="9">
              Plafon
            </text>
            <rect x="120" y="98" width="66" height="54" rx="5" fill="#0f172a" stroke="#475569" />
            <text x="153" y="122" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600">
              Lampu 2
            </text>
            <text x="153" y="138" textAnchor="middle" fill="#fbbf24" fontSize="9">
              Belajar
            </text>

            {[
              { y: 78, label: 'VCC', color: '#f43f5e' },
              { y: 102, label: 'GND', color: '#94a3b8' },
              { y: 126, label: 'IN1', color: '#fbbf24' },
              { y: 150, label: 'IN2', color: '#f59e0b' },
            ].map((p) => (
              <g key={`rl-${p.label}`}>
                <circle cx="245" cy={p.y} r="4" fill={p.color} />
                <text x="235" y={p.y + 3} textAnchor="end" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
                  {p.label}
                </text>
              </g>
            ))}
          </g>

          {/* ================= KIRI BAWAH: IR TRANSMITTER AC ================= */}
          <g onClick={() => setSelectedModule('ir')} className="cursor-pointer">
            <rect
              x="28"
              y="246"
              width="217"
              height="122"
              rx="10"
              fill="#1b2434"
              stroke={selectedModule === 'ir' ? '#38bdf8' : '#334155'}
              strokeWidth={selectedModule === 'ir' ? '2.5' : '1.5'}
            />
            <text x="44" y="270" fill="#38bdf8" fontSize="12" fontWeight="700">
              IR Transmitter (KY-005)
            </text>
            <text x="44" y="288" fill="#94a3b8" fontSize="10">
              Kontrol Unit AC (16–30 °C)
            </text>
            <circle cx="84" cy="326" r="18" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <circle cx="84" cy="326" r="7" fill="#38bdf8" opacity="0.7" />
            <text x="114" y="324" fill="#cbd5e1" fontSize="10">
              LED Inframerah
            </text>
            <text x="114" y="339" fill="#94a3b8" fontSize="9">
              Arahkan ke AC
            </text>

            {[
              { y: 294, label: 'VCC', color: '#f43f5e' },
              { y: 318, label: 'GND', color: '#94a3b8' },
              { y: 342, label: 'DAT', color: '#38bdf8' },
            ].map((p) => (
              <g key={`ir-${p.label}`}>
                <circle cx="245" cy={p.y} r="4" fill={p.color} />
                <text x="235" y={p.y + 3} textAnchor="end" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
                  {p.label}
                </text>
              </g>
            ))}
          </g>

          {/* ================= KANAN ATAS: SENSOR CAHAYA LDR ================= */}
          <g onClick={() => setSelectedModule('ldr')} className="cursor-pointer">
            <rect
              x="635"
              y="44"
              width="217"
              height="118"
              rx="10"
              fill="#1b2434"
              stroke={selectedModule === 'ldr' ? '#34d399' : '#334155'}
              strokeWidth={selectedModule === 'ldr' ? '2.5' : '1.5'}
            />
            <text x="686" y="68" fill="#34d399" fontSize="12" fontWeight="700">
              Sensor Cahaya (LDR)
            </text>
            <text x="686" y="86" fill="#94a3b8" fontSize="10">
              Otomasi Malam Nyala / Pagi Mati
            </text>
            <circle cx="752" cy="122" r="16" fill="#0f172a" stroke="#34d399" strokeWidth="1.5" />
            <path d="M 744 122 Q 752 112 760 122 Q 752 132 744 122" fill="none" stroke="#fbbf24" strokeWidth="2" />

            {[
              { y: 82, label: 'VCC', color: '#f43f5e' },
              { y: 106, label: 'GND', color: '#94a3b8' },
              { y: 130, label: 'AO', color: '#34d399' },
            ].map((p) => (
              <g key={`ldr-${p.label}`}>
                <circle cx="635" cy={p.y} r="4" fill={p.color} />
                <text x="645" y={p.y + 3} fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
                  {p.label}
                </text>
              </g>
            ))}
          </g>

          {/* ================= KANAN BAWAH: VOICE SENSOR ================= */}
          <g onClick={() => setSelectedModule('voice')} className="cursor-pointer">
            <rect
              x="635"
              y="230"
              width="217"
              height="158"
              rx="10"
              fill="#1b2434"
              stroke={selectedModule === 'voice' ? '#a78bfa' : '#334155'}
              strokeWidth={selectedModule === 'voice' ? '2.5' : '1.5'}
            />
            <text x="686" y="254" fill="#c4b5fd" fontSize="12" fontWeight="700">
              Voice Sensor Module
            </text>
            <text x="686" y="272" fill="#94a3b8" fontSize="10">
              Voice Recognition + Mic
            </text>

            {/* Ikon Mikrofon pada modul */}
            <rect x="742" y="294" width="24" height="36" rx="12" fill="#0f172a" stroke="#a78bfa" strokeWidth="1.8" />
            <line x1="754" y1="330" x2="754" y2="344" stroke="#a78bfa" strokeWidth="2" />
            <line x1="744" y1="344" x2="764" y2="344" stroke="#a78bfa" strokeWidth="2" />
            <text x="754" y="364" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">
              Perintah Suara (9600 bps)
            </text>

            {[
              { y: 268, label: 'VCC', color: '#f43f5e' },
              { y: 292, label: 'GND', color: '#94a3b8' },
              { y: 316, label: 'TXD', color: '#a78bfa' },
              { y: 340, label: 'RXD', color: '#c084fc' },
              { y: 364, label: 'DO', color: '#e879f9' },
            ].map((p) => (
              <g key={`vs-${p.label}`}>
                <circle cx="635" cy={p.y} r="4" fill={p.color} />
                <text x="645" y={p.y + 3} fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">
                  {p.label}
                </text>
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Kartu detail modul yang dipilih */}
      <div className="mt-3 rounded-lg border border-slate-800 bg-[#171c25] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-slate-100">
            {specs[selectedModule].title}
          </h4>
          <span className="font-mono-nums text-[11px] text-amber-300">
            {specs[selectedModule].voltage}
          </span>
        </div>
        <div className="font-mono-nums mt-1 text-[11px] text-sky-300">
          {specs[selectedModule].pins}
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {specs[selectedModule].desc}
        </p>
      </div>
    </div>
  );
}
