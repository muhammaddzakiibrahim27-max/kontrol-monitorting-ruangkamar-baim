import {
  Box,
  LampCeiling,
  LampDesk,
  Pause,
  Play,
  SunMoon,
  Trash2,
  Wind,
} from 'lucide-react';
import { computePowerBreakdown } from '../store/roomStore';
import type { DeviceId, MonitoringSample, MonitoringState, RoomState } from '../types/room';

interface MonitoringPanelProps {
  state: RoomState;
  monitoring: MonitoringState;
  onToggleMonitoring: () => void;
  onSetSampleInterval: (sec: 1 | 2 | 5) => void;
  onClearMonitoring: () => void;
  onToggleDevice: (id: DeviceId) => void;
  onInspectIn3D: (id: DeviceId) => void;
}

const SAMPLE_INTERVALS: Array<1 | 2 | 5> = [1, 2, 5];

function buildSparklinePath(
  samples: MonitoringSample[],
  accessor: (s: MonitoringSample) => number,
  minVal: number,
  maxVal: number,
  width: number,
  height: number,
): string {
  if (samples.length === 0) return '';
  if (samples.length === 1) {
    const y = height - ((accessor(samples[0]) - minVal) / Math.max(maxVal - minVal, 0.5)) * (height - 16) - 8;
    const clampedY = Math.min(height - 6, Math.max(6, y));
    return `M 0 ${clampedY.toFixed(1)} L ${width} ${clampedY.toFixed(1)}`;
  }
  const range = Math.max(maxVal - minVal, 0.5);
  return samples
    .map((s, idx) => {
      const x = (idx / (samples.length - 1)) * width;
      const norm = (accessor(s) - minVal) / range;
      const y = height - Math.min(1, Math.max(0, norm)) * (height - 16) - 8;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

export function MonitoringPanel({
  state,
  monitoring,
  onToggleMonitoring,
  onSetSampleInterval,
  onClearMonitoring,
  onToggleDevice,
  onInspectIn3D,
}: MonitoringPanelProps) {
  const power = computePowerBreakdown(state);
  const maxReferenceW = 850;
  const totalPct = Math.min(100, Math.round((power.totalW / maxReferenceW) * 100));

  const tempDiff = Number((state.room.temp - state.ac.targetTemp).toFixed(1));
  const thermalStatus = !state.ac.on
    ? 'AC mati · Menuju suhu alami 30,0 °C'
    : state.ac.mode === 'fan'
      ? 'Mode kipas · Sirkulasi udara'
      : Math.abs(tempDiff) <= 0.2
        ? 'Stabil pada suhu target'
        : tempDiff > 0
          ? 'Sedang mendinginkan ruangan'
          : 'Menyesuaikan suhu naik';

  const luxValue = state.room.timeOfDay === 'day' ? 480 : 12;

  const tempPath = buildSparklinePath(
    monitoring.samples,
    (s) => s.temp,
    16,
    31,
    560,
    150,
  );
  const powerPath = buildSparklinePath(
    monitoring.samples,
    (s) => s.powerW,
    0,
    850,
    560,
    150,
  );

  const devicesRows = [
    {
      id: 'lamp1' as DeviceId,
      name: 'Lampu 1 · Plafon',
      statusText: state.lamp1.on ? `Nyala (${state.lamp1.brightness}%)` : 'Mati',
      wattText: `${power.lamp1W} W`,
      active: state.lamp1.on,
      icon: LampCeiling,
    },
    {
      id: 'lamp2' as DeviceId,
      name: 'Lampu 2 · Meja Belajar',
      statusText: state.lamp2.on ? `Nyala (${state.lamp2.brightness}%)` : 'Mati',
      wattText: `${power.lamp2W} W`,
      active: state.lamp2.on,
      icon: LampDesk,
    },
    {
      id: 'ac' as DeviceId,
      name: 'AC Kamar',
      statusText: state.ac.on ? `Nyala (${state.ac.targetTemp} °C)` : 'Mati',
      wattText: `${power.acW} W`,
      active: state.ac.on,
      icon: Wind,
    },
    {
      id: 'lightSensor' as DeviceId,
      name: 'Sensor Cahaya (LDR)',
      statusText: state.room.lightSensor
        ? `Aktif (${luxValue} lx)`
        : `Nonaktif (${luxValue} lx)`,
      wattText: '< 1 W',
      active: state.room.lightSensor,
      icon: SunMoon,
    },
  ];

  return (
    <div className="h-full w-full overflow-y-auto bg-[#1b2029] p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header & Kontrol Pemantauan */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-50 md:text-xl">
              Monitoring Ruang Kamar
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 md:text-sm">
              Pemantauan daya listrik, suhu ruangan simulasi, sensor cahaya, dan riwayat aktivitas perangkat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleMonitoring}
              aria-pressed={monitoring.active}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 md:min-h-[36px] ${
                monitoring.active
                  ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                  : 'bg-[#252d3b] text-slate-200 hover:bg-[#303a4b]'
              }`}
            >
              {monitoring.active ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Jeda Pemantauan</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lanjutkan Pemantauan</span>
                </>
              )}
            </button>

            <div
              className="inline-flex items-center gap-1 rounded-lg bg-[#222936] p-1"
              role="group"
              aria-label="Interval pencatatan sampel"
            >
              <span className="px-2 text-xs text-slate-400">Interval:</span>
              {SAMPLE_INTERVALS.map((sec) => {
                const selected = monitoring.sampleIntervalSec === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onSetSampleInterval(sec)}
                    aria-pressed={selected}
                    className={`min-h-[36px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 md:min-h-[30px] ${
                      selected
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {sec} dtk
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClearMonitoring}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#222936] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-[#2b3444] hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 md:min-h-[36px]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Statistik</span>
            </button>
          </div>
        </div>

        {/* 4 Ringkasan KPI */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-[#212733] p-4">
            <div className="text-xs text-slate-400">Daya Aktif Saat Ini</div>
            <div className="font-mono-nums mt-1 text-2xl font-bold text-amber-300">
              {power.totalW} W
            </div>
            <div className="mt-2">
              <svg
                viewBox="0 0 100 4"
                preserveAspectRatio="none"
                className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800"
                role="progressbar"
                aria-valuenow={totalPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Persentase beban daya terhadap 850 watt"
              >
                <rect x="0" y="0" width={totalPct} height="4" rx="2" fill="#fbbf24" />
              </svg>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#212733] p-4">
            <div className="text-xs text-slate-400">Energi Sesi Ini</div>
            <div className="font-mono-nums mt-1 text-2xl font-bold text-slate-100">
              {monitoring.energyWh.toFixed(2)} Wh
            </div>
            <div className="mt-1.5 text-xs text-slate-400">
              Status: {monitoring.active ? 'Mencatat aktif' : 'Dijeda'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#212733] p-4">
            <div className="text-xs text-slate-400">Suhu Ruang (Simulasi)</div>
            <div className="font-mono-nums mt-1 text-2xl font-bold text-sky-300">
              {state.room.temp.toFixed(1)} °C
            </div>
            <div className="mt-1.5 text-xs text-slate-400">{thermalStatus}</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#212733] p-4">
            <div className="text-xs text-slate-400">Sensor Cahaya Luar</div>
            <div className="font-mono-nums mt-1 text-2xl font-bold text-emerald-300">
              {luxValue} lx
            </div>
            <div className="mt-1.5 text-xs text-slate-400">
              {state.room.timeOfDay === 'day' ? 'Pagi' : 'Malam'} ·{' '}
              {state.room.lightSensor ? 'Otomatis aktif' : 'Mode manual'}
            </div>
          </div>
        </div>

        {/* Grafik Tren & Status Perangkat */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Grafik Tren */}
          <div className="rounded-xl border border-slate-800 bg-[#212733] p-4 lg:col-span-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Grafik Tren Suhu & Konsumsi Daya
                </h3>
                <p className="text-xs text-slate-400">
                  Rekaman {monitoring.samples.length} sampel terbaru tiap {monitoring.sampleIntervalSec} detik
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="text-sky-300">Garis Biru: Suhu (°C)</span>
                <span className="text-amber-300">Garis Kuning: Daya (W)</span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800/80 bg-[#171c25] p-3">
              <svg
                viewBox="0 0 560 150"
                className="h-44 w-full overflow-visible"
                role="img"
                aria-label="Grafik tren suhu ruangan dan konsumsi daya listrik"
              >
                <line x1="0" y1="38" x2="560" y2="38" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
                <line x1="0" y1="75" x2="560" y2="75" stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
                <line x1="0" y1="112" x2="560" y2="112" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
                {powerPath && (
                  <path
                    d={powerPath}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {tempPath && (
                  <path
                    d={tempPath}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </svg>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-mono-nums">Rentang suhu: 16–31 °C</span>
                <span className="font-mono-nums">Rentang daya: 0–850 W</span>
              </div>
            </div>
          </div>

          {/* Kontrol & Status Perangkat Cepat */}
          <div className="rounded-xl border border-slate-800 bg-[#212733] p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-100">
              Status & Aksi Perangkat
            </h3>
            <div className="space-y-2.5">
              {devicesRows.map((d) => {
                const Icon = d.icon;
                return (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#171c25] px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          d.active ? 'text-amber-300' : 'text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-100">
                          {d.name}
                        </div>
                        <div className="font-mono-nums truncate text-[11px] text-slate-400">
                          {d.statusText} · {d.wattText}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleDevice(d.id)}
                        aria-pressed={d.active}
                        className={`min-h-[34px] rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                          d.active
                            ? 'bg-emerald-400/20 text-emerald-200 hover:bg-emerald-400/30'
                            : 'bg-slate-700/70 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {d.active ? 'Aktif' : 'Mati'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onInspectIn3D(d.id)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-[#242c3a] px-2 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-[#303a4c] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
                        title={`Lihat ${d.name} di RuangKamar 3D`}
                      >
                        <Box className="h-3 w-3" aria-hidden="true" />
                        <span>3D</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Riwayat Aktivitas */}
        <div className="rounded-xl border border-slate-800 bg-[#212733] p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Riwayat Aktivitas Perangkat
            </h3>
            <span className="font-mono-nums text-xs text-slate-400">
              {monitoring.logs.length} entri terakhir
            </span>
          </div>
          {monitoring.logs.length === 0 ? (
            <p className="text-xs text-slate-400">Belum ada aktivitas tercatat.</p>
          ) : (
            <ul className="divide-y divide-slate-800/80">
              {monitoring.logs.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-baseline gap-3 py-2 text-xs text-slate-200"
                >
                  <span className="font-mono-nums shrink-0 text-slate-400">
                    {entry.timeLabel}
                  </span>
                  <span>{entry.message}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
