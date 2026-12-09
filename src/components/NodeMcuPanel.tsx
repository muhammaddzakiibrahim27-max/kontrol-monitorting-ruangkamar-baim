import { useMemo, useState } from 'react';
import { Check, Copy, Download, Mic, Send, Wifi } from 'lucide-react';
import {
  DEFAULT_NODEMCU_CONFIG,
  generateNodeMcuCode,
  type NodeMcuConfig,
} from '../utils/nodemcuCodeGenerator';
import { NodeMcuWiringDiagram } from './NodeMcuWiringDiagram';

interface NodeMcuPanelProps {
  onRunVoiceCommand: (cmd: string) => { matched: boolean; feedback: string };
}

const PIN_OPTIONS_DIGITAL = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'];

const QUICK_VOICE_COMMANDS = [
  'Nyalakan Lampu 1',
  'Matikan Lampu 1',
  'Nyalakan Lampu 2',
  'AC 22',
  'Mode Belajar',
  'Mode Tidur',
];

export function NodeMcuPanel({ onRunVoiceCommand }: NodeMcuPanelProps) {
  const [config, setConfig] = useState<NodeMcuConfig>(DEFAULT_NODEMCU_CONFIG);
  const [copied, setCopied] = useState(false);
  const [voiceInput, setVoiceInput] = useState('');
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  const generatedCode = useMemo(() => generateNodeMcuCode(config), [config]);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(generatedCode);
      } else {
        const ta = document.createElement('textarea');
        ta.value = generatedCode;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = generatedCode;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        setCopied(false);
      }
    }
  };

  const handleDownload = () => {
    const blob = new Blob([generatedCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ruangkamar_nodemcu.ino';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const triggerVoice = (cmd: string) => {
    const res = onRunVoiceCommand(cmd);
    setVoiceFeedback(res.feedback);
  };

  const handleVoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceInput.trim()) return;
    triggerVoice(voiceInput);
    setVoiceInput('');
  };

  const shortApPassword =
    config.wifiMode === 'ap' && config.password.length > 0 && config.password.length < 8;

  return (
    <div className="h-full w-full overflow-y-auto bg-[#1b2029] p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-50 md:text-xl">
              Integrasi NodeMCU, Diagram Wiring & Voice Sensor
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 md:text-sm">
              Skema rangkaian ESP8266, generator firmware Access Point, dan simulator perintah Voice Sensor.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Wifi className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <span>
              {config.wifiMode === 'ap' ? 'SoftAP' : 'Station'}:{' '}
              <strong className="font-mono-nums text-slate-100">"{config.ssid}"</strong>
            </span>
          </div>
        </div>

        {/* Diagram Wiring */}
        <NodeMcuWiringDiagram config={config} />

        {/* Simulator Uji Perintah Voice Sensor */}
        <div className="rounded-xl border border-slate-800 bg-[#212733] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mic className="h-4 w-4 text-violet-300" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Simulator Voice Sensor (Terhubung ke RuangKamar 3D)
                </h3>
                <p className="text-xs text-slate-400">
                  Uji perintah suara untuk langsung mengubah kondisi lampu, AC, atau preset di scene 3D dan log Monitoring.
                </p>
              </div>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {QUICK_VOICE_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => triggerVoice(cmd)}
                className="min-h-[36px] rounded-lg border border-violet-500/30 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-100 transition-colors hover:bg-violet-500/25 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-400"
              >
                "{cmd}"
              </button>
            ))}
          </div>

          <form onSubmit={handleVoiceSubmit} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={voiceInput}
              onChange={(e) => setVoiceInput(e.target.value)}
              placeholder='Ketik perintah suara, misal: "nyalakan lampu 1" atau "ac 23"'
              aria-label="Ketik perintah suara untuk simulasi Voice Sensor"
              className="min-h-[44px] flex-1 rounded-lg border border-slate-700 bg-[#141922] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-violet-400 md:min-h-[38px]"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-violet-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-violet-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-300 md:min-h-[38px]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kirim Suara</span>
            </button>
          </form>

          {voiceFeedback && (
            <p aria-live="polite" className="mt-2.5 text-xs text-emerald-300">
              {voiceFeedback}
            </p>
          )}
        </div>

        {/* Konfigurasi & Generator Kode NodeMCU (.ino) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Form Konfigurasi */}
          <div className="space-y-3.5 rounded-xl border border-slate-800 bg-[#212733] p-4 lg:col-span-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Konfigurasi Firmware NodeMCU
              </h3>
              <p className="text-xs text-slate-400">
                Kode Arduino (.ino) diperbarui otomatis sesuai parameter di bawah.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <span className="mb-1 block font-medium text-slate-300">Mode WiFi</span>
                <div className="inline-flex rounded-lg bg-[#141922] p-1">
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, wifiMode: 'ap' }))}
                    aria-pressed={config.wifiMode === 'ap'}
                    className={`min-h-[34px] rounded-md px-3 py-1 font-medium transition-colors ${
                      config.wifiMode === 'ap'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Access Point (AP)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, wifiMode: 'sta' }))}
                    aria-pressed={config.wifiMode === 'sta'}
                    className={`min-h-[34px] rounded-md px-3 py-1 font-medium transition-colors ${
                      config.wifiMode === 'sta'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Station (Router)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="nm-ssid" className="mb-1 block font-medium text-slate-300">
                    Nama Access Point (SSID)
                  </label>
                  <input
                    id="nm-ssid"
                    type="text"
                    value={config.ssid}
                    onChange={(e) => setConfig((c) => ({ ...c, ssid: e.target.value }))}
                    className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#141922] px-3 py-1.5 text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400"
                  />
                </div>

                <div>
                  <label htmlFor="nm-pass" className="mb-1 block font-medium text-slate-300">
                    Sandi WiFi
                  </label>
                  <input
                    id="nm-pass"
                    type="text"
                    value={config.password}
                    onChange={(e) => setConfig((c) => ({ ...c, password: e.target.value }))}
                    className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#141922] px-3 py-1.5 text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-400"
                  />
                </div>
              </div>

              {shortApPassword && (
                <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] leading-relaxed text-amber-200">
                  Catatan teknis: Sandi <strong>"{config.password}"</strong> telah dimasukkan ke kode, namun standar WPA2 SoftAP pada hardware ESP8266 umumnya mensyaratkan minimal 8 karakter agar tidak otomatis terbuka.
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="nm-l1" className="mb-1 block font-medium text-slate-300">
                    Pin Relay Lampu 1
                  </label>
                  <select
                    id="nm-l1"
                    value={config.lamp1Pin}
                    onChange={(e) => setConfig((c) => ({ ...c, lamp1Pin: e.target.value }))}
                    className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#141922] px-2.5 py-1.5 text-slate-100"
                  >
                    {PIN_OPTIONS_DIGITAL.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="nm-l2" className="mb-1 block font-medium text-slate-300">
                    Pin Relay Lampu 2
                  </label>
                  <select
                    id="nm-l2"
                    value={config.lamp2Pin}
                    onChange={(e) => setConfig((c) => ({ ...c, lamp2Pin: e.target.value }))}
                    className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#141922] px-2.5 py-1.5 text-slate-100"
                  >
                    {PIN_OPTIONS_DIGITAL.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="nm-ir" className="mb-1 block font-medium text-slate-300">
                    Pin IR AC
                  </label>
                  <select
                    id="nm-ir"
                    value={config.acIrPin}
                    onChange={(e) => setConfig((c) => ({ ...c, acIrPin: e.target.value }))}
                    className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#141922] px-2.5 py-1.5 text-slate-100"
                  >
                    {PIN_OPTIONS_DIGITAL.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="nm-ldr" className="mb-1 block font-medium text-slate-300">
                    Ambang LDR Malam
                  </label>
                  <input
                    id="nm-ldr"
                    type="number"
                    min={50}
                    max={950}
                    value={config.ldrThreshold}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) {
                        setConfig((c) => ({ ...c, ldrThreshold: val }));
                      }
                    }}
                    onBlur={() =>
                      setConfig((c) => ({
                        ...c,
                        ldrThreshold: Math.min(950, Math.max(50, Math.round(c.ldrThreshold) || 350)),
                      }))
                    }
                    className="font-mono-nums min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#141922] px-2.5 py-1.5 text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="nm-vrx" className="mb-1 block font-medium text-slate-300">
                    Voice RX
                  </label>
                  <select
                    id="nm-vrx"
                    value={config.voiceRxPin}
                    onChange={(e) => setConfig((c) => ({ ...c, voiceRxPin: e.target.value }))}
                    className="min-h-[36px] w-full rounded-lg border border-slate-700 bg-[#141922] px-2 py-1 text-slate-100"
                  >
                    {PIN_OPTIONS_DIGITAL.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="nm-vtx" className="mb-1 block font-medium text-slate-300">
                    Voice TX
                  </label>
                  <select
                    id="nm-vtx"
                    value={config.voiceTxPin}
                    onChange={(e) => setConfig((c) => ({ ...c, voiceTxPin: e.target.value }))}
                    className="min-h-[36px] w-full rounded-lg border border-slate-700 bg-[#141922] px-2 py-1 text-slate-100"
                  >
                    {PIN_OPTIONS_DIGITAL.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="nm-vtrig" className="mb-1 block font-medium text-slate-300">
                    Voice DO
                  </label>
                  <select
                    id="nm-vtrig"
                    value={config.voiceTriggerPin}
                    onChange={(e) => setConfig((c) => ({ ...c, voiceTriggerPin: e.target.value }))}
                    className="min-h-[36px] w-full rounded-lg border border-slate-700 bg-[#141922] px-2 py-1 text-slate-100"
                  >
                    {PIN_OPTIONS_DIGITAL.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-slate-200">
                  <input
                    type="checkbox"
                    checked={config.enableVoiceSensor}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, enableVoiceSensor: e.target.checked }))
                    }
                    className="h-4 w-4 accent-violet-400"
                  />
                  <span>Sertakan Voice Sensor</span>
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-slate-200">
                  <input
                    type="checkbox"
                    checked={config.enableLightSensor}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, enableLightSensor: e.target.checked }))
                    }
                    className="h-4 w-4 accent-emerald-400"
                  />
                  <span>Otomasi Sensor Cahaya</span>
                </label>
              </div>
            </div>
          </div>

          {/* Pratinjau Kode Arduino (.ino) */}
          <div className="flex flex-col rounded-xl border border-slate-800 bg-[#212733] p-4 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Kode NodeMCU (.ino)
                </h3>
                <p className="font-mono-nums text-xs text-slate-400">
                  ruangkamar_nodemcu.ino · Siap unggah lewat Arduino IDE
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#273041] px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-[#323d52] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 md:min-h-[34px]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Salin Kode</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 md:min-h-[34px]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unduh .ino</span>
                </button>
              </div>
            </div>

            <pre className="font-mono-nums max-h-[420px] flex-1 overflow-auto rounded-lg border border-slate-800 bg-[#11151d] p-3.5 text-[11px] leading-relaxed text-slate-200">
              <code>{generatedCode}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
