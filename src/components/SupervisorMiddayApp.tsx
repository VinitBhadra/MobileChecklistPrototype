import React, { useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Language, MiddayPromptItem } from '../types';
import { LanguagePill } from './ETLogo';

interface SupervisorMiddayAppProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  prompts: MiddayPromptItem[];
  onSubmitMidday: (
    promptId: string,
    outcome: 'No issues found' | 'Issue found' | 'Misuse confirmed',
    linkedEvents: string[],
    remarks: string,
    photos: string[]
  ) => void;
  onRetryMiddaySend: (promptId: string) => void;
}

export const SupervisorMiddayApp: React.FC<SupervisorMiddayAppProps> = ({
  lang,
  onChangeLang,
  prompts,
  onSubmitMidday,
  onRetryMiddaySend,
}) => {
  const isRtl = lang === 'AR' || lang === 'UR';
  const BackIcon = isRtl ? ChevronRight : ChevronLeft;

  const [filter, setFilter] = useState<'Open' | 'Recorded' | 'All'>('Open');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<'No issues found' | 'Issue found' | 'Misuse confirmed' | ''>('');
  const [linkedEvents, setLinkedEvents] = useState<string[]>([]);
  const [remarks, setRemarks] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  const filtered = prompts.filter((p) => (filter === 'All' ? true : p.status === filter));
  const selected = prompts.find((p) => p.id === selectedId) ?? null;

  const remarksRequired = outcome !== '' && outcome !== 'No issues found';
  const canSubmit = Boolean(outcome) && (!remarksRequired || remarks.trim().length > 0);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex h-full flex-col bg-slate-50">
      <div className="bg-[#0F2744] px-4 pb-3 pt-3 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {selected && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-lg bg-white/15 p-1 hover:bg-white/25"
              >
                <BackIcon className="h-4 w-4" />
              </button>
            )}
            <div>
              <div className="text-[10px] font-bold text-blue-200">
                SCR-SUP-002 · Phase 1 (MBN) · Mobile Web
              </div>
              <div className="text-sm font-extrabold">Midday Inspection Prompt</div>
            </div>
          </div>
          <LanguagePill lang={lang} onChange={onChangeLang} dark />
        </div>
      </div>

      {!selected ? (
        <div className="phone-scroll flex-1 space-y-3 overflow-y-auto p-3.5">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/80 p-1 text-xs font-bold">
            {(['Open', 'Recorded', 'All'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg py-1.5 transition ${
                  filter === tab ? 'bg-white text-[#0F2744] shadow-xs' : 'text-slate-600'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedId(p.id);
                setOutcome(p.outcome ?? '');
                setLinkedEvents(p.linkedEvents ?? []);
                setRemarks(p.remarks ?? '');
                setPhotos(p.photos ?? []);
              }}
              className="w-full rounded-2xl border border-slate-200 bg-white p-3.5 text-start shadow-xs transition hover:border-[#0F2744]/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#0F2744]">{p.busId}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    p.status === 'Recorded'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {p.status}
                </span>
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-600">
                {p.driverName} · {p.routeName}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Closed at {p.closedAt}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-bold ${
                    p.misuseEvents.length > 0
                      ? 'bg-red-100 text-red-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {p.misuseUnavailable
                    ? 'Misuse feed offline'
                    : `${p.misuseEvents.length} misuse event(s)`}
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="phone-scroll flex-1 space-y-3 overflow-y-auto p-3.5">
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-950">
            School-to-Home trip closed at {selected.closedAt} — please inspect Bus {selected.busId}.
          </div>

          {/* Vehicle Misuse events (INT-05) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
            <div className="text-xs font-extrabold text-slate-800">
              Vehicle Misuse Events Today (INT-05)
            </div>
            {selected.misuseUnavailable ? (
              <div className="mt-2 flex items-center gap-2 rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Vehicle Misuse data unavailable — prompt still works.</span>
              </div>
            ) : selected.misuseEvents.length === 0 ? (
              <p className="mt-1.5 text-xs text-slate-500">No misuse events recorded today.</p>
            ) : (
              <div className="mt-2 space-y-2">
                {selected.misuseEvents.map((ev) => {
                  const checked = linkedEvents.includes(ev.id);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      disabled={selected.status === 'Recorded'}
                      onClick={() =>
                        setLinkedEvents((prev) =>
                          prev.includes(ev.id) ? prev.filter((x) => x !== ev.id) : [...prev, ev.id]
                        )
                      }
                      className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-start text-xs ${
                        checked ? 'border-[#0F2744] bg-blue-50/50' : 'border-slate-200'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked ? 'border-[#0F2744] bg-[#0F2744] text-white' : 'border-slate-300'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">
                          {ev.type} · {ev.time}
                        </div>
                        <div className="text-[11px] text-slate-600">{ev.location}</div>
                        <div className="text-[11px] text-slate-500">{ev.details}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Outcome */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
            <label className="text-xs font-extrabold text-slate-800">
              Inspection Outcome <span className="text-[#C8102E]">*</span>
            </label>
            <div className="mt-2 space-y-1.5">
              {(['No issues found', 'Issue found', 'Misuse confirmed'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={selected.status === 'Recorded'}
                  onClick={() => setOutcome(opt)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-bold ${
                    outcome === opt
                      ? 'border-[#0F2744] bg-[#0F2744] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>{opt}</span>
                  {outcome === opt && <CheckCircle2 className="h-4 w-4" />}
                </button>
              ))}
            </div>
          </div>

          {/* Remarks & Photos */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5">
            <div>
              <div className="mb-1 flex justify-between text-xs font-bold text-slate-700">
                <span>
                  Remarks {remarksRequired && <span className="text-[#C8102E]">*</span>}
                </span>
                <span className="text-[10px] text-slate-400">{remarks.length}/500</span>
              </div>
              <textarea
                rows={2}
                maxLength={500}
                disabled={selected.status === 'Recorded'}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder={remarksRequired ? 'Remarks required...' : 'Optional remarks...'}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs outline-none focus:border-[#0F2744]"
              />
            </div>

            {selected.status !== 'Recorded' && (
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Photos ({photos.length}/3)
                </span>
                {photos.length < 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((prev) => [
                        ...prev,
                        'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=300&q=70',
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Add Photo</span>
                  </button>
                )}
              </div>
            )}

            {photos.length > 0 && (
              <div className="flex gap-2">
                {photos.map((p, i) => (
                  <div key={i} className="relative h-14 w-14 overflow-hidden rounded-xl border">
                    <img src={p} alt="Midday" className="h-full w-full object-cover" />
                    {selected.status !== 'Recorded' && (
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute end-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {selected.status === 'Recorded' ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                  <ShieldCheck className="h-4 w-4" />
                  <span>INT-05 Send Status: {selected.sendStatus}</span>
                </div>
                {selected.sendStatus === 'Failed' && (
                  <button
                    type="button"
                    onClick={() => onRetryMiddaySend(selected.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => {
                if (!outcome) return;
                onSubmitMidday(selected.id, outcome, linkedEvents, remarks, photos);
              }}
              className="w-full rounded-xl bg-[#0F2744] py-3 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-400"
            >
              Submit Inspection (INT-05)
            </button>
          )}
        </div>
      )}
    </div>
  );
};
