import { useEffect, useRef, useState } from 'react';
import { Activity, Box, Cpu, Info } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import { MonitoringPanel } from './components/MonitoringPanel';
import { NodeMcuPanel } from './components/NodeMcuPanel';
import { ProjectInfoPanel } from './components/ProjectInfoPanel';
import { RoomViewport, type RoomViewportHandle } from './components/RoomViewport';
import { useRoomStore } from './store/roomStore';
import type { DeviceId } from './types/room';

type AppTab = 'room' | 'monitoring' | 'nodemcu' | 'info';

export default function App() {
  const {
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
  } = useRoomStore();

  const viewportRef = useRef<RoomViewportHandle | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('room');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [highlightedDevice, setHighlightedDevice] = useState<DeviceId | null>(null);

  // Pintasan keyboard 'H' untuk menyembunyikan/menampilkan panel kontrol di tab RuangKamar 3D
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleResetAll = () => {
    resetAll();
    viewportRef.current?.resetCamera();
  };

  const handleInspectIn3D = (deviceId: DeviceId) => {
    setActiveTab('room');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        viewportRef.current?.focusDevice(deviceId);
      });
    });
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#1f242d] text-slate-100">
      {/* Bilah navigasi atas: memisahkan tab RuangKamar 3D dan Monitoring */}
      <header className="z-30 flex shrink-0 items-center justify-center gap-3 border-b border-slate-800 bg-[#171c25] px-3 py-2 sm:justify-between md:px-5">
        <div className="hidden min-w-0 items-center gap-3 sm:flex">
          <h1 className="truncate text-sm font-bold tracking-tight text-slate-50 md:text-base whitespace-nowrap">
            RuangKamar 3D
          </h1>
        </div>

        <nav
          role="tablist"
          aria-label="Navigasi tampilan utama"
          className="inline-flex max-w-full items-center gap-0.5 sm:gap-1 rounded-lg bg-[#222936] p-1 shrink-0"
        >
          <button
            type="button"
            role="tab"
            id="main-tab-room"
            aria-selected={activeTab === 'room'}
            aria-controls="main-panel-room"
            onClick={() => setActiveTab('room')}
            className={`inline-flex min-h-[38px] items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 md:min-h-[34px] ${
              activeTab === 'room'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Box className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Kamar 3D</span>
            <span className="hidden sm:inline">RuangKamar 3D</span>
          </button>

          <button
            type="button"
            role="tab"
            id="main-tab-monitoring"
            aria-selected={activeTab === 'monitoring'}
            aria-controls="main-panel-monitoring"
            onClick={() => setActiveTab('monitoring')}
            className={`inline-flex min-h-[38px] items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 md:min-h-[34px] ${
              activeTab === 'monitoring'
                ? 'bg-sky-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Monitoring</span>
          </button>

          <button
            type="button"
            role="tab"
            id="main-tab-nodemcu"
            aria-selected={activeTab === 'nodemcu'}
            aria-controls="main-panel-nodemcu"
            onClick={() => setActiveTab('nodemcu')}
            className={`inline-flex min-h-[38px] items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400 md:min-h-[34px] ${
              activeTab === 'nodemcu'
                ? 'bg-emerald-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>NodeMCU</span>
          </button>

          <button
            type="button"
            role="tab"
            id="main-tab-info"
            aria-selected={activeTab === 'info'}
            aria-controls="main-panel-info"
            onClick={() => setActiveTab('info')}
            className={`inline-flex min-h-[38px] items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-400 md:min-h-[34px] ${
              activeTab === 'info'
                ? 'bg-violet-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Info</span>
          </button>
        </nav>

        <div className="hidden items-center gap-2 text-xs text-slate-300 md:flex whitespace-nowrap shrink-0">
          <span>
            Suhu (simulasi):{' '}
            <strong className="font-mono-nums font-semibold text-sky-300">
              {state.room.temp.toFixed(1)} °C
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-mono-nums text-slate-300">
            {state.room.timeOfDay === 'day' ? 'Pagi (480 lx)' : 'Malam (12 lx)'}
          </span>
        </div>
      </header>

      {/* Tab 1: RuangKamar 3D + Kontrol Perangkat (tetap ter-mount agar konteks WebGL tidak reset) */}
      <main
        id="main-panel-room"
        role="tabpanel"
        aria-labelledby="main-tab-room"
        className={
          activeTab === 'room'
            ? 'relative flex min-h-0 flex-1 flex-col overflow-hidden'
            : 'hidden'
        }
      >
        {/* Ringkasan ringkas di ponsel (hanya muncul di < md karena header kanan disembunyikan di layar kecil) */}
        <div className="pointer-events-none absolute top-3 left-3 z-20 md:hidden">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#171c25]/92 px-2.5 py-1.5 text-[11px] text-slate-200 shadow">
            <strong className="font-mono-nums text-sky-300">
              {state.room.temp.toFixed(1)} °C
            </strong>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span>{state.room.timeOfDay === 'day' ? 'Pagi' : 'Malam'}</span>
          </div>
        </div>

        {/* Viewport 3D */}
        <div
          className={`relative w-full min-h-0 transition-all duration-200 ${
            dockCollapsed ? 'flex-1' : 'h-[54dvh] shrink-0 md:h-full md:flex-1'
          }`}
        >
          <RoomViewport
            ref={viewportRef}
            state={state}
            highlightedDevice={highlightedDevice}
            active={activeTab === 'room'}
            onToggleDevice={toggleDeviceById}
          />
        </div>

        {/* Panel Kontrol Perangkat */}
        <div
          className={
            dockCollapsed
              ? 'shrink-0'
              : 'min-h-0 flex-1 overflow-y-auto md:flex-none md:overflow-visible'
          }
        >
          <ControlDock
            state={state}
            collapsed={dockCollapsed}
            onToggleCollapse={() => setDockCollapsed((v) => !v)}
            onHighlightDevice={setHighlightedDevice}
            onFocusDevice={(id) => viewportRef.current?.focusDevice(id)}
            onToggleLamp1={toggleLamp1}
            onSetLamp1Brightness={setLamp1Brightness}
            onSetLamp1ColorTemp={setLamp1ColorTemp}
            onToggleLamp2={toggleLamp2}
            onSetLamp2Brightness={setLamp2Brightness}
            onToggleAc={toggleAc}
            onStepAcTemp={stepAcTemp}
            onSetAcFan={setAcFan}
            onSetAcMode={setAcMode}
            onSetTimeOfDay={setTimeOfDay}
            onToggleLightSensor={toggleLightSensor}
            onApplyPreset={applyPreset}
            onResetAll={handleResetAll}
          />
        </div>
      </main>

      {/* Tab 2: Halaman Monitoring Terpisah */}
      {activeTab === 'monitoring' && (
        <section
          id="main-panel-monitoring"
          role="tabpanel"
          aria-labelledby="main-tab-monitoring"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <MonitoringPanel
            state={state}
            monitoring={monitoring}
            onToggleMonitoring={toggleMonitoring}
            onSetSampleInterval={setMonitoringInterval}
            onClearMonitoring={clearMonitoring}
            onToggleDevice={toggleDeviceById}
            onInspectIn3D={handleInspectIn3D}
          />
        </section>
      )}

      {/* Tab 3: Diagram Wiring & Generator Kode NodeMCU + Voice Sensor */}
      {activeTab === 'nodemcu' && (
        <section
          id="main-panel-nodemcu"
          role="tabpanel"
          aria-labelledby="main-tab-nodemcu"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <NodeMcuPanel onRunVoiceCommand={runVoiceCommand} />
        </section>
      )}

      {/* Tab 4: Informasi Pembuat, Pembimbing, Tanggal & Mata Pelajaran */}
      {activeTab === 'info' && (
        <section
          id="main-panel-info"
          role="tabpanel"
          aria-labelledby="main-tab-info"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <ProjectInfoPanel />
        </section>
      )}
    </div>
  );
}
