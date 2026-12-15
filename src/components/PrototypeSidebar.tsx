import React from 'react';
import {
  Activity,
  Bell,
  CheckCircle2,
  ClipboardList,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Tablet,
  WifiOff,
} from 'lucide-react';
import {
  AppMode,
  AuditEvent,
  BusStatusState,
  CoordinatorScreenId,
  DriverScreenId,
  Language,
} from '../types';

interface PrototypeSidebarProps {
  appMode: AppMode;
  onChangeMode: (m: AppMode) => void;
  driverScreen: DriverScreenId;
  onSelectDriverScreen: (s: DriverScreenId) => void;
  coordScreen: CoordinatorScreenId;
  onSelectCoordScreen: (s: CoordinatorScreenId) => void;
  lang: Language;
  onChangeLang: (l: Language) => void;
  tabletMode: boolean;
  onToggleTablet: () => void;
  offline: boolean;
  onToggleOffline: () => void;
  busState: BusStatusState;
  audits: AuditEvent[];
  unackAlertCount: number;
  onRunScenario: (scenario: 'fresh' | 'fluids_seatbelts' | 'br07_followup' | 'br09_gate' | 'critical_flow') => void;
}

const DRIVER_SCREENS: { id: DriverScreenId; label: string; frs: string }[] = [
  { id: 'SCR-DRV-000', label: 'Driver Login', frs: '§6.1' },
  { id: 'SCR-DRV-001', label: 'Language Selection (EN/AR/UR)', frs: '§6.2' },
  { id: 'SCR-DRV-002', label: 'Bus ID & Pre-Inspection', frs: '§6.3' },
  { id: 'SCR-DRV-003-A', label: 'Checklist — Category Home (A)', frs: '§6.4' },
  { id: 'SCR-DRV-003-B', label: 'Checklist — Check Screen (B/C)', frs: '§6.4' },
  { id: 'SCR-DRV-005', label: 'Critical Alert Confirmation', frs: '§6.6' },
  { id: 'SCR-DRV-004', label: 'Submission Result & Status', frs: '§6.5' },
  { id: 'TRIP-HOME', label: 'Driver Trips (BR-09 Gate)', frs: '§6.7' },
  { id: 'SCR-DRV-006', label: 'Morning Trip — Inspection Req.', frs: '§6.7' },
];

const COORD_SCREENS: { id: CoordinatorScreenId; label: string; frs: string }[] = [
  { id: 'SCR-OCA-000', label: 'Coordinator Login', frs: '§7.5' },
  { id: 'SCR-OCA-001', label: 'Inbox — Live Notifications', frs: '§7.5' },
  { id: 'SCR-OCA-002', label: 'Inspection Review', frs: '§7.5' },
  { id: 'SCR-OCA-003', label: 'Follow-up Task (BR-07)', frs: '§7.5' },
  { id: 'SCR-OCA-004', label: 'Settings (Sound / Lang / Stations)', frs: '§7.5' },
];

export const PrototypeSidebar: React.FC<PrototypeSidebarProps> = ({
  appMode,
  onChangeMode,
  driverScreen,
  onSelectDriverScreen,
  coordScreen,
  onSelectCoordScreen,
  lang,
  onChangeLang,
  tabletMode,
  onToggleTablet,
  offline,
  onToggleOffline,
  busState,
  audits,
  unackAlertCount,
  onRunScenario,
}) => {
  return (
    <aside className="flex w-full flex-col gap-3.5 lg:w-[370px] lg:shrink-0">
      {/* Header Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <span className="rounded bg-[#C8102E] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              ET-SBA-FRS-002 v5.3
            </span>
            <h1 className="mt-1.5 text-sm font-extrabold">
              Emirates Transport Mobile Prototype
            </h1>
            <p className="text-[11px] text-slate-400">
              Driver Checklist (Phase 1 MBN) + Coordinator App (Phase 2 NXP)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRunScenario('fresh')}
            title="Reset Prototype"
            className="rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        {/* App Mode Switcher */}
        <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-950 p-1 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => onChangeMode('driver')}
            className={`rounded-lg px-2 py-2 transition ${
              appMode === 'driver'
                ? 'bg-[#0F2744] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Driver (P1)
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('coordinator')}
            className={`relative rounded-lg px-2 py-2 transition ${
              appMode === 'coordinator'
                ? 'bg-[#0F2744] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>Coord (P2)</span>
            {unackAlertCount > 0 && (
              <span className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#C8102E] text-[9px] text-white">
                {unackAlertCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('supervisor')}
            className={`rounded-lg px-2 py-2 transition ${
              appMode === 'supervisor'
                ? 'bg-[#0F2744] text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Midday (P1)
          </button>
        </div>

        {/* Quick Controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-[11px]">
          <div className="flex items-center gap-1">
            {(['EN', 'AR', 'UR'] as Language[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => onChangeLang(l)}
                className={`rounded-lg px-2 py-1 font-bold transition ${
                  lang === l
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          {appMode === 'coordinator' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleTablet}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
                  tabletMode ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {tabletMode ? <Tablet className="h-3.5 w-3.5" /> : <Smartphone className="h-3.5 w-3.5" />}
                <span>{tabletMode ? 'Tablet' : 'Phone'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleOffline}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
                  offline ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span>{offline ? 'Offline' : 'Online'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Key FRS v5.3 Scenarios */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5 text-white">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>New FRS v5.3 Scenarios</span>
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-1.5">
          <button
            type="button"
            onClick={() => onRunScenario('fluids_seatbelts')}
            className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-left text-xs transition hover:border-amber-400/60 hover:bg-slate-800"
          >
            <div className="font-bold text-white">1. Fluids (12) & Seatbelts (17) Fail Picker</div>
            <div className="text-[10px] text-slate-400">
              View C multi-select · 12.4 Brake fluid escalates to Critical
            </div>
          </button>
          <button
            type="button"
            onClick={() => onRunScenario('critical_flow')}
            className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-left text-xs transition hover:border-red-400/60 hover:bg-slate-800"
          >
            <div className="font-bold text-white">2. Critical Alert → Coordinator Live Ack</div>
            <div className="text-[10px] text-slate-400">
              BR-05 instant alert on Driver SCR-DRV-005 & Coordinator Inbox
            </div>
          </button>
          <button
            type="button"
            onClick={() => onRunScenario('br07_followup')}
            className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-left text-xs transition hover:border-blue-400/60 hover:bg-slate-800"
          >
            <div className="font-bold text-white">3. Pass w/ Med & Low Follow-up (BR-07)</div>
            <div className="text-[10px] text-slate-400">
              Bus released · 1 consolidated Follow-up Task FT-… created
            </div>
          </button>
          <button
            type="button"
            onClick={() => onRunScenario('br09_gate')}
            className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-left text-xs transition hover:border-indigo-400/60 hover:bg-slate-800"
          >
            <div className="font-bold text-white">4. Morning Trip Gate Blocked (BR-09)</div>
            <div className="text-[10px] text-slate-400">
              SCR-DRV-006 refusal screen & reason codes (Home-to-School)
            </div>
          </button>
        </div>
      </div>

      {/* Screen Jump List */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5 text-white">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <span className="flex items-center gap-1.5">
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Screens in View</span>
          </span>
          <span className="text-emerald-400">
            {appMode === 'driver' ? '7 MBN' : appMode === 'coordinator' ? '5 NXP' : '1 MBN'}
          </span>
        </div>

        <div className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1">
          {appMode === 'driver' &&
            DRIVER_SCREENS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectDriverScreen(s.id)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] transition ${
                  driverScreen === s.id
                    ? 'bg-[#0F2744] font-bold text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span className="truncate">
                  <span className="font-mono text-[10px] text-blue-300">{s.id}</span> · {s.label}
                </span>
                <span className="ml-2 shrink-0 text-[10px] text-slate-500">{s.frs}</span>
              </button>
            ))}

          {appMode === 'coordinator' &&
            COORD_SCREENS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectCoordScreen(s.id)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] transition ${
                  coordScreen === s.id
                    ? 'bg-[#0F2744] font-bold text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span className="truncate">
                  <span className="font-mono text-[10px] text-indigo-300">{s.id}</span> · {s.label}
                </span>
                <span className="ml-2 shrink-0 text-[10px] text-slate-500">{s.frs}</span>
              </button>
            ))}

          {appMode === 'supervisor' && (
            <div className="rounded-lg bg-[#0F2744] px-2.5 py-2 text-[11px] font-bold text-white">
              <span className="font-mono text-[10px] text-amber-300">SCR-SUP-002</span> · Midday
              Inspection Prompt (§8.3)
            </div>
          )}
        </div>
      </div>

      {/* Live Status State + Audit Log */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5 text-white">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            <span>Bus Inspection State (§3.3)</span>
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 rounded-xl bg-slate-950 px-3 py-2 text-xs font-bold text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{busState}</span>
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <span className="flex items-center gap-1.5">
            <Bell className="h-3.5 w-3.5" />
            <span>Live Audit Trail (§12)</span>
          </span>
          <span>{audits.length}</span>
        </div>
        <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1 text-[10px]">
          {audits.slice(0, 8).map((ev) => (
            <div key={ev.id} className="rounded-lg bg-slate-950 px-2.5 py-1.5">
              <div className="flex items-center justify-between font-bold text-blue-300">
                <span>
                  {ev.code} · {ev.description}
                </span>
                <span className="text-slate-500">{ev.timestamp}</span>
              </div>
              <div className="mt-0.5 truncate text-slate-400">{ev.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
