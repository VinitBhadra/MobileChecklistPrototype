import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  Phone,
  RefreshCw,
  ScanFace,
  Settings,
  SlidersHorizontal,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  CoordinatorScreenId,
  CriticalAlertItem,
  FollowUpTask,
  InspectionSubmission,
  Language,
} from '../types';
import { CHECKLIST_ITEMS } from '../data/checklist';
import { UI_STRINGS } from '../data/translations';
import { ETLogo, LanguagePill } from './ETLogo';

interface CoordinatorAppProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  screen: CoordinatorScreenId;
  onNavigate: (s: CoordinatorScreenId) => void;
  tabletMode: boolean;
  offline: boolean;
  alerts: CriticalAlertItem[];
  submissions: InspectionSubmission[];
  followUpTasks: FollowUpTask[];
  selectedSubmissionId: string | null;
  onSelectSubmission: (id: string) => void;
  selectedTaskId: string | null;
  onSelectTask: (id: string) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onApproveSubmission: (submissionId: string, selectedRefs: string[] | 'ALL', remarks: string) => void;
  onRejectSubmission: (submissionId: string, remarks: string) => void;
  onRetryIntegration: (type: 'submission' | 'task', id: string, ref: string) => void;
  onAcknowledgeTask: (taskId: string) => void;
  onCloseTask: (taskId: string, outcome: 'RAISE' | 'NO_ACTION', remarks: string) => void;
}

export const CoordinatorApp: React.FC<CoordinatorAppProps> = ({
  lang,
  onChangeLang,
  screen,
  onNavigate,
  tabletMode,
  offline,
  alerts,
  submissions,
  followUpTasks,
  selectedSubmissionId,
  onSelectSubmission,
  selectedTaskId,
  onSelectTask,
  onAcknowledgeAlert,
  onApproveSubmission,
  onRejectSubmission,
  onRetryIntegration,
  onAcknowledgeTask,
  onCloseTask,
}) => {
  const t = UI_STRINGS[lang];
  const isRtl = lang === 'AR' || lang === 'UR';
  const BackIcon = isRtl ? ChevronRight : ChevronLeft;

  const [inboxTab, setInboxTab] = useState<'critical' | 'approvals' | 'followup' | 'other'>('critical');
  const [empId, setEmpId] = useState('COORD-2091');
  const [password, setPassword] = useState('••••••••');

  // Review state (SCR-OCA-002)
  const [checkedRefs, setCheckedRefs] = useState<string[]>([]);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [showPassed, setShowPassed] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    null | { type: 'APPROVE_ALL' | 'APPROVE_SELECTED' | 'REJECT' | 'RAISE' | 'NO_ACTION' }
  >(null);

  // Follow-up remarks
  const [taskRemarks, setTaskRemarks] = useState('');

  // Settings state (SCR-OCA-004)
  const [soundApprovals, setSoundApprovals] = useState(true);
  const [soundFollowup, setSoundFollowup] = useState(true);
  const [soundOther, setSoundOther] = useState(false);
  const [stations, setStations] = useState<string[]>(['Al Quoz', 'Deira']);

  const [callBanner, setCallBanner] = useState<string | null>(null);

  const failSubmissions = useMemo(
    () => submissions.filter((s) => s.overallResult === 'FAIL'),
    [submissions]
  );

  const activeSub =
    failSubmissions.find((s) => s.submissionId === selectedSubmissionId) ?? failSubmissions[0] ?? null;

  const activeTask =
    followUpTasks.find((tk) => tk.taskId === selectedTaskId) ?? followUpTasks[0] ?? null;

  const unackCount = alerts.filter((a) => a.status === 'Awaiting response').length;
  const pendingApprovalCount = failSubmissions.filter(
    (s) => s.dispatcherStatus === 'Awaiting Approval'
  ).length;
  const openTaskCount = followUpTasks.filter(
    (tk) => tk.status === 'Open' || tk.status === 'Acknowledged'
  ).length;

  // Helper to render failed items of activeSub
  const failedItemsOfSub = useMemo(() => {
    if (!activeSub) return [];
    return CHECKLIST_ITEMS.filter((item) => activeSub.answers[item.ref]?.result === 'FAIL');
  }, [activeSub]);

  const passedItemsOfSub = useMemo(() => {
    if (!activeSub) return [];
    return CHECKLIST_ITEMS.filter((item) => activeSub.answers[item.ref]?.result === 'PASS');
  }, [activeSub]);

  const renderInboxList = () => (
    <div className="flex h-full flex-col bg-slate-50">
      <div className="bg-[#0F2744] px-4 pb-3 pt-3 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
              SCR-OCA-001 · Phase 2 (NXP)
            </div>
            <div className="text-base font-extrabold">{t.inbox}</div>
          </div>
          <div className="flex items-center gap-1.5">
            <LanguagePill lang={lang} onChange={onChangeLang} dark />
            <button
              type="button"
              onClick={() => onNavigate('SCR-OCA-004')}
              className="rounded-lg bg-white/15 p-1.5 hover:bg-white/25"
              title="Settings (SCR-OCA-004)"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 Inbox Tabs */}
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-white/10 p-1 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => setInboxTab('critical')}
            className={`rounded-lg py-1.5 transition ${
              inboxTab === 'critical' ? 'bg-[#C8102E] text-white' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            Critical ({unackCount})
          </button>
          <button
            type="button"
            onClick={() => setInboxTab('approvals')}
            className={`rounded-lg py-1.5 transition ${
              inboxTab === 'approvals' ? 'bg-white text-[#0F2744]' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            Approvals ({pendingApprovalCount})
          </button>
          <button
            type="button"
            onClick={() => setInboxTab('followup')}
            className={`rounded-lg py-1.5 transition ${
              inboxTab === 'followup' ? 'bg-white text-[#0F2744]' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            Follow-up ({openTaskCount})
          </button>
          <button
            type="button"
            onClick={() => setInboxTab('other')}
            className={`rounded-lg py-1.5 transition ${
              inboxTab === 'other' ? 'bg-white text-[#0F2744]' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            Other (1)
          </button>
        </div>
      </div>

      {offline && (
        <div className="flex items-center justify-center gap-1.5 bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950">
          <WifiOff className="h-3.5 w-3.5" />
          <span>{t.offlineBanner}</span>
        </div>
      )}

      <div className="phone-scroll flex-1 space-y-2.5 overflow-y-auto p-3">
        {/* Pinned Unacknowledged Critical Alerts stay on top */}
        {inboxTab === 'critical' && (
          <>
            {alerts.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                No critical alerts yet. Fail a Critical check in the Driver App to see live push delivery!
              </div>
            )}
            {alerts.map((al) => {
              const isUnack = al.status === 'Awaiting response';
              return (
                <div
                  key={al.id}
                  className={`rounded-2xl border p-3.5 shadow-xs ${
                    al.status === 'Withdrawn'
                      ? 'border-slate-200 bg-slate-100 opacity-70'
                      : isUnack
                      ? 'animate-critical-pulse border-red-400 bg-red-50'
                      : 'border-amber-300 bg-amber-50/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          al.status === 'Withdrawn'
                            ? 'bg-slate-300 text-slate-700'
                            : isUnack
                            ? 'bg-[#C8102E] text-white'
                            : 'bg-amber-600 text-white'
                        }`}
                      >
                        {al.status === 'Withdrawn' ? 'WITHDRAWN' : 'CRITICAL'}
                      </span>
                      {al.escalated && (
                        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          ESCALATED
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">{al.raisedAt}</span>
                  </div>

                  <div className="mt-2 text-xs font-extrabold text-slate-900">
                    #{al.checkRef} {al.checkTitle}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600">
                    {al.busId} · {al.driverName} · {al.station}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {isUnack && (
                      <button
                        type="button"
                        disabled={offline}
                        onClick={() => onAcknowledgeAlert(al.id)}
                        className="rounded-lg bg-[#C8102E] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-red-700 disabled:opacity-40"
                      >
                        {t.acknowledge}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCallBanner(`Calling ${al.driverName} (+971 50 842 1920)`)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700"
                    >
                      <Phone className="h-3 w-3" />
                      <span>{t.callDriver}</span>
                    </button>
                    {al.submissionId ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSubmission(al.submissionId!);
                          if (!tabletMode) onNavigate('SCR-OCA-002');
                        }}
                        className="rounded-lg bg-[#0F2744] px-2.5 py-1.5 text-[11px] font-bold text-white"
                      >
                        {t.openInspection}
                      </button>
                    ) : (
                      <span className="self-center text-[10px] italic text-slate-500">
                        Inspection in progress
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {inboxTab === 'approvals' && (
          <>
            {failSubmissions.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                No failed inspections awaiting approval.
              </div>
            )}
            {failSubmissions.map((sub) => (
              <button
                key={sub.submissionId}
                type="button"
                onClick={() => {
                  onSelectSubmission(sub.submissionId);
                  setCheckedRefs([]);
                  setReviewRemarks('');
                  if (!tabletMode) onNavigate('SCR-OCA-002');
                }}
                className={`w-full rounded-2xl border bg-white p-3.5 text-start shadow-xs transition hover:border-[#0F2744]/40 ${
                  selectedSubmissionId === sub.submissionId && tabletMode
                    ? 'border-[#0F2744] ring-2 ring-[#0F2744]/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#0F2744]">{sub.busId}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      sub.dispatcherStatus === 'Approved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : sub.dispatcherStatus === 'Rejected — Review Required'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {sub.dispatcherStatus}
                  </span>
                </div>
                <div className="mt-1 text-[11px] font-medium text-slate-600">
                  {sub.driverName} · {sub.station} · {sub.submittedAt}
                </div>
                <div className="mt-1.5 text-[11px] font-bold text-[#C8102E]">
                  Result: FAIL · Record {sub.recordNo}
                </div>
              </button>
            ))}
          </>
        )}

        {inboxTab === 'followup' && (
          <>
            {followUpTasks.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                No Follow-up Tasks. Submit a PASS inspection with Medium/Low failures (BR-07) to see one here.
              </div>
            )}
            {followUpTasks.map((tk) => (
              <button
                key={tk.taskId}
                type="button"
                onClick={() => {
                  onSelectTask(tk.taskId);
                  setTaskRemarks('');
                  if (!tabletMode) onNavigate('SCR-OCA-003');
                }}
                className="w-full rounded-2xl border border-slate-200 bg-white p-3.5 text-start shadow-xs transition hover:border-[#0F2744]/40"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-extrabold text-[#0F2744]">{tk.taskNo}</span>
                  <div className="flex items-center gap-1">
                    {tk.escalated && (
                      <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        ESCALATED
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        tk.status.startsWith('Closed')
                          ? 'bg-emerald-100 text-emerald-700'
                          : tk.status === 'Acknowledged'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {tk.status}
                    </span>
                  </div>
                </div>
                <div className="mt-1 text-xs font-bold text-slate-800">
                  {tk.busId} · {tk.station}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {tk.failedPoints.length} Medium/Low failure(s) · Created {tk.createdAt}
                </div>
              </button>
            ))}
          </>
        )}

        {inboxTab === 'other' && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                07:00 CUTOFF
              </span>
              <span className="text-[11px] text-slate-500">07:00 AM</span>
            </div>
            <div className="mt-2 font-bold text-slate-900">
              Bus ET-BUS-0305 not inspected. Departure may be at risk.
            </div>
            <div className="mt-0.5 text-[11px] text-slate-600">Station: Al Quoz</div>
          </div>
        )}
      </div>
    </div>
  );

  const renderInspectionReview = () => {
    if (!activeSub) {
      return (
        <div className="flex h-full items-center justify-center p-6 text-center text-xs text-slate-500">
          Select a failed inspection from Approvals to review.
        </div>
      );
    }

    const isActioned = activeSub.dispatcherStatus !== 'Awaiting Approval';
    const approvableRefs = failedItemsOfSub
      .filter((i) => i.integrationRoute !== 'NONE')
      .map((i) => i.ref);

    return (
      <div className="flex h-full flex-col bg-slate-50">
        <div className="flex items-center justify-between bg-[#0F2744] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            {!tabletMode && (
              <button
                type="button"
                onClick={() => onNavigate('SCR-OCA-001')}
                className="rounded-lg bg-white/15 p-1 hover:bg-white/25"
              >
                <BackIcon className="h-4 w-4" />
              </button>
            )}
            <div>
              <div className="text-[10px] font-bold text-blue-200">SCR-OCA-002 · Inspection Review</div>
              <div className="text-sm font-extrabold">
                {activeSub.busId} · {activeSub.recordNo}
              </div>
            </div>
          </div>
          <span className="rounded-full bg-[#C8102E] px-2.5 py-0.5 text-[10px] font-extrabold">
            FAIL
          </span>
        </div>

        {offline && (
          <div className="flex items-center justify-center gap-1.5 bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950">
            <WifiOff className="h-3.5 w-3.5" />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        <div className="phone-scroll flex-1 space-y-3 overflow-y-auto p-3.5">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Driver</span>
              <span className="font-bold text-slate-900">
                {activeSub.driverName} ({activeSub.driverId})
              </span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-slate-500">Odometer / Fuel</span>
              <span className="font-semibold text-slate-800">
                {activeSub.odometer.toLocaleString()} km · {activeSub.fuelLevel}
              </span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-slate-500">Status</span>
              <span className="font-bold text-[#0F2744]">{activeSub.dispatcherStatus}</span>
            </div>
          </div>

          {/* Failed Points */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold text-slate-700">
              Failed Points ({failedItemsOfSub.length})
            </div>
            {failedItemsOfSub.map((item) => {
              const ans = activeSub.answers[item.ref];
              const disabledCheck = isActioned || item.integrationRoute === 'NONE';
              const isChecked = checkedRefs.includes(item.ref);
              return (
                <div
                  key={item.ref}
                  className="rounded-2xl border border-slate-200 bg-white p-3 text-xs shadow-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      disabled={disabledCheck}
                      onClick={() =>
                        setCheckedRefs((prev) =>
                          prev.includes(item.ref)
                            ? prev.filter((r) => r !== item.ref)
                            : [...prev, item.ref]
                        )
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        disabledCheck
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100'
                          : isChecked
                          ? 'border-[#0F2744] bg-[#0F2744] text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isChecked && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-slate-900">#{item.ref}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            item.severity === 'High' || ans?.failedSubChecks?.includes('12.4')
                              ? 'bg-red-100 text-red-700'
                              : 'bg-orange-100 text-orange-700'
                          }`}
                        >
                          {item.severity === 'See sub-items'
                            ? ans?.failedSubChecks?.includes('12.4')
                              ? 'High'
                              : 'Medium'
                            : item.severity}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {item.integrationRoute === 'MRO_SR'
                            ? 'MRO Service Request'
                            : item.integrationRoute === 'SF_CASE'
                            ? 'Salesforce Case'
                            : 'None (record only)'}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-slate-800">{item.text[lang]}</p>
                      {ans?.failedSubChecks && (
                        <div className="mt-1 text-[11px] font-semibold text-red-700">
                          Sub-checks: {ans.failedSubChecks.join(', ')}
                        </div>
                      )}
                      {ans?.comment && (
                        <div className="mt-1 rounded-lg bg-slate-50 px-2 py-1 text-[11px] italic text-slate-600">
                          “{ans.comment}”
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Collapsed Passed Items */}
          <button
            type="button"
            onClick={() => setShowPassed(!showPassed)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
          >
            <span>Show all passed items ({passedItemsOfSub.length})</span>
            <ChevronDown className={`h-4 w-4 transition ${showPassed ? 'rotate-180' : ''}`} />
          </button>
          {showPassed && (
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-[11px] text-slate-500">
              {passedItemsOfSub.map((p) => `#${p.ref}`).join(', ')}
            </div>
          )}

          {/* Integration Result Panel (shown after approval) */}
          {activeSub.integrationResults && activeSub.integrationResults.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
              <div className="font-extrabold text-emerald-900">Integration Result Panel</div>
              <div className="mt-2 space-y-1.5">
                {activeSub.integrationResults.map((ir) => (
                  <div
                    key={ir.ref}
                    className="flex items-center justify-between rounded-xl bg-white px-2.5 py-2 text-[11px]"
                  >
                    <div>
                      <div className="font-bold text-slate-800">
                        #{ir.ref} · {ir.route === 'MRO_SR' ? 'MRO SR' : 'SF Case'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {ir.referenceNo ?? ir.error}
                      </div>
                    </div>
                    {ir.status === 'Failed' ? (
                      <button
                        type="button"
                        onClick={() => onRetryIntegration('submission', activeSub.submissionId, ir.ref)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2 py-1 text-[10px] font-bold text-white"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Retry</span>
                      </button>
                    ) : (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {ir.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isActioned && (
            <div className="rounded-2xl border border-slate-200 bg-white p-3">
              <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
                <span>Coordinator Remarks (required on Reject)</span>
                <span className="text-[10px] text-slate-400">{reviewRemarks.length}/500</span>
              </div>
              <textarea
                rows={2}
                maxLength={500}
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
                placeholder="Enter approval note or mandatory rejection reason..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs outline-none focus:border-[#0F2744]"
              />
            </div>
          )}
        </div>

        {!isActioned && (
          <div className="space-y-2 border-t border-slate-200 bg-white p-3">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={offline || approvableRefs.length === 0}
                onClick={() => setConfirmAction({ type: 'APPROVE_ALL' })}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white disabled:opacity-40"
              >
                {t.approveAll}
              </button>
              <button
                type="button"
                disabled={offline || !reviewRemarks.trim()}
                onClick={() => setConfirmAction({ type: 'REJECT' })}
                className="flex-1 rounded-xl border border-red-300 bg-red-50 py-2.5 text-xs font-bold text-[#C8102E] disabled:opacity-40"
              >
                {t.reject}
              </button>
            </div>
            {checkedRefs.length > 0 && (
              <button
                type="button"
                disabled={offline}
                onClick={() => setConfirmAction({ type: 'APPROVE_SELECTED' })}
                className="w-full rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white disabled:opacity-40"
              >
                {t.approveSelected} ({checkedRefs.length})
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderFollowUpTask = () => {
    if (!activeTask) {
      return (
        <div className="flex h-full items-center justify-center p-6 text-center text-xs text-slate-500">
          Select a Follow-up Task from the Inbox.
        </div>
      );
    }

    const isClosed = activeTask.status.startsWith('Closed');
    const isAck = activeTask.status === 'Acknowledged';

    return (
      <div className="flex h-full flex-col bg-slate-50">
        <div className="flex items-center justify-between bg-[#0F2744] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            {!tabletMode && (
              <button
                type="button"
                onClick={() => onNavigate('SCR-OCA-001')}
                className="rounded-lg bg-white/15 p-1 hover:bg-white/25"
              >
                <BackIcon className="h-4 w-4" />
              </button>
            )}
            <div>
              <div className="text-[10px] font-bold text-blue-200">
                SCR-OCA-003 · Follow-up Task (BR-07)
              </div>
              <div className="text-sm font-extrabold">
                {activeTask.taskNo} · {activeTask.busId}
              </div>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-extrabold">
            PASS
          </span>
        </div>

        {offline && (
          <div className="flex items-center justify-center gap-1.5 bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950">
            <WifiOff className="h-3.5 w-3.5" />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        <div className="phone-scroll flex-1 space-y-3 overflow-y-auto p-3.5">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Task Status</span>
              <span className="font-bold text-[#0F2744]">{activeTask.status}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-slate-500">Record No.</span>
              <span className="font-mono font-semibold">{activeTask.recordNo}</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Bus was released (Result = PASS). Close the entire inspection with one action after acknowledging.
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-extrabold text-slate-700">
              Medium / Low Failures ({activeTask.failedPoints.length})
            </div>
            {activeTask.failedPoints.map((fp) => (
              <div key={fp.ref} className="rounded-2xl border border-slate-200 bg-white p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900">#{fp.ref}</span>
                  <div className="flex items-center gap-1">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        fp.severity === 'Medium'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {fp.severity}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold">
                      {fp.route === 'MRO_SR' ? 'MRO SR' : fp.route === 'SF_CASE' ? 'SF Case' : 'None'}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-slate-700">{fp.title}</p>
              </div>
            ))}
          </div>

          {activeTask.integrationResults && activeTask.integrationResults.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
              <div className="font-extrabold text-emerald-900">Integration Result Panel</div>
              <div className="mt-2 space-y-1.5">
                {activeTask.integrationResults.map((ir) => (
                  <div key={ir.ref} className="flex items-center justify-between rounded-xl bg-white px-2.5 py-2 text-[11px]">
                    <span>
                      #{ir.ref} · {ir.referenceNo}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {ir.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isClosed && (
            <div className="rounded-2xl border border-slate-200 bg-white p-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Remarks (required for Close – No Action)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={taskRemarks}
                onChange={(e) => setTaskRemarks(e.target.value)}
                placeholder="Optional note or reason for no action..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs outline-none focus:border-[#0F2744]"
              />
            </div>
          )}
        </div>

        {!isClosed && (
          <div className="space-y-2 border-t border-slate-200 bg-white p-3">
            {activeTask.status === 'Open' ? (
              <button
                type="button"
                disabled={offline}
                onClick={() => onAcknowledgeTask(activeTask.taskId)}
                className="w-full rounded-xl bg-[#0F2744] py-3 text-xs font-bold text-white disabled:opacity-40"
              >
                {t.acknowledge} (Stop 24h Timer)
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={offline || !isAck}
                  onClick={() => setConfirmAction({ type: 'RAISE' })}
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white disabled:opacity-40"
                >
                  {t.raiseRequests}
                </button>
                <button
                  type="button"
                  disabled={offline || !isAck || !taskRemarks.trim()}
                  onClick={() => setConfirmAction({ type: 'NO_ACTION' })}
                  className="flex-1 rounded-xl border border-slate-300 bg-slate-100 py-2.5 text-xs font-bold text-slate-800 disabled:opacity-40"
                >
                  {t.closeNoAction}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="relative flex h-full flex-col bg-slate-50">
      {callBanner && (
        <div className="absolute inset-x-4 top-14 z-50 flex items-center justify-between rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs text-white shadow-lg">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-emerald-400" />
            <span>{callBanner}</span>
          </div>
          <button type="button" onClick={() => setCallBanner(null)} className="text-red-400 font-bold">
            End
          </button>
        </div>
      )}

      {/* SCR-OCA-000: Coordinator Login */}
      {screen === 'SCR-OCA-000' && (
        <div className="flex flex-1 flex-col justify-between bg-white p-5">
          <div>
            <div className="flex items-center justify-between">
              <ETLogo />
              <LanguagePill lang={lang} onChange={onChangeLang} />
            </div>
            <div className="mt-7">
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">
                SCR-OCA-000 · Phase 2 (NXP)
              </span>
              <h1 className="mt-2.5 text-2xl font-bold text-[#0F2744]">{t.coordinatorLogin}</h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Operations Coordinator Mobile & Tablet App · Push Enabled
              </p>
            </div>
            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t.employeeId}
                </label>
                <input
                  type="text"
                  value={empId}
                  onChange={(e) => setEmpId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t.password}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>
              <button
                type="button"
                onClick={() => onNavigate('SCR-OCA-001')}
                className="w-full rounded-xl bg-[#0F2744] py-3 text-sm font-bold text-white"
              >
                {t.login} & Register Push
              </button>
              <button
                type="button"
                onClick={() => onNavigate('SCR-OCA-001')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700"
              >
                <ScanFace className="h-4 w-4 text-[#0F2744]" />
                <span>{t.loginFaceId}</span>
              </button>
            </div>
          </div>
          <p className="text-center text-[11px] text-slate-400">
            Registers device for 10s critical alert push delivery (NFR10).
          </p>
        </div>
      )}

      {/* SCR-OCA-004: Settings */}
      {screen === 'SCR-OCA-004' && (
        <div className="flex flex-1 flex-col bg-slate-50">
          <div className="flex items-center justify-between bg-[#0F2744] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('SCR-OCA-001')}
                className="rounded-lg bg-white/15 p-1 hover:bg-white/25"
              >
                <BackIcon className="h-4 w-4" />
              </button>
              <div>
                <div className="text-[10px] font-bold text-blue-200">SCR-OCA-004</div>
                <div className="text-sm font-extrabold">{t.settings}</div>
              </div>
            </div>
            <SlidersHorizontal className="h-4 w-4" />
          </div>

          <div className="phone-scroll flex-1 space-y-3.5 overflow-y-auto p-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <Volume2 className="h-4 w-4 text-[#0F2744]" />
                <span>Notification Sounds</span>
              </div>
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-red-700">Critical Alerts</div>
                    <div className="text-[10px] text-slate-500">Cannot be muted (Section 7.5)</div>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-bold text-red-700">
                    <Lock className="h-3 w-3" />
                    <span>Always ON</span>
                  </div>
                </div>
                {[
                  { label: 'Approvals (Fail Submissions)', val: soundApprovals, set: setSoundApprovals },
                  { label: 'Follow-up Tasks', val: soundFollowup, set: setSoundFollowup },
                  { label: 'Other Notifications', val: soundOther, set: setSoundOther },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <button
                      type="button"
                      onClick={() => row.set(!row.val)}
                      className={`h-6 w-11 rounded-full p-0.5 transition ${
                        row.val ? 'bg-[#0F2744]' : 'bg-slate-300'
                      }`}
                    >
                      <div
                        className={`h-5 w-5 rounded-full bg-white transition ${
                          row.val ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
              <div className="text-xs font-extrabold text-slate-800">Language (EN / AR / UR)</div>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {(['EN', 'AR', 'UR'] as Language[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => onChangeLang(l)}
                    className={`rounded-xl border py-2 text-xs font-bold ${
                      lang === l
                        ? 'border-[#0F2744] bg-[#0F2744] text-white'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
              <div className="text-xs font-extrabold text-slate-800">Assigned Stations Shown</div>
              <div className="mt-2.5 space-y-2 text-xs">
                {['Al Quoz', 'Deira', 'Abu Hail'].map((st) => {
                  const active = stations.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setStations((prev) =>
                          prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
                        )
                      }
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2"
                    >
                      <span className="font-semibold text-slate-700">{st}</span>
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded ${
                          active ? 'bg-[#0F2744] text-white' : 'border border-slate-300'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tablet split view or Phone single view */}
      {screen !== 'SCR-OCA-000' && screen !== 'SCR-OCA-004' && (
        <div className={`flex flex-1 overflow-hidden ${tabletMode ? 'grid grid-cols-2 divide-x divide-slate-200' : ''}`}>
          {tabletMode ? (
            <>
              <div className="h-full overflow-hidden">{renderInboxList()}</div>
              <div className="h-full overflow-hidden">
                {inboxTab === 'followup' ? renderFollowUpTask() : renderInspectionReview()}
              </div>
            </>
          ) : (
            <div className="h-full w-full overflow-hidden">
              {screen === 'SCR-OCA-001' && renderInboxList()}
              {screen === 'SCR-OCA-002' && renderInspectionReview()}
              {screen === 'SCR-OCA-003' && renderFollowUpTask()}
            </div>
          )}
        </div>
      )}

      {/* Irreversible Action Confirmation Sheet */}
      {confirmAction && (
        <div className="absolute inset-0 z-50 flex flex-col justify-end bg-black/50">
          <div className="rounded-t-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#0F2744]">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                <h3 className="text-sm font-extrabold">Confirm Irreversible Action</h3>
              </div>
              <button type="button" onClick={() => setConfirmAction(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              {confirmAction.type === 'APPROVE_ALL' &&
                'Approve all failed points and trigger MRO Service Requests / Salesforce Cases immediately.'}
              {confirmAction.type === 'APPROVE_SELECTED' &&
                `Partially approve ${checkedRefs.length} selected failed point(s) and create their integration requests.`}
              {confirmAction.type === 'REJECT' &&
                'Reject this inspection and return it to the driver for full re-inspection. No integration will be called.'}
              {confirmAction.type === 'RAISE' &&
                'Close this Follow-up Task and create MRO / Salesforce requests for all listed points with a route.'}
              {confirmAction.type === 'NO_ACTION' &&
                'Close this Follow-up Task with No Action. No external requests will be created.'}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-slate-700"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  const act = confirmAction.type;
                  setConfirmAction(null);
                  if (act === 'APPROVE_ALL' && activeSub) {
                    onApproveSubmission(activeSub.submissionId, 'ALL', reviewRemarks);
                  } else if (act === 'APPROVE_SELECTED' && activeSub) {
                    onApproveSubmission(activeSub.submissionId, checkedRefs, reviewRemarks);
                  } else if (act === 'REJECT' && activeSub) {
                    onRejectSubmission(activeSub.submissionId, reviewRemarks);
                  } else if (act === 'RAISE' && activeTask) {
                    onCloseTask(activeTask.taskId, 'RAISE', taskRemarks);
                  } else if (act === 'NO_ACTION' && activeTask) {
                    onCloseTask(activeTask.taskId, 'NO_ACTION', taskRemarks);
                  }
                }}
                className={`flex-1 rounded-xl py-2.5 text-xs font-bold text-white ${
                  confirmAction.type === 'REJECT' ? 'bg-[#C8102E]' : 'bg-[#0F2744]'
                }`}
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
