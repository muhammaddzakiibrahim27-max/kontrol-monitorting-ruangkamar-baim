import {
  ChevronDown,
  ChevronUp,
  LampCeiling,
  LampDesk,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  SunMoon,
  Wind,
} from 'lucide-react';
import type {
  AcFanSpeed,
  AcMode,
  DeviceId,
  PresetId,
  RoomState,
  TimeOfDay,
} from '../types/room';

interface ControlDockProps {
  state: RoomState;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onHighlightDevice: (id: DeviceId | null) => void;
  onFocusDevice: (id: DeviceId) => void;
  onToggleLamp1: () => void;
  onSetLamp1Brightness: (val: number) => void;
  onSetLamp1ColorTemp: (kelvin: number) => void;
  onToggleLamp2: () => void;
  onSetLamp2Brightness: (val: number) => void;
  onToggleAc: () => void;
  onStepAcTemp: (delta: number) => void;
  onSetAcFan: (fan: AcFanSpeed) => void;
  onSetAcMode: (mode: AcMode) => void;
  onSetTimeOfDay: (time: TimeOfDay) => void;
  onToggleLightSensor: () => void;
  onApplyPreset: (preset: Exclude<PresetId, 'custom'>) => void;
  onResetAll: () => void;
}

const PRESETS: Array<{ id: Exclude<PresetId, 'custom'>; label: string }> = [
  { id: 'belajar', label: 'Belajar' },
  { id: 'santai', label: 'Santai' },
  { id: 'tidur', label: 'Tidur' },
];

const COLOR_TEMPS: Array<{ kelvin: number; label: string }> = [
  { kelvin: 2700, label: 'Hangat' },
  { kelvin: 4200, label: 'Netral' },
  { kelvin: 6500, label: 'Sejuk' },
];

const AC_MODES: Array<{ id: AcMode; label: string }> = [
  { id: 'cool', label: 'Dingin' },
  { id: 'fan', label: 'Kipas' },
  { id: 'auto', label: 'Auto' },
];

const AC_FANS: Array<{ id: AcFanSpeed; label: string }> = [
  { id: 'low', label: 'Rendah' },
  { id: 'medium', label: 'Sedang' },
  { id: 'high', label: 'Tinggi' },
  { id: 'auto', label: 'Auto' },
];

export function ControlDock({
  state,
  collapsed,
  onToggleCollapse,
  onHighlightDevice,
  onFocusDevice,
  onToggleLamp1,
  onSetLamp1Brightness,
  onSetLamp1ColorTemp,
  onToggleLamp2,
  onSetLamp2Brightness,
  onToggleAc,
  onStepAcTemp,
  onSetAcFan,
  onSetAcMode,
  onSetTimeOfDay,
  onToggleLightSensor,
  onApplyPreset,
  onResetAll,
}: ControlDockProps) {
  return (
    <section
      aria-label="Panel Kontrol Perangkat Kamar"
      className={`z-20 flex w-full flex-col transition-transform duration-200 ease-out md:fixed md:bottom-4 md:left-1/2 md:w-[min(960px,95vw)] md:-translate-x-1/2 ${
        collapsed ? 'md:translate-y-[calc(100%-36px)]' : 'md:translate-y-0'
      }`}
    >
      {/* Tombol lipat/buka kontrol */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-700/80 bg-[#171c25] px-4 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#202734] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          {collapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tampilkan Kontrol</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sembunyikan Kontrol</span>
            </>
          )}
        </button>
      </div>

      {/* Kontainer utama dock (tanpa backdrop-blur demi performa WebGL) */}
      {(!collapsed || typeof window === 'undefined') && (
        <div className="border-t border-slate-700/80 bg-[#171c25] p-3.5 shadow-2xl md:rounded-xl md:border md:p-4">
          {/* Bar atas: Preset suasana, Mode Pagi/Malam, Sensor Cahaya, dan Atur Ulang */}
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 pb-3">
            {/* Preset Suasana */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preset Suasana">
              <span className="mr-1 text-xs font-medium text-slate-400">Suasana:</span>
              {PRESETS.map((p) => {
                const active = state.preset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onApplyPreset(p.id)}
                    aria-pressed={active}
                    className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 md:min-h-[36px] md:py-1.5 ${
                      active
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-[#222936] text-slate-200 hover:bg-[#2b3444]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Mode Pagi/Malam, Sensor Cahaya & Atur Ulang */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-lg bg-[#222936] p-0.5"
                role="group"
                aria-label="Waktu Hari"
              >
                <button
                  type="button"
                  onClick={() => onSetTimeOfDay('day')}
                  aria-pressed={state.room.timeOfDay === 'day'}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 md:min-h-[32px] ${
                    state.room.timeOfDay === 'day'
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pagi</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetTimeOfDay('night')}
                  aria-pressed={state.room.timeOfDay === 'night'}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 md:min-h-[32px] ${
                    state.room.timeOfDay === 'night'
                      ? 'bg-indigo-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Malam</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleLightSensor}
                onMouseEnter={() => onHighlightDevice('lightSensor')}
                onMouseLeave={() => onHighlightDevice(null)}
                aria-pressed={state.room.lightSensor}
                aria-label={`Sensor cahaya otomatis ${state.room.lightSensor ? 'aktif' : 'nonaktif'}. Malam nyala otomatis, pagi mati otomatis.`}
                title="Malam: lampu otomatis menyala · Pagi: lampu otomatis mati"
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400 md:min-h-[34px] ${
                  state.room.lightSensor
                    ? 'border-emerald-500/50 bg-emerald-400/15 text-emerald-200 hover:bg-emerald-400/25'
                    : 'border-slate-700/80 bg-[#222936] text-slate-300 hover:bg-[#2b3444] hover:text-white'
                }`}
              >
                <SunMoon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sensor Cahaya: {state.room.lightSensor ? 'Aktif' : 'Mati'}</span>
              </button>

              <button
                type="button"
                onClick={onResetAll}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#222936] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#2b3444] hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 md:min-h-[34px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Atur Ulang</span>
              </button>
            </div>
          </div>

          {/* 3 Kartu Kontrol Perangkat */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {/* KARTU 1: LAMPU 1 (LAMPU UTAMA) */}
            <div
              onMouseEnter={() => onHighlightDevice('lamp1')}
              onMouseLeave={() => onHighlightDevice(null)}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#1e2430] p-3.5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onFocusDevice('lamp1')}
                  className="group flex min-w-0 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-amber-400"
                  title="Arahkan kamera ke Lampu Utama"
                >
                  <LampCeiling
                    className={`h-4 w-4 shrink-0 ${
                      state.lamp1.on ? 'text-amber-300' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-slate-100 group-hover:text-amber-200">
                      Lampu 1
                    </h2>
                    <p className="truncate text-xs text-slate-400">Lampu utama plafon</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onToggleLamp1}
                  aria-pressed={state.lamp1.on}
                  aria-label={`Lampu 1 saat ini ${state.lamp1.on ? 'Nyala' : 'Mati'}. Tekan untuk mengubah.`}
                  className={`min-h-[44px] min-w-[76px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 md:min-h-[36px] md:py-1.5 ${
                    state.lamp1.on
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'bg-slate-700/70 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {state.lamp1.on ? 'Nyala' : 'Mati'}
                </button>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label htmlFor="lamp1-brightness" className="text-slate-300">
                      Kecerahan
                    </label>
                    <span className="font-mono-nums font-semibold text-slate-100">
                      {state.lamp1.on ? `${state.lamp1.brightness}%` : 'Mati (0%)'}
                    </span>
                  </div>
                  <input
                    id="lamp1-brightness"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={state.lamp1.brightness}
                    disabled={!state.lamp1.on}
                    onChange={(e) => onSetLamp1Brightness(Number(e.target.value))}
                    className="room-slider h-9 w-full md:h-7"
                    aria-label="Kecerahan Lampu 1 dalam persen"
                  />
                </div>

                {/* Suhu warna cahaya 2700–6500 K */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs text-slate-400">Warna:</span>
                  <div className="flex items-center gap-1">
                    {COLOR_TEMPS.map((ct) => {
                      const selected = Math.abs(state.lamp1.colorTemp - ct.kelvin) < 600;
                      return (
                        <button
                          key={ct.kelvin}
                          type="button"
                          disabled={!state.lamp1.on}
                          onClick={() => onSetLamp1ColorTemp(ct.kelvin)}
                          aria-pressed={selected}
                          className={`min-h-[32px] rounded-md px-2 py-1 text-[11px] font-medium transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                            selected
                              ? 'bg-slate-200 text-slate-950'
                              : 'bg-[#262e3d] text-slate-300 hover:bg-[#313b4e]'
                          }`}
                        >
                          {ct.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* KARTU 2: LAMPU 2 (LAMPU BELAJAR) */}
            <div
              onMouseEnter={() => onHighlightDevice('lamp2')}
              onMouseLeave={() => onHighlightDevice(null)}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#1e2430] p-3.5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onFocusDevice('lamp2')}
                  className="group flex min-w-0 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-amber-400"
                  title="Arahkan kamera ke Lampu Belajar"
                >
                  <LampDesk
                    className={`h-4 w-4 shrink-0 ${
                      state.lamp2.on ? 'text-amber-300' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-slate-100 group-hover:text-amber-200">
                      Lampu 2
                    </h2>
                    <p className="truncate text-xs text-slate-400">Lampu belajar meja</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onToggleLamp2}
                  aria-pressed={state.lamp2.on}
                  aria-label={`Lampu 2 saat ini ${state.lamp2.on ? 'Nyala' : 'Mati'}. Tekan untuk mengubah.`}
                  className={`min-h-[44px] min-w-[76px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 md:min-h-[36px] md:py-1.5 ${
                    state.lamp2.on
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'bg-slate-700/70 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {state.lamp2.on ? 'Nyala' : 'Mati'}
                </button>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label htmlFor="lamp2-brightness" className="text-slate-300">
                      Kecerahan
                    </label>
                    <span className="font-mono-nums font-semibold text-slate-100">
                      {state.lamp2.on ? `${state.lamp2.brightness}%` : 'Mati (0%)'}
                    </span>
                  </div>
                  <input
                    id="lamp2-brightness"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={state.lamp2.brightness}
                    disabled={!state.lamp2.on}
                    onChange={(e) => onSetLamp2Brightness(Number(e.target.value))}
                    className="room-slider h-9 w-full md:h-7"
                    aria-label="Kecerahan Lampu 2 dalam persen"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">Sorot meja & buku</span>
                  <button
                    type="button"
                    onClick={() => {
                      onSetLamp2Brightness(100);
                      onFocusDevice('lamp2');
                    }}
                    className="min-h-[32px] rounded-md bg-[#262e3d] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-[#313b4e] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
                  >
                    Mode Fokus
                  </button>
                </div>
              </div>
            </div>

            {/* KARTU 3: AC (PENDINGIN RUANGAN) */}
            <div
              onMouseEnter={() => onHighlightDevice('ac')}
              onMouseLeave={() => onHighlightDevice(null)}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#1e2430] p-3.5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onFocusDevice('ac')}
                  className="group flex min-w-0 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-amber-400"
                  title="Arahkan kamera ke Unit AC"
                >
                  <Wind
                    className={`h-4 w-4 shrink-0 ${
                      state.ac.on ? 'text-sky-400' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-slate-100 group-hover:text-sky-200">
                      AC Kamar
                    </h2>
                    <p className="truncate text-xs text-slate-400">Target 16–30 °C</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onToggleAc}
                  aria-pressed={state.ac.on}
                  aria-label={`AC saat ini ${state.ac.on ? 'Nyala' : 'Mati'}. Tekan untuk mengubah.`}
                  className={`min-h-[44px] min-w-[76px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 md:min-h-[36px] md:py-1.5 ${
                    state.ac.on
                      ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                      : 'bg-slate-700/70 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {state.ac.on ? 'Nyala' : 'Mati'}
                </button>
              </div>

              <div className="space-y-2.5">
                {/* Stepper suhu target AC 16-30°C */}
                <div className="flex items-center justify-between gap-2 rounded-lg bg-[#161b23] px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={() => onStepAcTemp(-1)}
                    disabled={!state.ac.on || state.ac.targetTemp <= 16}
                    aria-label="Turunkan suhu target AC 1 derajat"
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#252d3c] text-slate-100 transition-colors hover:bg-[#313b4f] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-sky-400 md:h-8 md:w-8"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <div className="text-center">
                    <div className="font-mono-nums text-lg font-semibold leading-none text-slate-100">
                      {state.ac.on ? `${state.ac.targetTemp} °C` : '-- °C'}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {state.ac.on ? 'Suhu target' : 'AC nonaktif'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStepAcTemp(1)}
                    disabled={!state.ac.on || state.ac.targetTemp >= 30}
                    aria-label="Naikkan suhu target AC 1 derajat"
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#252d3c] text-slate-100 transition-colors hover:bg-[#313b4f] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-sky-400 md:h-8 md:w-8"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Mode & Kipas ringkas */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                  <div className="flex items-center gap-1" role="group" aria-label="Mode AC">
                    {AC_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={!state.ac.on}
                        onClick={() => onSetAcMode(m.id)}
                        aria-pressed={state.ac.mode === m.id}
                        className={`min-h-[28px] rounded px-2 py-0.5 font-medium transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          state.ac.mode === m.id
                            ? 'bg-sky-400/25 text-sky-200'
                            : 'bg-[#262e3d] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Kecepatan kipas AC"
                    disabled={!state.ac.on}
                    value={state.ac.fan}
                    onChange={(e) => onSetAcFan(e.target.value as AcFanSpeed)}
                    className="min-h-[28px] rounded bg-[#262e3d] px-2 py-0.5 text-[11px] font-medium text-slate-200 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    {AC_FANS.map((f) => (
                      <option key={f.id} value={f.id}>
                        Kipas: {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
