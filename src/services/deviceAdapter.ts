import type { DeviceAdapter, DeviceCommand } from '../types/room';

/**
 * Simulasi lokal untuk v1.
 * Pada fase berikutnya dapat diganti dengan implementasi WebSocket atau MQTT
 * tanpa mengubah komponen UI maupun scene Three.js.
 */
class SimulatedDeviceAdapter implements DeviceAdapter {
  private lastCommand: DeviceCommand | null = null;

  async sendCommand(command: DeviceCommand): Promise<void> {
    this.lastCommand = command;
  }

  getLastCommand(): DeviceCommand | null {
    return this.lastCommand;
  }
}

export const deviceAdapter: DeviceAdapter = new SimulatedDeviceAdapter();
