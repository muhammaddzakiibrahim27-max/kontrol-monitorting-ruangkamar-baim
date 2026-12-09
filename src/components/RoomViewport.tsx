import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  isWebGLAvailable,
  RoomSceneManager,
} from '../scene/RoomSceneManager';
import type { DeviceId, RoomState } from '../types/room';

export interface RoomViewportHandle {
  resetCamera: () => void;
  focusDevice: (id: DeviceId) => void;
}

interface RoomViewportProps {
  state: RoomState;
  highlightedDevice: DeviceId | null;
  active?: boolean;
  onToggleDevice: (id: DeviceId) => void;
}

const DEVICE_LABELS: Record<DeviceId, string> = {
  lamp1: 'Lampu Utama (Plafon)',
  lamp2: 'Lampu Belajar (Meja)',
  ac: 'Unit AC',
  lightSensor: 'Sensor Cahaya (LDR)',
};

export const RoomViewport = forwardRef<RoomViewportHandle, RoomViewportProps>(
  function RoomViewport({ state, highlightedDevice, active = true, onToggleDevice }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const managerRef = useRef<RoomSceneManager | null>(null);
    const onToggleRef = useRef(onToggleDevice);
    onToggleRef.current = onToggleDevice;

    const [webglSupported] = useState<boolean>(() => isWebGLAvailable());
    const [contextLost, setContextLost] = useState(false);
    const [hoveredDevice, setHoveredDevice] = useState<DeviceId | null>(null);

    useImperativeHandle(ref, () => ({
      resetCamera: () => managerRef.current?.resetCamera(),
      focusDevice: (id: DeviceId) => managerRef.current?.focusDevice(id),
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container || !webglSupported) return;

      const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      const manager = new RoomSceneManager(
        container,
        state,
        motionQuery.matches,
        {
          onToggleDevice: (id) => onToggleRef.current(id),
          onHoverDevice: (id) => setHoveredDevice(id),
          onContextLost: (lost) => setContextLost(lost),
        },
      );
      manager.setActive(active);
      managerRef.current = manager;

      const handleMotionChange = (e: MediaQueryListEvent) => {
        manager.setReducedMotion(e.matches);
      };
      motionQuery.addEventListener('change', handleMotionChange);

      // ResizeObserver dijadwalkan di luar fase frame layout agar tidak memicu ResizeObserver loop
      let resizeTimer = 0;
      const resizeObserver = new ResizeObserver(() => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          manager.onResize();
        }, 16);
      });
      resizeObserver.observe(container);

      return () => {
        window.clearTimeout(resizeTimer);
        resizeObserver.disconnect();
        motionQuery.removeEventListener('change', handleMotionChange);
        manager.dispose();
        managerRef.current = null;
      };
      // Inisialisasi scene hanya sekali saat mount
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [webglSupported]);

    useEffect(() => {
      managerRef.current?.setActive(active);
    }, [active]);

    useEffect(() => {
      managerRef.current?.updateState(state);
    }, [state]);

    useEffect(() => {
      managerRef.current?.setHighlightedDevice(highlightedDevice);
    }, [highlightedDevice]);

    if (!webglSupported || contextLost) {
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-[#1e232c] p-6">
          <div className="max-w-md rounded-xl border border-slate-700/80 bg-[#252b36] p-6 text-slate-200 shadow-lg">
            <div className="mb-3 flex items-center gap-2.5 text-amber-300">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold">
                {contextLost
                  ? 'Tampilan 3D Terhenti Sementara'
                  : 'WebGL Tidak Tersedia di Perangkat Ini'}
              </h2>
            </div>
            <p className="mb-4 text-sm leading-relaxed text-slate-300">
              {contextLost
                ? 'Konteks grafis WebGL terputus. Anda tetap dapat mengontrol lampu dan AC melalui panel di bawah.'
                : 'Browser atau perangkat Anda belum mendukung akselerasi WebGL. Anda tetap bisa menggunakan seluruh kontrol Lampu dan AC di panel kontrol.'}
            </p>
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-700/70 bg-[#1b2029] p-3 text-xs">
              <div>
                <div className="text-slate-400">Lampu 1</div>
                <div className="font-mono-nums mt-0.5 font-semibold text-slate-100">
                  {state.lamp1.on ? `${state.lamp1.brightness}%` : 'Mati'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Lampu 2</div>
                <div className="font-mono-nums mt-0.5 font-semibold text-slate-100">
                  {state.lamp2.on ? `${state.lamp2.brightness}%` : 'Mati'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">AC</div>
                <div className="font-mono-nums mt-0.5 font-semibold text-slate-100">
                  {state.ac.on ? `${state.ac.targetTemp}°C` : 'Mati'}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="relative h-full w-full select-none overflow-hidden">
        <div
          ref={mountRef}
          className="absolute inset-0 overflow-hidden"
          role="img"
          aria-label="Visualisasi kamar tidur 3D interaktif. Seret untuk memutar, gulir untuk zoom, ketuk lampu atau AC untuk menyalakan atau mematikan."
        />

        {/* Tombol Reset Kamera ringkas di pojok kanan atas */}
        <div className="pointer-events-none absolute top-4 right-4 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => managerRef.current?.resetCamera()}
            className="pointer-events-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#181d26]/90 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-[#232a37] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            aria-label="Reset sudut kamera ke posisi awal"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">Reset Sudut</span>
          </button>
        </div>

        {/* Petunjuk objek 3D yang sedang disorot oleh kursor */}
        {hoveredDevice && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-16 left-4 z-10 rounded-lg border border-slate-700/80 bg-[#151a22]/92 px-3 py-1.5 text-xs text-slate-100 shadow-md md:top-auto md:bottom-6 md:left-4"
          >
            Ketuk untuk nyalakan/matikan: <span className="font-semibold text-amber-300">{DEVICE_LABELS[hoveredDevice]}</span>
          </div>
        )}
      </div>
    );
  },
);
