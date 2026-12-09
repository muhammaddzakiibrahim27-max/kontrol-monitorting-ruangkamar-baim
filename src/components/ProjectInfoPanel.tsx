import { BookOpen, Calendar, Cpu, User, Users } from 'lucide-react';

export function ProjectInfoPanel() {
  return (
    <div className="h-full w-full overflow-y-auto bg-[#1b2029] p-4 md:p-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="border-b border-slate-800 pb-4">
          <h2 className="text-lg font-bold tracking-tight text-slate-50 md:text-xl">
            Informasi Proyek
          </h2>
          <p className="mt-0.5 text-xs text-slate-400 md:text-sm">
            RuangKamar 3D — Simulasi Kontrol Kamar Pintar Three.js & Integrasi NodeMCU ESP8266.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#212733] p-5 shadow-lg">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Dibuat Oleh */}
            <div className="rounded-lg border border-slate-800 bg-[#171c25] p-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-400">
                <User className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>Dibuat oleh</span>
              </div>
              <p className="text-sm font-bold tracking-wide text-slate-50">
                MUHAMMAD DZAKI IBRAHIM
              </p>
            </div>

            {/* Mata Pelajaran */}
            <div className="rounded-lg border border-slate-800 bg-[#171c25] p-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-400">
                <BookOpen className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>Mata Pelajaran</span>
              </div>
              <p className="text-sm font-semibold text-slate-50">Mikro Kontroler</p>
            </div>

            {/* Dibimbing Oleh */}
            <div className="rounded-lg border border-slate-800 bg-[#171c25] p-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-400">
                <Users className="h-4 w-4 text-sky-300" aria-hidden="true" />
                <span>Dibimbing oleh</span>
              </div>
              <ul className="space-y-1 text-sm font-semibold text-slate-50">
                <li>Bapak Ucok</li>
                <li>Ibu Fatma</li>
              </ul>
            </div>

            {/* Dibuat Pada Tanggal */}
            <div className="rounded-lg border border-slate-800 bg-[#171c25] p-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-400">
                <Calendar className="h-4 w-4 text-violet-300" aria-hidden="true" />
                <span>Dibuat pada tanggal</span>
              </div>
              <p className="font-mono-nums text-sm font-semibold text-slate-50">
                09 / 12 / 2026
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#171c25] px-4 py-3 text-xs text-slate-300">
            <Cpu className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span>
              Mencakup visualisasi kamar 3D interaktif (Lampu 1, Lampu Belajar, AC, Sensor Cahaya LDR), monitoring daya & suhu, serta diagram wiring dan generator kode NodeMCU ESP8266 dengan Voice Sensor.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
