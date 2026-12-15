import React, { useMemo, useState } from 'react';
import { Battery, Signal, Wifi } from 'lucide-react';
import {
  AppMode,
  AuditEvent,
  BusRecord,
  BusStatusState,
  CheckAnswer,
  CoordinatorScreenId,
  CriticalAlertItem,
  DriverScreenId,
  FollowUpTask,
  InspectionSubmission,
  IntegrationResultRow,
  Language,
  MiddayPromptItem,
} from './types';
import { BUS_MASTER, CHECKLIST_ITEMS } from './data/checklist';
import { DriverApp } from './components/DriverApp';
import { CoordinatorApp } from './components/CoordinatorApp';
import { SupervisorMiddayApp } from './components/SupervisorMiddayApp';
import { PrototypeSidebar } from './components/PrototypeSidebar';

const nowTime = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function buildAllPassAnswers(): Record<string, CheckAnswer> {
  const out: Record<string, CheckAnswer> = {};
  const ts = nowTime();
  CHECKLIST_ITEMS.forEach((item) => {
    out[item.ref] = { result: 'PASS', answeredAt: ts };
  });
  return out;
}

const INITIAL_MIDDAY_PROMPTS: MiddayPromptItem[] = [
  {
    id: 'MD-1',
    busId: 'ET-BUS-0187',
    driverName: 'Khalid Al-Dhaheri',
    routeName: 'Route AQ-08 · School-to-Home',
    closedAt: '14:32',
    status: 'Open',
    misuseEvents: [
      {
        id: 'VM-901',
        type: 'Harsh Braking / Speeding',
        time: '14:18 – 14:21',
        location: 'Al Khail Rd Exit 14',
        details: 'Speed 92 km/h in 80 km/h zone followed by sudden deceleration.',
      },
      {
        id: 'VM-902',
        type: 'Unscheduled Stop',
        time: '14:26 – 14:29',
        location: 'Al Quoz Industrial 2',
        details: 'Bus stationary 3m 10s off approved route.',
      },
    ],
  },
  {
    id: 'MD-2',
    busId: 'ET-BUS-0305',
    driverName: 'Saeed Al-Nuaimi',
    routeName: 'Route AQ-22 · School-to-Home',
    closedAt: '14:40',
    status: 'Open',
    misuseEvents: [],
  },
];

export function App() {
  const [appMode, setAppMode] = useState<AppMode>('driver');
  const [lang, setLang] = useState<Language>('EN');
  const [driverScreen, setDriverScreen] = useState<DriverScreenId>('SCR-DRV-000');
  const [coordScreen, setCoordScreen] = useState<CoordinatorScreenId>('SCR-OCA-001');
  const [tabletMode, setTabletMode] = useState(false);
  const [offline, setOffline] = useState(false);

  // Driver flow state
  const [loggedIn, setLoggedIn] = useState(false);
  const [hasChosenLanguageOnce, setHasChosenLanguageOnce] = useState(false);
  const [selectedBus, setSelectedBus] = useState<BusRecord | null>(BUS_MASTER[0]);
  const [odometer, setOdometer] = useState(String(BUS_MASTER[0].lastOdometer + 14));
  const [fuelLevel, setFuelLevel] = useState('3/4');
  const [driverRemarks, setDriverRemarks] = useState('');
  const [draftSaved, setDraftSaved] = useState(false);
  const [answers, setAnswers] = useState<Record<string, CheckAnswer>>({});

  // Shared records (Driver <-> Coordinator)
  const [alerts, setAlerts] = useState<CriticalAlertItem[]>([]);
  const [submissions, setSubmissions] = useState<InspectionSubmission[]>([]);
  const [followUpTasks, setFollowUpTasks] = useState<FollowUpTask[]>([]);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(null);
  const [activeAlertId, setActiveAlertId] = useState<string | null>(null);
  const [selectedCoordSubId, setSelectedCoordSubId] = useState<string | null>(null);
  const [selectedCoordTaskId, setSelectedCoordTaskId] = useState<string | null>(null);

  // Midday prompts
  const [middayPrompts, setMiddayPrompts] = useState<MiddayPromptItem[]>(INITIAL_MIDDAY_PROMPTS);

  // Audit trail
  const [audits, setAudits] = useState<AuditEvent[]>([
    {
      id: 'aud-init',
      code: 'SYS',
      description: 'Prototype Ready',
      actor: 'System',
      detail: 'Loaded ET-SBA-FRS-002 v5.3 (17 categories, 35 screens, 44 checks)',
      timestamp: nowTime(),
    },
  ]);

  const logAudit = (code: string, description: string, detail: string, actor = 'Mohammed Al-Rashidi') => {
    setAudits((prev) => [
      {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        code,
        description,
        actor,
        detail,
        timestamp: nowTime(),
      },
      ...prev,
    ]);
  };

  const latestSubmissionForBus = (busId: string) =>
    submissions.find((s) => s.busId === busId);

  const activeSubmission =
    submissions.find((s) => s.submissionId === activeSubmissionId) ?? submissions[0] ?? null;

  const activeAlert =
    alerts.find((a) => a.id === activeAlertId) ?? alerts[0] ?? null;

  // Section 3.3 Vehicle-Inspection Status State for current bus
  const currentBusState: BusStatusState = useMemo(() => {
    const busId = selectedBus?.busId ?? BUS_MASTER[0].busId;
    const sub = latestSubmissionForBus(busId);
    if (!sub) return 'Not Started';
    if (sub.dispatcherStatus === 'Rejected — Review Required') return 'Rejected – Resubmission Required';
    if (sub.dispatcherStatus === 'Approved') return 'Approved – Integration Triggered';
    if (sub.overallResult === 'FAIL') return 'Submitted – Pending Review';
    if (sub.followUpTaskId) {
      const task = followUpTasks.find((t) => t.taskId === sub.followUpTaskId);
      if (task?.status.startsWith('Closed')) return 'Passed – Follow-up Task Closed';
      return 'Passed – Follow-up Task Open';
    }
    return 'Passed';
  }, [selectedBus, submissions, followUpTasks]);

  const br09StatusForBus = (busId: string) => {
    const sub = latestSubmissionForBus(busId);
    if (!sub) {
      if (draftSaved && Object.keys(answers).length > 0 && selectedBus?.busId === busId) {
        return { allowed: false, reasonCode: 'DRAFT' as const };
      }
      return { allowed: false, reasonCode: 'NOT_STARTED' as const };
    }
    if (sub.dispatcherStatus === 'Rejected — Review Required') {
      return { allowed: false, reasonCode: 'REJECTED' as const };
    }
    if (sub.overallResult === 'FAIL' && sub.dispatcherStatus !== 'Approved') {
      return { allowed: false, reasonCode: 'PENDING_FAIL' as const };
    }
    return { allowed: true };
  };

  const handleAnswerCheck = (
    ref: string,
    ans: CheckAnswer,
    triggeredCritical?: { title: string; checkRef: string }
  ) => {
    setAnswers((prev) => ({ ...prev, [ref]: ans }));
    setDraftSaved(false);

    logAudit(
      'AUD-002',
      'Check Answered',
      `#${ref} → ${ans.result}${ans.failedSubChecks ? ` (${ans.failedSubChecks.join(', ')})` : ''}`
    );

    const busId = selectedBus?.busId ?? BUS_MASTER[0].busId;

    // If driver switched away from a previously raised Critical FAIL, withdraw alert (AUD-013)
    if (ans.result !== 'FAIL' || (ref === '12' && !ans.failedSubChecks?.includes('12.4'))) {
      setAlerts((prev) =>
        prev.map((al) => {
          const matchesRef =
            al.busId === busId &&
            (al.checkRef === ref || (ref === '12' && al.checkRef === '12.4')) &&
            al.status !== 'Withdrawn';
          if (matchesRef) {
            logAudit('AUD-013', 'Critical Alert Withdrawn', `Alert ${al.id} withdrawn by driver change`);
            return { ...al, status: 'Withdrawn' };
          }
          return al;
        })
      );
    }

    // If Critical FAIL triggered, create instant alert (AUD-011)
    if (triggeredCritical) {
      const newAlert: CriticalAlertItem = {
        id: `ALT-${Math.floor(1000 + Math.random() * 9000)}`,
        busId,
        driverName: 'Mohammed Al-Rashidi',
        station: selectedBus?.station ?? 'Al Quoz',
        checkRef: triggeredCritical.checkRef,
        checkTitle: triggeredCritical.title,
        raisedAt: nowTime(),
        status: 'Awaiting response',
      };
      setAlerts((prev) => [newAlert, ...prev]);
      setActiveAlertId(newAlert.id);
      logAudit(
        'AUD-011',
        'Critical Alert Raised',
        `${newAlert.id}: #${triggeredCritical.checkRef} on ${busId}`
      );
    }
  };

  const handleSubmitInspection = (overrideAnswers?: Record<string, CheckAnswer>) => {
    const bus = selectedBus ?? BUS_MASTER[0];
    const usedAnswers = overrideAnswers ?? answers;
    const subId = crypto.randomUUID ? crypto.randomUUID() : `sub-${Date.now()}`;
    const recordNo = `DC-2026-${Math.floor(10000 + Math.random() * 89999)}`;

    // Evaluate BR-04 & collect Medium/Low items for BR-07
    let hasHighFail = false;
    const medLowFailures: FollowUpTask['failedPoints'] = [];

    CHECKLIST_ITEMS.forEach((item) => {
      const a = usedAnswers[item.ref];
      if (!a || a.result !== 'FAIL') return;
      if (item.isGroupHeader && item.subChecks) {
        const subs = a.failedSubChecks ?? [];
        const anyHigh = subs.some((sr) => item.subChecks!.find((s) => s.ref === sr)?.severity === 'High');
        if (anyHigh) {
          hasHighFail = true;
        } else if (subs.length > 0) {
          medLowFailures.push({
            ref: item.ref,
            title: `${item.text.EN} (${subs.join(', ')})`,
            severity: 'Medium',
            route: item.integrationRoute,
            subChecks: subs,
            comment: a.comment,
            photos: a.photos,
          });
        }
      } else {
        if (item.severity === 'High') {
          hasHighFail = true;
        } else {
          medLowFailures.push({
            ref: item.ref,
            title: item.text.EN,
            severity: item.severity === 'Medium' ? 'Medium' : 'Low',
            route: item.integrationRoute,
            comment: a.comment,
            photos: a.photos,
          });
        }
      }
    });

    const overallResult: 'PASS' | 'FAIL' = hasHighFail ? 'FAIL' : 'PASS';

    let taskId: string | undefined;
    let dispatcherStatus: InspectionSubmission['dispatcherStatus'] = 'NONE';

    if (overallResult === 'FAIL') {
      dispatcherStatus = 'Awaiting Approval';
    } else if (medLowFailures.length > 0) {
      dispatcherStatus = 'Follow-up Task Raised';
      taskId = `task-${Date.now()}`;
      const taskNo = `FT-${Math.floor(1000000 + Math.random() * 8999999)}`;
      const newTask: FollowUpTask = {
        taskId,
        taskNo,
        submissionId: subId,
        recordNo,
        busId: bus.busId,
        driverName: 'Mohammed Al-Rashidi',
        station: bus.station,
        createdAt: nowTime(),
        status: 'Open',
        failedPoints: medLowFailures,
      };
      setFollowUpTasks((prev) => [newTask, ...prev]);
      setSelectedCoordTaskId(taskId);
      logAudit(
        'AUD-017',
        'Follow-up Task Created',
        `${taskNo} for ${bus.busId} (${medLowFailures.length} Med/Low failures)`
      );
    }

    const newSub: InspectionSubmission = {
      submissionId: subId,
      recordNo,
      busId: bus.busId,
      driverId: 'EMP-10482',
      driverName: 'Mohammed Al-Rashidi',
      station: bus.station,
      submittedAt: nowTime(),
      odometer: Number(odometer) || bus.lastOdometer + 14,
      fuelLevel: fuelLevel || '3/4',
      driverRemarks,
      overallResult,
      dispatcherStatus,
      answers: usedAnswers,
      followUpTaskId: taskId,
    };

    setSubmissions((prev) => [newSub, ...prev]);
    setActiveSubmissionId(subId);
    if (overallResult === 'FAIL') {
      setSelectedCoordSubId(subId);
    }

    // Link open critical alerts for this bus to this submission
    setAlerts((prev) =>
      prev.map((al) => (al.busId === bus.busId && !al.submissionId ? { ...al, submissionId: subId } : al))
    );

    logAudit('AUD-003', 'Inspection Submitted', `${recordNo} (${bus.busId}) → ${overallResult}`);
    setDriverScreen('SCR-DRV-004');
  };

  // Coordinator Actions
  const handleAcknowledgeAlert = (alertId: string) => {
    const ts = nowTime();
    setAlerts((prev) =>
      prev.map((al) =>
        al.id === alertId
          ? { ...al, status: 'Acknowledged', acknowledgedBy: 'Tariq Al-Mansoori', acknowledgedAt: ts }
          : al
      )
    );
    logAudit('AUD-012', 'Critical Alert Acknowledged', `Alert ${alertId} acknowledged`, 'Tariq Al-Mansoori');
  };

  const buildIntegrationsForRefs = (refs: string[]): IntegrationResultRow[] => {
    const ts = nowTime();
    return refs
      .map((ref) => CHECKLIST_ITEMS.find((i) => i.ref === ref))
      .filter((i): i is NonNullable<typeof i> => Boolean(i && i.integrationRoute !== 'NONE'))
      .map((item, idx) => {
        const isMro = item.integrationRoute === 'MRO_SR';
        const refNo = isMro
          ? `SR-${Math.floor(4800 + Math.random() * 400)}`
          : `CS-${Math.floor(10200 + Math.random() * 800)}`;
        logAudit(
          isMro ? 'AUD-007' : 'AUD-009',
          isMro ? 'Service Request Created (MRO)' : 'BRU Case Created',
          `#${item.ref} → ${refNo}`,
          'System'
        );
        return {
          ref: item.ref,
          checkTitle: item.text.EN,
          route: item.integrationRoute,
          status: idx === 1 ? ('Failed' as const) : ('Created' as const),
          referenceNo: idx === 1 ? undefined : refNo,
          error: idx === 1 ? 'Timeout 504 (tap Retry)' : undefined,
          timestamp: ts,
        };
      });
  };

  const handleApproveSubmission = (submissionId: string, selectedRefs: string[] | 'ALL', remarks: string) => {
    const sub = submissions.find((s) => s.submissionId === submissionId);
    if (!sub) return;
    const allFailedRefs = CHECKLIST_ITEMS.filter(
      (i) => sub.answers[i.ref]?.result === 'FAIL' && i.integrationRoute !== 'NONE'
    ).map((i) => i.ref);
    const refsToApprove = selectedRefs === 'ALL' ? allFailedRefs : selectedRefs;
    const integrationResults = buildIntegrationsForRefs(refsToApprove);

    setSubmissions((prev) =>
      prev.map((s) =>
        s.submissionId === submissionId
          ? {
              ...s,
              dispatcherStatus: 'Approved',
              dispatcherRemarks: remarks || 'Approved for workshop action.',
              approvedBy: 'Tariq Al-Mansoori',
              approvedAt: nowTime(),
              integrationResults,
            }
          : s
      )
    );

    logAudit(
      selectedRefs === 'ALL' ? 'AUD-004' : 'AUD-006',
      selectedRefs === 'ALL' ? 'Dispatcher Approved' : 'Partial Approval',
      `${sub.recordNo}: approved [${refsToApprove.join(', ')}]`,
      'Tariq Al-Mansoori'
    );
  };

  const handleRejectSubmission = (submissionId: string, remarks: string) => {
    const sub = submissions.find((s) => s.submissionId === submissionId);
    if (!sub) return;
    setSubmissions((prev) =>
      prev.map((s) =>
        s.submissionId === submissionId
          ? { ...s, dispatcherStatus: 'Rejected — Review Required', dispatcherRemarks: remarks }
          : s
      )
    );
    logAudit('AUD-005', 'Dispatcher Rejected', `${sub.recordNo}: ${remarks}`, 'Tariq Al-Mansoori');
  };

  const handleRetryIntegration = (type: 'submission' | 'task', id: string, ref: string) => {
    const refNo = `SR-${Math.floor(4900 + Math.random() * 500)}`;
    if (type === 'submission') {
      setSubmissions((prev) =>
        prev.map((s) =>
          s.submissionId === id
            ? {
                ...s,
                integrationResults: s.integrationResults?.map((ir) =>
                  ir.ref === ref ? { ...ir, status: 'Created', referenceNo: refNo, error: undefined } : ir
                ),
              }
            : s
        )
      );
    }
    logAudit('AUD-015', 'Integration Retry / Failure', `Manual retry succeeded for #${ref} → ${refNo}`, 'Tariq Al-Mansoori');
  };

  const handleAcknowledgeTask = (taskId: string) => {
    setFollowUpTasks((prev) =>
      prev.map((tk) =>
        tk.taskId === taskId
          ? { ...tk, status: 'Acknowledged', acknowledgedBy: 'Tariq Al-Mansoori', acknowledgedAt: nowTime() }
          : tk
      )
    );
    logAudit('AUD-018', 'Follow-up Task Acknowledged', `Task ${taskId} acknowledged`, 'Tariq Al-Mansoori');
  };

  const handleCloseTask = (taskId: string, outcome: 'RAISE' | 'NO_ACTION', remarks: string) => {
    const tk = followUpTasks.find((t) => t.taskId === taskId);
    if (!tk) return;
    const integrationResults =
      outcome === 'RAISE'
        ? buildIntegrationsForRefs(tk.failedPoints.map((f) => f.ref))
        : undefined;

    setFollowUpTasks((prev) =>
      prev.map((t) =>
        t.taskId === taskId
          ? {
              ...t,
              status: outcome === 'RAISE' ? 'Closed – Requests Raised' : 'Closed – No Action',
              closedBy: 'Tariq Al-Mansoori',
              closedAt: nowTime(),
              remarks,
              integrationResults,
            }
          : t
      )
    );
    logAudit(
      'AUD-019',
      'Follow-up Task Closed',
      `${tk.taskNo}: ${outcome === 'RAISE' ? 'Requests Raised' : 'No Action'}`,
      'Tariq Al-Mansoori'
    );
  };

  // One-click Demo Scenarios
  const runScenario = (
    scenario: 'fresh' | 'fluids_seatbelts' | 'br07_followup' | 'br09_gate' | 'critical_flow'
  ) => {
    if (scenario === 'fresh') {
      setLoggedIn(false);
      setHasChosenLanguageOnce(false);
      setLang('EN');
      setSelectedBus(BUS_MASTER[0]);
      setOdometer(String(BUS_MASTER[0].lastOdometer + 14));
      setFuelLevel('3/4');
      setDriverRemarks('');
      setAnswers({});
      setSubmissions([]);
      setAlerts([]);
      setFollowUpTasks([]);
      setDraftSaved(false);
      setAppMode('driver');
      setDriverScreen('SCR-DRV-000');
      return;
    }

    if (scenario === 'fluids_seatbelts') {
      setLoggedIn(true);
      setHasChosenLanguageOnce(true);
      setSelectedBus(BUS_MASTER[0]);
      const base = buildAllPassAnswers();
      delete base['12'];
      delete base['17'];
      setAnswers(base);
      setAppMode('driver');
      setDriverScreen('SCR-DRV-003-A');
      return;
    }

    if (scenario === 'critical_flow') {
      setLoggedIn(true);
      setHasChosenLanguageOnce(true);
      setSelectedBus(BUS_MASTER[0]);
      const base = buildAllPassAnswers();
      base['12'] = {
        result: 'FAIL',
        failedSubChecks: ['12.4'],
        comment: 'Brake fluid reservoir below MIN mark',
        answeredAt: nowTime(),
      };
      setAnswers(base);
      const alert: CriticalAlertItem = {
        id: 'ALT-9042',
        busId: BUS_MASTER[0].busId,
        driverName: 'Mohammed Al-Rashidi',
        station: BUS_MASTER[0].station,
        checkRef: '12.4',
        checkTitle: '12.4 Brake fluid',
        raisedAt: nowTime(),
        status: 'Awaiting response',
      };
      setAlerts([alert]);
      setActiveAlertId(alert.id);
      setAppMode('driver');
      setDriverScreen('SCR-DRV-005');
      logAudit('AUD-011', 'Critical Alert Raised', '12.4 Brake fluid failed on ET-BUS-0412');
      return;
    }

    if (scenario === 'br07_followup') {
      setLoggedIn(true);
      setHasChosenLanguageOnce(true);
      setSelectedBus(BUS_MASTER[1]);
      const base = buildAllPassAnswers();
      base['2'] = {
        result: 'FAIL',
        comment: 'Minor paint scratch near rear bumper',
        answeredAt: nowTime(),
      };
      base['21'] = {
        result: 'FAIL',
        comment: 'Cabin AC cooling slightly weak at 25°C',
        answeredAt: nowTime(),
      };
      setAnswers(base);
      // Submit directly as PASS with Med + Low -> creates 1 Follow-up Task
      const subId = `sub-br07-${Date.now()}`;
      const recordNo = 'DC-2026-48120';
      const taskId = `task-br07-${Date.now()}`;
      const taskNo = 'FT-1022237';
      const task: FollowUpTask = {
        taskId,
        taskNo,
        submissionId: subId,
        recordNo,
        busId: BUS_MASTER[1].busId,
        driverName: 'Mohammed Al-Rashidi',
        station: BUS_MASTER[1].station,
        createdAt: nowTime(),
        status: 'Open',
        failedPoints: [
          {
            ref: '2',
            title: CHECKLIST_ITEMS.find((i) => i.ref === '2')!.text.EN,
            severity: 'Medium',
            route: 'MRO_SR',
            comment: 'Minor paint scratch near rear bumper',
          },
          {
            ref: '21',
            title: CHECKLIST_ITEMS.find((i) => i.ref === '21')!.text.EN,
            severity: 'Low',
            route: 'MRO_SR',
            comment: 'Cabin AC cooling slightly weak at 25°C',
          },
        ],
      };
      const sub: InspectionSubmission = {
        submissionId: subId,
        recordNo,
        busId: BUS_MASTER[1].busId,
        driverId: 'EMP-10482',
        driverName: 'Mohammed Al-Rashidi',
        station: BUS_MASTER[1].station,
        submittedAt: nowTime(),
        odometer: BUS_MASTER[1].lastOdometer + 12,
        fuelLevel: 'Full',
        driverRemarks: '',
        overallResult: 'PASS',
        dispatcherStatus: 'Follow-up Task Raised',
        answers: base,
        followUpTaskId: taskId,
      };
      setFollowUpTasks([task]);
      setSubmissions([sub]);
      setActiveSubmissionId(subId);
      setSelectedCoordTaskId(taskId);
      setAppMode('driver');
      setDriverScreen('SCR-DRV-004');
      logAudit('AUD-017', 'Follow-up Task Created', `${taskNo} (PASS with Med/Low failures)`);
      return;
    }

    if (scenario === 'br09_gate') {
      setLoggedIn(true);
      setHasChosenLanguageOnce(true);
      setSelectedBus(BUS_MASTER[0]);
      setSubmissions([]);
      setAnswers({});
      setAppMode('driver');
      setDriverScreen('SCR-DRV-006');
    }
  };

  const unackAlertCount = alerts.filter((a) => a.status === 'Awaiting response').length;
  const isWideTablet = appMode === 'coordinator' && tabletMode;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-7 lg:flex-row lg:items-start">
        {/* Mobile / Tablet Device Frame */}
        <div className="flex flex-col items-center">
          <div
            className={`relative flex flex-col overflow-hidden rounded-[44px] border-[10px] border-slate-800 bg-white shadow-[0_25px_80px_rgba(0,0,0,0.65)] transition-all duration-300 ${
              isWideTablet ? 'h-[700px] w-[760px]' : 'h-[760px] w-[375px]'
            }`}
          >
            {/* Device Status Bar */}
            <div className="flex shrink-0 items-center justify-between bg-[#0F2744] px-6 pb-1.5 pt-2.5 text-[11px] font-bold text-white">
              <span>06:42</span>
              <div className="h-4 w-24 rounded-full bg-slate-950/90" />
              <div className="flex items-center gap-1.5">
                <Signal className="h-3 w-3" />
                <Wifi className="h-3 w-3" />
                <Battery className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Active App Content */}
            <div className="min-h-0 flex-1 overflow-hidden">
              {appMode === 'driver' && (
                <DriverApp
                  lang={lang}
                  onChangeLang={setLang}
                  screen={driverScreen}
                  onNavigate={setDriverScreen}
                  loggedIn={loggedIn}
                  hasChosenLanguageOnce={hasChosenLanguageOnce}
                  onLoginSuccess={() => setLoggedIn(true)}
                  onConfirmInitialLanguage={(l) => {
                    setLang(l);
                    setHasChosenLanguageOnce(true);
                  }}
                  selectedBus={selectedBus}
                  onSelectBus={setSelectedBus}
                  odometer={odometer}
                  onChangeOdometer={setOdometer}
                  fuelLevel={fuelLevel}
                  onChangeFuelLevel={setFuelLevel}
                  driverRemarks={driverRemarks}
                  onChangeDriverRemarks={setDriverRemarks}
                  draftSaved={draftSaved}
                  answers={answers}
                  onAnswerCheck={handleAnswerCheck}
                  onSaveDraft={() => setDraftSaved(true)}
                  onSubmitInspection={() => handleSubmitInspection()}
                  latestSubmissionForBus={latestSubmissionForBus}
                  activeSubmission={activeSubmission}
                  activeAlert={activeAlert}
                  alerts={alerts}
                  onStartNewInspection={() => {
                    setSelectedBus(null);
                    setOdometer('');
                    setFuelLevel('');
                    setDriverRemarks('');
                    setAnswers({});
                    setDraftSaved(false);
                    setDriverScreen('SCR-DRV-002');
                  }}
                  onQuickFillAllPass={() => {
                    setAnswers((prev) => {
                      const next = { ...prev };
                      const ts = nowTime();
                      CHECKLIST_ITEMS.forEach((item) => {
                        if (!next[item.ref]) next[item.ref] = { result: 'PASS', answeredAt: ts };
                      });
                      return next;
                    });
                  }}
                  onLogAudit={(code, desc, detail) => logAudit(code, desc, detail)}
                  br09StatusForBus={br09StatusForBus}
                />
              )}

              {appMode === 'coordinator' && (
                <CoordinatorApp
                  lang={lang}
                  onChangeLang={setLang}
                  screen={coordScreen}
                  onNavigate={setCoordScreen}
                  tabletMode={tabletMode}
                  offline={offline}
                  alerts={alerts}
                  submissions={submissions}
                  followUpTasks={followUpTasks}
                  selectedSubmissionId={selectedCoordSubId}
                  onSelectSubmission={setSelectedCoordSubId}
                  selectedTaskId={selectedCoordTaskId}
                  onSelectTask={setSelectedCoordTaskId}
                  onAcknowledgeAlert={handleAcknowledgeAlert}
                  onApproveSubmission={handleApproveSubmission}
                  onRejectSubmission={handleRejectSubmission}
                  onRetryIntegration={handleRetryIntegration}
                  onAcknowledgeTask={handleAcknowledgeTask}
                  onCloseTask={handleCloseTask}
                />
              )}

              {appMode === 'supervisor' && (
                <SupervisorMiddayApp
                  lang={lang}
                  onChangeLang={setLang}
                  prompts={middayPrompts}
                  onSubmitMidday={(promptId, outcome, linkedEvents, remarks, photos) => {
                    setMiddayPrompts((prev) =>
                      prev.map((p) =>
                        p.id === promptId
                          ? {
                              ...p,
                              status: 'Recorded',
                              outcome,
                              linkedEvents,
                              remarks,
                              photos,
                              sendStatus: p.busId === 'ET-BUS-0305' ? 'Failed' : 'Sent',
                            }
                          : p
                      )
                    );
                    logAudit(
                      'AUD-022',
                      'Midday Inspection Recorded',
                      `Prompt ${promptId}: ${outcome}`,
                      'Station Supervisor'
                    );
                  }}
                  onRetryMiddaySend={(promptId) => {
                    setMiddayPrompts((prev) =>
                      prev.map((p) => (p.id === promptId ? { ...p, sendStatus: 'Sent' } : p))
                    );
                    logAudit('AUD-022', 'Midday INT-05 Retry Sent', `Prompt ${promptId} synced`, 'Station Supervisor');
                  }}
                />
              )}
            </div>

            {/* Bottom Home Bar */}
            <div className="flex shrink-0 justify-center bg-white pb-2 pt-1.5">
              <div className="h-1 w-28 rounded-full bg-slate-300" />
            </div>
          </div>
        </div>

        {/* Prototype Control & FRS Traceability Sidebar */}
        <PrototypeSidebar
          appMode={appMode}
          onChangeMode={setAppMode}
          driverScreen={driverScreen}
          onSelectDriverScreen={(s) => {
            setAppMode('driver');
            setDriverScreen(s);
          }}
          coordScreen={coordScreen}
          onSelectCoordScreen={(s) => {
            setAppMode('coordinator');
            setCoordScreen(s);
          }}
          lang={lang}
          onChangeLang={setLang}
          tabletMode={tabletMode}
          onToggleTablet={() => setTabletMode((t) => !t)}
          offline={offline}
          onToggleOffline={() => setOffline((o) => !o)}
          busState={currentBusState}
          audits={audits}
          unackAlertCount={unackAlertCount}
          onRunScenario={runScenario}
        />
      </div>
    </div>
  );
}

export default App;
