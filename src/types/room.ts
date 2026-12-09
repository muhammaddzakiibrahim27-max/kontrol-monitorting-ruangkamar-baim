export type AcFanSpeed = 'low' | 'medium' | 'high' | 'auto';
export type AcMode = 'cool' | 'fan' | 'auto';
export type TimeOfDay = 'day' | 'night';
export type PresetId = 'belajar' | 'santai' | 'tidur' | 'custom';
export type DeviceId = 'lamp1' | 'lamp2' | 'ac' | 'lightSensor';

export interface Lamp1State {
  on: boolean;
  brightness: number; // 0 - 100
  colorTemp: number; // 2700 - 6500 Kelvin
}

export interface Lamp2State {
  on: boolean;
  brightness: number; // 0 - 100
}

export interface AcState {
  on: boolean;
  targetTemp: number; // 16 - 30 °C
  fan: AcFanSpeed;
  mode: AcMode;
}

export interface RoomEnvironmentState {
  temp: number; // Simulated room temperature °C
  timeOfDay: TimeOfDay;
  lightSensor: boolean; // Otomatis nyala saat malam, mati saat pagi
}

export interface RoomState {
  lamp1: Lamp1State;
  lamp2: Lamp2State;
  ac: AcState;
  room: RoomEnvironmentState;
  preset: PresetId;
}

export interface DeviceCommand {
  device: DeviceId | 'room';
  action: string;
  value: boolean | number | string;
  timestamp: number;
}

export interface DeviceAdapter {
  sendCommand(command: DeviceCommand): Promise<void>;
  subscribe?(listener: (partial: Partial<RoomState>) => void): () => void;
}

export interface MonitoringSample {
  timestamp: number;
  temp: number;
  powerW: number;
  lux: number;
}

export interface ActivityLogEntry {
  id: string;
  timeLabel: string;
  message: string;
}

export interface PowerBreakdown {
  lamp1W: number;
  lamp2W: number;
  acW: number;
  totalW: number;
}

export interface MonitoringState {
  active: boolean;
  sampleIntervalSec: 1 | 2 | 5;
  energyWh: number;
  samples: MonitoringSample[];
  logs: ActivityLogEntry[];
}

