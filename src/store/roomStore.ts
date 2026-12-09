import { useCallback, useEffect, useRef, useState } from 'react';
import { deviceAdapter } from '../services/deviceAdapter';
import type {
  AcFanSpeed,
  AcMode,
  ActivityLogEntry,
  DeviceId,
  MonitoringState,
  PowerBreakdown,
  PresetId,
  RoomState,
  TimeOfDay,
} from '../types/room';

const STORAGE_KEY = 'ruangkamar3d_state_v1';
const AMBIENT_TEMP = 30.0;
const MIN_AC_TEMP = 16;
const MAX_AC_TEMP = 30;
const MAX_SAMPLES = 24;
const MAX_LOGS = 12;

export const DEFAULT_ROOM_STATE: RoomState = {
  lamp1: {
    on: true,
    brightness: 80,
    colorTemp: 3500,
  },
  lamp2: {
    on: true,
    brightness: 100,
  },
  ac: {
    on: true,
    targetTemp: 24,
    fan: 'auto',
    mode: 'cool',
  },
  room: {
    temp: 30.0,
    timeOfDay: 'night',
    lightSensor: true,
  },
  preset: 'custom',
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null;
}

export function computePowerBreakdown(state: RoomState): PowerBreakdown {
  const lamp1W = state.lamp1.on
    ? Math.round((state.lamp1.brightness / 100) * 18)
    : 0;
  const lamp2W = state.lamp2.on
    ? Math.round((state.lamp2.brightness / 100) * 9)
    : 0;

  let acW = 0;
  if (state.ac.on) {
    if (state.ac.mode === 'fan') {
      acW = state.ac.fan === 'high' ? 55 : state.ac.fan === 'low' ? 30 : 42;
    } else {
      const tempDiff = Math.max(0, state.room.temp - state.ac.targetTemp);
      const fanExtra =
        state.ac.fan === 'high' ? 85 : state.ac.fan === 'low' ? 20 : 50;
      const coolingLoad =
        tempDiff > 0.3
          ? 280 + Math.min(tempDiff, 10) * 38 + (30 - state.ac.targetTemp) * 8
          : 95;
      acW = Math.round(coolingLoad + fanExtra);
    }
  }

  return {
    lamp1W,
    lamp2W,
    acW,
    totalW: lamp1W + lamp2W + acW,
  };
}

function formatTimeLabel(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function loadInitialState(): RoomState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ROOM_STATE;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return DEFAULT_ROOM_STATE;

    const lamp1Raw = isRecord(parsed.lamp1) ? parsed.lamp1 : {};
    const lamp2Raw = isRecord(parsed.lamp2) ? parsed.lamp2 : {};
    const acRaw = isRecord(parsed.ac) ? parsed.ac : {};
    const roomRaw = isRecord(parsed.room) ? parsed.room : {};

    const validFans: AcFanSpeed[] = ['low', 'medium', 'high', 'auto'];
    const validModes: AcMode[] = ['cool', 'fan', 'auto'];
    const validTimes: TimeOfDay[] = ['day', 'night'];
    const validPresets: PresetId[] = ['belajar', 'santai', 'tidur', 'custom'];

    return {
      lamp1: {
        on: typeof lamp1Raw.on === 'boolean' ? lamp1Raw.on : DEFAULT_ROOM_STATE.lamp1.on,
        brightness:
          typeof lamp1Raw.brightness === 'number' && Number.isFinite(lamp1Raw.brightness)
            ? clamp(Math.round(lamp1Raw.brightness), 0, 100)
            : DEFAULT_ROOM_STATE.lamp1.brightness,
        colorTemp:
          typeof lamp1Raw.colorTemp === 'number' && Number.isFinite(lamp1Raw.colorTemp)
            ? clamp(Math.round(lamp1Raw.colorTemp), 2700, 6500)
            : DEFAULT_ROOM_STATE.lamp1.colorTemp,
      },
      lamp2: {
        on: typeof lamp2Raw.on === 'boolean' ? lamp2Raw.on : DEFAULT_ROOM_STATE.lamp2.on,
        brightness:
          typeof lamp2Raw.brightness === 'number' && Number.isFinite(lamp2Raw.brightness)
            ? clamp(Math.round(lamp2Raw.brightness), 0, 100)
            : DEFAULT_ROOM_STATE.lamp2.brightness,
      },
      ac: {
        on: typeof acRaw.on === 'boolean' ? acRaw.on : DEFAULT_ROOM_STATE.ac.on,
        targetTemp:
          typeof acRaw.targetTemp === 'number' && Number.isFinite(acRaw.targetTemp)
            ? clamp(Math.round(acRaw.targetTemp), MIN_AC_TEMP, MAX_AC_TEMP)
            : DEFAULT_ROOM_STATE.ac.targetTemp,
        fan: validFans.includes(acRaw.fan as AcFanSpeed)
          ? (acRaw.fan as AcFanSpeed)
          : DEFAULT_ROOM_STATE.ac.fan,
        mode: validModes.includes(acRaw.mode as AcMode)
          ? (acRaw.mode as AcMode)
          : DEFAULT_ROOM_STATE.ac.mode,
      },
      room: {
        temp:
          typeof roomRaw.temp === 'number' && Number.isFinite(roomRaw.temp)
            ? clamp(Number(roomRaw.temp.toFixed(1)), 16, 35)
            : DEFAULT_ROOM_STATE.room.temp,
        timeOfDay: validTimes.includes(roomRaw.timeOfDay as TimeOfDay)
          ? (roomRaw.timeOfDay as TimeOfDay)
          : DEFAULT_ROOM_STATE.room.timeOfDay,
        lightSensor:
          typeof roomRaw.lightSensor === 'boolean'
            ? roomRaw.lightSensor
            : DEFAULT_ROOM_STATE.room.lightSensor,
      },
      preset: validPresets.includes(parsed.preset as PresetId)
        ? (parsed.preset as PresetId)
        : DEFAULT_ROOM_STATE.preset,
    };
  } catch {
    return DEFAULT_ROOM_STATE;
  }
}

function persistState(state: RoomState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan kegagalan penyimpanan lokal agar aplikasi tetap berjalan normal
  }
}

export function useRoomStore() {
  const [state, setState] = useState<RoomState>(loadInitialState);
  const stateRef = useRef<RoomState>(state);
  stateRef.current = state;

  const [monitoring, setMonitoring] = useState<MonitoringState>(() => {
    const initial = loadInitialState();
    const power = computePowerBreakdown(initial);
    const now = Date.now();
    return {
      active: true,
      sampleIntervalSec: 2,
      energyWh: 0,
      samples: [
        {
          timestamp: now,
          temp: initial.room.temp,
          powerW: power.totalW,
          lux: initial.room.timeOfDay === 'day' ? 480 : 12,
        },
      ],
      logs: [
        {
          id: `init-${now}`,
          timeLabel: formatTimeLabel(now),
          message: 'Pemantauan kamar dimulai',
        },
      ],
    };
  });

  const appendLog = useCallback((message: string) => {
    const now = Date.now();
    const entry: ActivityLogEntry = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      timeLabel: formatTimeLabel(now),
      message,
    };
    setMonitoring((prev) => ({
      ...prev,
      logs: [entry, ...prev.logs].slice(0, MAX_LOGS),
    }));
  }, []);

  useEffect(() => {
    persistState(state);
  }, [state]);

  // Simulasi suhu ruangan (~0.5 °C per 10 detik) dan integrasi energi Wh
  useEffect(() => {
    const timer = window.setInterval(() => {
      setState((prev) => {
        const goal = prev.ac.on
          ? prev.ac.mode === 'fan'
            ? Math.min(AMBIENT_TEMP, Math.max(prev.ac.targetTemp + 2, 27.5))
            : prev.ac.targetTemp
          : AMBIENT_TEMP;

        const diff = goal - prev.room.temp;
        if (Math.abs(diff) < 0.02) {
          if (prev.room.temp === goal) return prev;
          return {
            ...prev,
            room: { ...prev.room, temp: Number(goal.toFixed(1)) },
          };
        }

        const fanFactor =
          prev.ac.on && prev.ac.fan === 'high'
            ? 0.07
            : prev.ac.on && prev.ac.fan === 'low'
              ? 0.035
              : 0.05;

        const step = Math.sign(diff) * Math.min(Math.abs(diff), fanFactor);
        const nextTemp = Number((prev.room.temp + step).toFixed(2));
        return {
          ...prev,
          room: { ...prev.room, temp: nextTemp },
        };
      });

      setMonitoring((prevMon) => {
        if (!prevMon.active) return prevMon;
        const p = computePowerBreakdown(stateRef.current);
        return {
          ...prevMon,
          energyWh: prevMon.energyWh + p.totalW / 3600,
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  // Pencatatan sampel grafik tren sesuai interval monitoring yang dipilih
  useEffect(() => {
    if (!monitoring.active) return;

    const intervalMs = monitoring.sampleIntervalSec * 1000;
    const sampler = window.setInterval(() => {
      const s = stateRef.current;
      const p = computePowerBreakdown(s);
      const sample = {
        timestamp: Date.now(),
        temp: Number(s.room.temp.toFixed(1)),
        powerW: p.totalW,
        lux: s.room.timeOfDay === 'day' ? 480 : 12,
      };
      setMonitoring((prev) => ({
        ...prev,
        samples: [...prev.samples, sample].slice(-MAX_SAMPLES),
      }));
    }, intervalMs);

    return () => window.clearInterval(sampler);
  }, [monitoring.active, monitoring.sampleIntervalSec]);

  const toggleLamp1 = useCallback(() => {
    const nextOn = !stateRef.current.lamp1.on;
    void deviceAdapter.sendCommand({
      device: 'lamp1',
      action: 'toggle',
      value: nextOn,
      timestamp: Date.now(),
    });
    setState((prev) => ({
      ...prev,
      lamp1: { ...prev.lamp1, on: !prev.lamp1.on },
      preset: 'custom',
    }));
    appendLog(`Lampu 1 ${nextOn ? 'dinyalakan' : 'dimatikan'}`);
  }, [appendLog]);

  const setLamp1Brightness = useCallback((brightness: number) => {
    const clamped = clamp(Math.round(brightness), 0, 100);
    void deviceAdapter.sendCommand({
      device: 'lamp1',
      action: 'setBrightness',
      value: clamped,
      timestamp: Date.now(),
    });
    setState((prev) => ({
      ...prev,
      lamp1: {
        ...prev.lamp1,
        brightness: clamped,
        on: clamped > 0 ? true : prev.lamp1.on,
      },
      preset: 'custom',
    }));
  }, []);

  const setLamp1ColorTemp = useCallback(
    (colorTemp: number) => {
      const clamped = clamp(Math.round(colorTemp), 2700, 6500);
      void deviceAdapter.sendCommand({
        device: 'lamp1',
        action: 'setColorTemp',
        value: clamped,
        timestamp: Date.now(),
      });
      setState((prev) => ({
        ...prev,
        lamp1: { ...prev.lamp1, colorTemp: clamped },
        preset: 'custom',
      }));
      const label = clamped <= 3200 ? 'Hangat' : clamped >= 5500 ? 'Sejuk' : 'Netral';
      appendLog(`Warna Lampu 1 diatur ke ${label}`);
    },
    [appendLog],
  );

  const toggleLamp2 = useCallback(() => {
    const nextOn = !stateRef.current.lamp2.on;
    void deviceAdapter.sendCommand({
      device: 'lamp2',
      action: 'toggle',
      value: nextOn,
      timestamp: Date.now(),
    });
    setState((prev) => ({
      ...prev,
      lamp2: { ...prev.lamp2, on: !prev.lamp2.on },
      preset: 'custom',
    }));
    appendLog(`Lampu 2 ${nextOn ? 'dinyalakan' : 'dimatikan'}`);
  }, [appendLog]);

  const setLamp2Brightness = useCallback((brightness: number) => {
    const clamped = clamp(Math.round(brightness), 0, 100);
    void deviceAdapter.sendCommand({
      device: 'lamp2',
      action: 'setBrightness',
      value: clamped,
      timestamp: Date.now(),
    });
    setState((prev) => ({
      ...prev,
      lamp2: {
        ...prev.lamp2,
        brightness: clamped,
        on: clamped > 0 ? true : prev.lamp2.on,
      },
      preset: 'custom',
    }));
  }, []);

  const toggleAc = useCallback(() => {
    const nextOn = !stateRef.current.ac.on;
    void deviceAdapter.sendCommand({
      device: 'ac',
      action: 'toggle',
      value: nextOn,
      timestamp: Date.now(),
    });
    setState((prev) => ({
      ...prev,
      ac: { ...prev.ac, on: !prev.ac.on },
      preset: 'custom',
    }));
    appendLog(`AC Kamar ${nextOn ? 'dinyalakan' : 'dimatikan'}`);
  }, [appendLog]);

  const stepAcTemp = useCallback(
    (delta: number) => {
      const nextTemp = clamp(
        stateRef.current.ac.targetTemp + delta,
        MIN_AC_TEMP,
        MAX_AC_TEMP,
      );
      if (nextTemp === stateRef.current.ac.targetTemp) return;
      void deviceAdapter.sendCommand({
        device: 'ac',
        action: 'setTemp',
        value: nextTemp,
        timestamp: Date.now(),
      });
      setState((prev) => ({
        ...prev,
        ac: { ...prev.ac, targetTemp: clamp(prev.ac.targetTemp + delta, MIN_AC_TEMP, MAX_AC_TEMP) },
        preset: 'custom',
      }));
      appendLog(`Target AC diubah ke ${nextTemp} °C`);
    },
    [appendLog],
  );

  const setAcFan = useCallback(
    (fan: AcFanSpeed) => {
      void deviceAdapter.sendCommand({
        device: 'ac',
        action: 'setFan',
        value: fan,
        timestamp: Date.now(),
      });
      setState((prev) => ({
        ...prev,
        ac: { ...prev.ac, fan },
        preset: 'custom',
      }));
      appendLog(`Kipas AC diubah ke ${fan}`);
    },
    [appendLog],
  );

  const setAcMode = useCallback(
    (mode: AcMode) => {
      void deviceAdapter.sendCommand({
        device: 'ac',
        action: 'setMode',
        value: mode,
        timestamp: Date.now(),
      });
      setState((prev) => ({
        ...prev,
        ac: { ...prev.ac, mode },
        preset: 'custom',
      }));
      const modeName = mode === 'cool' ? 'Dingin' : mode === 'fan' ? 'Kipas' : 'Otomatis';
      appendLog(`Mode AC diubah ke ${modeName}`);
    },
    [appendLog],
  );

  const setTimeOfDay = useCallback(
    (timeOfDay: TimeOfDay) => {
      const sensorOn = stateRef.current.room.lightSensor;
      setState((prev) => {
        const shouldAutoSwitch = prev.room.lightSensor;
        const autoOn = timeOfDay === 'night';
        return {
          ...prev,
          lamp1: shouldAutoSwitch
            ? {
                ...prev.lamp1,
                on: autoOn,
                brightness: autoOn && prev.lamp1.brightness === 0 ? 80 : prev.lamp1.brightness,
              }
            : prev.lamp1,
          lamp2: shouldAutoSwitch
            ? {
                ...prev.lamp2,
                on: autoOn,
                brightness: autoOn && prev.lamp2.brightness === 0 ? 100 : prev.lamp2.brightness,
              }
            : prev.lamp2,
          room: { ...prev.room, timeOfDay },
          preset: shouldAutoSwitch ? 'custom' : prev.preset,
        };
      });
      if (sensorOn) {
        appendLog(
          timeOfDay === 'night'
            ? 'Malam tiba · Sensor menyalakan lampu otomatis'
            : 'Pagi tiba · Sensor mematikan lampu otomatis',
        );
      } else {
        appendLog(`Waktu diubah ke ${timeOfDay === 'day' ? 'Pagi' : 'Malam'}`);
      }
    },
    [appendLog],
  );

  const toggleLightSensor = useCallback(() => {
    const nextEnabled = !stateRef.current.room.lightSensor;
    const isNight = stateRef.current.room.timeOfDay === 'night';
    void deviceAdapter.sendCommand({
      device: 'lightSensor',
      action: 'toggle',
      value: nextEnabled,
      timestamp: Date.now(),
    });
    setState((prev) => {
      if (!nextEnabled) {
        return {
          ...prev,
          room: { ...prev.room, lightSensor: false },
        };
      }
      const autoOn = prev.room.timeOfDay === 'night';
      return {
        ...prev,
        lamp1: {
          ...prev.lamp1,
          on: autoOn,
          brightness: autoOn && prev.lamp1.brightness === 0 ? 80 : prev.lamp1.brightness,
        },
        lamp2: {
          ...prev.lamp2,
          on: autoOn,
          brightness: autoOn && prev.lamp2.brightness === 0 ? 100 : prev.lamp2.brightness,
        },
        room: { ...prev.room, lightSensor: true },
        preset: 'custom',
      };
    });
    appendLog(
      nextEnabled
        ? `Sensor cahaya aktif (${isNight ? 'lampu nyala' : 'lampu mati'})`
        : 'Sensor cahaya dinonaktifkan',
    );
  }, [appendLog]);

  const applyPreset = useCallback(
    (preset: Exclude<PresetId, 'custom'>) => {
      setState((prev) => {
        if (preset === 'belajar') {
          return {
            ...prev,
            lamp1: { ...prev.lamp1, on: false },
            lamp2: { ...prev.lamp2, on: true, brightness: 100 },
            ac: { ...prev.ac, on: true, targetTemp: 25 },
            preset: 'belajar',
          };
        }
        if (preset === 'santai') {
          return {
            ...prev,
            lamp1: { ...prev.lamp1, on: true, brightness: 40 },
            lamp2: { ...prev.lamp2, on: false },
            ac: { ...prev.ac, on: true, targetTemp: 26 },
            preset: 'santai',
          };
        }
        return {
          ...prev,
          lamp1: { ...prev.lamp1, on: false },
          lamp2: { ...prev.lamp2, on: false },
          ac: { ...prev.ac, on: true, targetTemp: 27 },
          preset: 'tidur',
        };
      });
      const label = preset === 'belajar' ? 'Belajar' : preset === 'santai' ? 'Santai' : 'Tidur';
      appendLog(`Preset suasana "${label}" diterapkan`);
    },
    [appendLog],
  );

  const resetAll = useCallback(() => {
    setState(DEFAULT_ROOM_STATE);
    appendLog('Pengaturan kamar dikembalikan ke awal');
  }, [appendLog]);

  const toggleDeviceById = useCallback(
    (id: DeviceId) => {
      if (id === 'lamp1') toggleLamp1();
      else if (id === 'lamp2') toggleLamp2();
      else if (id === 'ac') toggleAc();
      else toggleLightSensor();
    },
    [toggleLamp1, toggleLamp2, toggleAc, toggleLightSensor],
  );

  const toggleMonitoring = useCallback(() => {
    setMonitoring((prev) => ({
      ...prev,
      active: !prev.active,
    }));
  }, []);

  const setMonitoringInterval = useCallback((sec: 1 | 2 | 5) => {
    setMonitoring((prev) => ({
      ...prev,
      sampleIntervalSec: sec,
    }));
  }, []);

  const clearMonitoring = useCallback(() => {
    const s = stateRef.current;
    const p = computePowerBreakdown(s);
    const now = Date.now();
    setMonitoring((prev) => ({
      ...prev,
      energyWh: 0,
      samples: [
        {
          timestamp: now,
          temp: Number(s.room.temp.toFixed(1)),
          powerW: p.totalW,
          lux: s.room.timeOfDay === 'day' ? 480 : 12,
        },
      ],
      logs: [
        {
          id: `clr-${now}`,
          timeLabel: formatTimeLabel(now),
          message: 'Statistik pemantauan direset',
        },
      ],
    }));
  }, []);

  const runVoiceCommand = useCallback(
    (rawCommand: string): { matched: boolean; feedback: string } => {
      const cmd = rawCommand.trim().toLowerCase();
      if (!cmd) {
        return { matched: false, feedback: 'Perintah suara kosong.' };
      }

      if (cmd.includes('belajar')) {
        applyPreset('belajar');
        appendLog(`Voice Sensor: "${rawCommand}" → Preset Belajar`);
        return { matched: true, feedback: 'Preset Belajar aktif (Lampu 2 nyala, AC 25 °C).' };
      }
      if (cmd.includes('santai')) {
        applyPreset('santai');
        appendLog(`Voice Sensor: "${rawCommand}" → Preset Santai`);
        return { matched: true, feedback: 'Preset Santai aktif (Lampu 1 40%, AC 26 °C).' };
      }
      if (cmd.includes('tidur')) {
        applyPreset('tidur');
        appendLog(`Voice Sensor: "${rawCommand}" → Preset Tidur`);
        return { matched: true, feedback: 'Preset Tidur aktif (Lampu mati, AC 27 °C).' };
      }

      if (cmd.includes('lampu 1') || cmd.includes('lampu satu') || cmd.includes('lampu utama')) {
        const turnOn = cmd.includes('nyala') || cmd.includes('hidup') || cmd.includes('on');
        const turnOff = cmd.includes('mati') || cmd.includes('padam') || cmd.includes('off');
        const nextOn = turnOn ? true : turnOff ? false : !stateRef.current.lamp1.on;
        setState((prev) => ({
          ...prev,
          lamp1: { ...prev.lamp1, on: nextOn },
          preset: 'custom',
        }));
        appendLog(`Voice Sensor: "${rawCommand}" → Lampu 1 ${nextOn ? 'Nyala' : 'Mati'}`);
        return { matched: true, feedback: `Lampu 1 ${nextOn ? 'dinyalakan' : 'dimatikan'}.` };
      }

      if (cmd.includes('lampu 2') || cmd.includes('lampu dua') || cmd.includes('lampu belajar')) {
        const turnOn = cmd.includes('nyala') || cmd.includes('hidup') || cmd.includes('on');
        const turnOff = cmd.includes('mati') || cmd.includes('padam') || cmd.includes('off');
        const nextOn = turnOn ? true : turnOff ? false : !stateRef.current.lamp2.on;
        setState((prev) => ({
          ...prev,
          lamp2: { ...prev.lamp2, on: nextOn },
          preset: 'custom',
        }));
        appendLog(`Voice Sensor: "${rawCommand}" → Lampu 2 ${nextOn ? 'Nyala' : 'Mati'}`);
        return { matched: true, feedback: `Lampu 2 ${nextOn ? 'dinyalakan' : 'dimatikan'}.` };
      }

      if (cmd.includes('semua lampu') || cmd.includes('lampu')) {
        const turnOff = cmd.includes('mati') || cmd.includes('padam') || cmd.includes('off');
        const nextOn = !turnOff;
        setState((prev) => ({
          ...prev,
          lamp1: { ...prev.lamp1, on: nextOn },
          lamp2: { ...prev.lamp2, on: nextOn },
          preset: 'custom',
        }));
        appendLog(`Voice Sensor: "${rawCommand}" → Semua lampu ${nextOn ? 'Nyala' : 'Mati'}`);
        return { matched: true, feedback: `Semua lampu ${nextOn ? 'dinyalakan' : 'dimatikan'}.` };
      }

      if (cmd.includes('ac') || cmd.includes('suhu') || cmd.includes('dingin')) {
        const tempMatch = cmd.match(/\b(1[6-9]|2[0-9]|30)\b/);
        if (tempMatch) {
          const target = Number(tempMatch[1]);
          setState((prev) => ({
            ...prev,
            ac: { ...prev.ac, on: true, targetTemp: target },
            preset: 'custom',
          }));
          appendLog(`Voice Sensor: "${rawCommand}" → AC ${target} °C`);
          return { matched: true, feedback: `AC dinyalakan pada ${target} °C.` };
        }
        const turnOff = cmd.includes('mati') || cmd.includes('off');
        const nextOn = turnOff ? false : true;
        setState((prev) => ({
          ...prev,
          ac: { ...prev.ac, on: nextOn },
          preset: 'custom',
        }));
        appendLog(`Voice Sensor: "${rawCommand}" → AC ${nextOn ? 'Nyala' : 'Mati'}`);
        return { matched: true, feedback: `AC ${nextOn ? 'dinyalakan' : 'dimatikan'}.` };
      }

      appendLog(`Voice Sensor tidak mengenali: "${rawCommand}"`);
      return {
        matched: false,
        feedback: 'Perintah tidak dikenali. Coba: "nyalakan lampu 1", "matikan lampu 2", "ac 22", atau "mode belajar".',
      };
    },
    [appendLog, applyPreset],
  );

  return {
    state,
    monitoring,
    toggleLamp1,
    setLamp1Brightness,
    setLamp1ColorTemp,
    toggleLamp2,
    setLamp2Brightness,
    toggleAc,
    stepAcTemp,
    setAcFan,
    setAcMode,
    setTimeOfDay,
    toggleLightSensor,
    applyPreset,
    resetAll,
    toggleDeviceById,
    toggleMonitoring,
    setMonitoringInterval,
    clearMonitoring,
    runVoiceCommand,
  };
}
