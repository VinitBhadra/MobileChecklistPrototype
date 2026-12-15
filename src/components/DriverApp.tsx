import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Phone,
  QrCode,
  ScanFace,
  ShieldAlert,
  Sparkles,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import {
  BusRecord,
  CheckAnswer,
  ChecklistScreenItem,
  CriticalAlertItem,
  DriverScreenId,
  InspectionSubmission,
  Language,
} from '../types';
import { BUS_MASTER, CATEGORIES, CHECKLIST_ITEMS } from '../data/checklist';
import { UI_STRINGS } from '../data/translations';
import { ETLogo, LanguagePill } from './ETLogo';

interface DriverAppProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  screen: DriverScreenId;
  onNavigate: (s: DriverScreenId) => void;
  loggedIn: boolean;
  hasChosenLanguageOnce: boolean;
  onLoginSuccess: () => void;
  onConfirmInitialLanguage: (lang: Language) => void;
  selectedBus: BusRecord | null;
  onSelectBus: (bus: BusRecord | null) => void;
  odometer: string;
  onChangeOdometer: (v: string) => void;
  fuelLevel: string;
  onChangeFuelLevel: (v: string) => void;
  driverRemarks: string;
  onChangeDriverRemarks: (v: string) => void;
  draftSaved: boolean;
  answers: Record<string, CheckAnswer>;
  onAnswerCheck: (ref: string, answer: CheckAnswer, triggeredCritical?: { title: string; checkRef: string }) => void;
  onSaveDraft: () => void;
  onSubmitInspection: () => void;
  latestSubmissionForBus: (busId: string) => InspectionSubmission | undefined;
  activeSubmission: InspectionSubmission | null;
  activeAlert: CriticalAlertItem | null;
  alerts: CriticalAlertItem[];
  onStartNewInspection: () => void;
  onQuickFillAllPass: () => void;
  onLogAudit: (code: string, description: string, detail: string) => void;
  br09StatusForBus: (busId: string) => {
    allowed: boolean;
    reasonCode?: 'NOT_STARTED' | 'DRAFT' | 'PENDING_FAIL' | 'REJECTED';
  };
}

const SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=400&q=70',
  'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=400&q=70',
  'https://images.unsplash.com/photo-1557223562-6c77ef16210f?auto=format&fit=crop&w=400&q=70',
];

export const DriverApp: React.FC<DriverAppProps> = ({
  lang,
  onChangeLang,
  screen,
  onNavigate,
  hasChosenLanguageOnce,
  onLoginSuccess,
  onConfirmInitialLanguage,
  selectedBus,
  onSelectBus,
  odometer,
  onChangeOdometer,
  fuelLevel,
  onChangeFuelLevel,
  driverRemarks,
  onChangeDriverRemarks,
  draftSaved,
  answers,
  onAnswerCheck,
  onSaveDraft,
  onSubmitInspection,
  latestSubmissionForBus,
  activeSubmission,
  activeAlert,
  alerts,
  onStartNewInspection,
  onQuickFillAllPass,
  onLogAudit,
  br09StatusForBus,
}) => {
  const t = UI_STRINGS[lang];
  const isRtl = lang === 'AR' || lang === 'UR';

  // Login local state
  const [empId, setEmpId] = useState('EMP-10482');
  const [password, setPassword] = useState('••••••••');
  const [showPw, setShowPw] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showFaceIdModal, setShowFaceIdModal] = useState(false);

  // Language selection screen temp pick
  const [tempLang, setTempLang] = useState<Language>(lang);

  // Pre-inspection local state
  const [busInput, setBusInput] = useState(selectedBus?.busId ?? '');
  const [busError, setBusError] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [nowStr, setNowStr] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  // Checklist navigation state
  const [currentScreenIndex, setCurrentScreenIndex] = useState(0); // 0..34
  const [failPickerItem, setFailPickerItem] = useState<ChecklistScreenItem | null>(null);
  const [pickerSelectedSubs, setPickerSelectedSubs] = useState<string[]>([]);
  const [pickerCommentOpen, setPickerCommentOpen] = useState(false);
  const [pickerComment, setPickerComment] = useState('');
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [showCallModal, setShowCallModal] = useState<string | null>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [tripRefusalReason, setTripRefusalReason] = useState<
    'NOT_STARTED' | 'DRAFT' | 'PENDING_FAIL' | 'REJECTED'
  >('NOT_STARTED');

  useEffect(() => {
    const id = setInterval(() => {
      setNowStr(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (selectedBus) {
      setBusInput(selectedBus.busId);
      setBusError('');
    }
  }, [selectedBus]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  // Validate bus input
  const handleVerifyBus = (val: string) => {
    const clean = val.trim().toUpperCase();
    setBusInput(val);
    if (!clean) {
      onSelectBus(null);
      setBusError('');
      return;
    }
    const found = BUS_MASTER.find(
      (b) => b.busId === clean || b.fleetNo === clean || b.plate === clean
    );
    if (!found) {
      onSelectBus(null);
      setBusError('Bus not found in Emirates Transport fleet master.');
      return;
    }
    if (!found.active) {
      onSelectBus(null);
      setBusError(`Bus ${found.busId} is decommissioned and cannot be inspected.`);
      return;
    }
    if (!found.assignedToday) {
      onSelectBus(null);
      setBusError(`Bus ${found.busId} is not assigned to you today.`);
      return;
    }
    setBusError('');
    onSelectBus(found);
    if (!odometer) {
      onChangeOdometer(String(found.lastOdometer + 14));
    }
  };

  const existingSub = selectedBus ? latestSubmissionForBus(selectedBus.busId) : undefined;
  const hasBlockingExistingToday =
    Boolean(existingSub) && existingSub?.dispatcherStatus !== 'Rejected — Review Required';

  const odoNum = Number(odometer);
  const odoError = useMemo(() => {
    if (!selectedBus || !odometer) return '';
    if (!/^\d+$/.test(odometer)) return 'Odometer must be a whole number (no decimals).';
    if (odoNum < selectedBus.lastOdometer) {
      return `Odometer reading is mandatory and cannot be lower than the last recorded reading (${selectedBus.lastOdometer.toLocaleString()} km)`;
    }
    return '';
  }, [selectedBus, odometer, odoNum]);

  const canStartInspection =
    Boolean(selectedBus) &&
    Boolean(odometer) &&
    !odoError &&
    Boolean(fuelLevel) &&
    !hasBlockingExistingToday;

  // Checklist progress metrics
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === CHECKLIST_ITEMS.length;

  const categoryProgress = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const items = CHECKLIST_ITEMS.filter((i) => i.categoryId === cat.id);
      const done = items.filter((i) => Boolean(answers[i.ref])).length;
      return {
        ...cat,
        total: items.length,
        done,
        firstUnansweredIndex: CHECKLIST_ITEMS.findIndex(
          (i) => i.categoryId === cat.id && !answers[i.ref]
        ),
        firstIndex: CHECKLIST_ITEMS.findIndex((i) => i.categoryId === cat.id),
      };
    });
  }, [answers]);

  const completeCategoriesCount = categoryProgress.filter((c) => c.done === c.total).length;

  const currentItem = CHECKLIST_ITEMS[currentScreenIndex] ?? CHECKLIST_ITEMS[0];
  const currentAnswer = answers[currentItem.ref];

  // Dynamic text for point 26 (Emergency Hammers) from configurable bus master
  const getCheckText = (item: ChecklistScreenItem) => {
    if (item.ref === '26' && selectedBus && lang === 'EN') {
      return `Verify ${selectedBus.hammerMin} to ${selectedBus.hammerMax} emergency hammers are mounted and accessible.`;
    }
    return item.text[lang];
  };

  // Summary counts for Review & Submit dialog
  const reviewSummary = useMemo(() => {
    let high = 0;
    let medium = 0;
    let low = 0;
    let critical = 0;
    CHECKLIST_ITEMS.forEach((item) => {
      const ans = answers[item.ref];
      if (!ans || ans.result !== 'FAIL') return;
      if (item.isGroupHeader && item.subChecks && ans.failedSubChecks) {
        ans.failedSubChecks.forEach((subRef) => {
          const sub = item.subChecks!.find((s) => s.ref === subRef);
          if (!sub) return;
          if (sub.severity === 'High') high++;
          if (sub.severity === 'Medium') medium++;
          if (sub.severity === 'Low') low++;
          if (sub.critical) critical++;
        });
      } else {
        if (item.severity === 'High') high++;
        if (item.severity === 'Medium') medium++;
        if (item.severity === 'Low') low++;
        if (item.criticalAlert) critical++;
      }
    });
    return { total: high + medium + low, high, medium, low, critical };
  }, [answers]);

  const openFirstUnanswered = () => {
    const idx = CHECKLIST_ITEMS.findIndex((i) => !answers[i.ref]);
    setCurrentScreenIndex(idx === -1 ? 0 : idx);
    onNavigate('SCR-DRV-003-B');
  };

  const handleTapPass = (item: ChecklistScreenItem) => {
    const newAns: CheckAnswer = {
      result: 'PASS',
      answeredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    onAnswerCheck(item.ref, newAns);
  };

  const handleTapNa = (item: ChecklistScreenItem) => {
    if (!item.naAllowed) return;
    const newAns: CheckAnswer = {
      result: 'NA',
      answeredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    onAnswerCheck(item.ref, newAns);
  };

  const handleTapFail = (item: ChecklistScreenItem) => {
    if (item.isGroupHeader) {
      const existing = answers[item.ref];
      setPickerSelectedSubs(existing?.failedSubChecks ?? []);
      setPickerComment(existing?.comment ?? '');
      setPickerCommentOpen(Boolean(existing?.comment));
      setFailPickerItem(item);
      return;
    }

    const newAns: CheckAnswer = {
      result: 'FAIL',
      comment: answers[item.ref]?.comment ?? '',
      photos: answers[item.ref]?.photos ?? [],
      answeredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };

    if (item.criticalAlert) {
      onAnswerCheck(item.ref, newAns, {
        checkRef: item.ref,
        title: item.text.EN,
      });
      onNavigate('SCR-DRV-005');
    } else {
      onAnswerCheck(item.ref, newAns);
    }
  };

  const handleConfirmFailPicker = () => {
    if (!failPickerItem || pickerSelectedSubs.length === 0) return;
    const hasCriticalSub = Boolean(
      failPickerItem.subChecks?.some((s) => s.critical && pickerSelectedSubs.includes(s.ref))
    );
    const critSub = failPickerItem.subChecks?.find(
      (s) => s.critical && pickerSelectedSubs.includes(s.ref)
    );
    const newAns: CheckAnswer = {
      result: 'FAIL',
      failedSubChecks: pickerSelectedSubs,
      comment: pickerComment.trim() || undefined,
      photos: answers[failPickerItem.ref]?.photos ?? [],
      answeredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    const savedItem = failPickerItem;
    setFailPickerItem(null);

    if (hasCriticalSub && critSub) {
      onAnswerCheck(savedItem.ref, newAns, {
        checkRef: critSub.ref,
        title: `${critSub.ref} ${critSub.text.EN}`,
      });
      onNavigate('SCR-DRV-005');
    } else {
      onAnswerCheck(savedItem.ref, newAns);
    }
  };

  const BackIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="relative flex h-full flex-col bg-slate-50 text-slate-900">
      {/* Toast notification */}
      {toastMsg && (
        <div className="absolute inset-x-4 top-14 z-50 flex items-center gap-2 rounded-xl bg-slate-900/95 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ==================== SCR-DRV-000: DRIVER LOGIN ==================== */}
      {screen === 'SCR-DRV-000' && (
        <div className="phone-scroll flex flex-1 flex-col justify-between overflow-y-auto bg-white px-5 pb-5 pt-4">
          <div>
            <div className="flex items-center justify-between">
              <ETLogo />
              <LanguagePill lang={lang} onChange={onChangeLang} />
            </div>

            <div className="mt-7">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-[#C8102E]">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>SCR-DRV-000 · Phase 1</span>
              </div>
              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#0F2744]">
                {t.driverLogin}
              </h1>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{t.appTitle}</p>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  {t.employeeId} <span className="text-[#C8102E]">*</span>
                </label>
                <input
                  type="text"
                  value={empId}
                  onChange={(e) => {
                    setEmpId(e.target.value);
                    setLoginError('');
                  }}
                  placeholder="EMP-10482"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#0F2744] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  {t.password} <span className="text-[#C8102E]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setLoginError('');
                    }}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 pe-10 text-sm font-medium text-slate-900 outline-none focus:border-[#0F2744] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute inset-y-0 end-2.5 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-xs font-semibold text-[#0F2744] hover:underline"
                  >
                    {t.forgotPassword}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {loginError}
                </div>
              )}

              <button
                type="button"
                disabled={!empId.trim() || !password.trim()}
                onClick={() => {
                  if (empId.trim().toUpperCase() === 'UNKNOWN') {
                    setLoginError('Employee ID not recognised in Emirates Transport identity.');
                    return;
                  }
                  onLoginSuccess();
                  onNavigate(hasChosenLanguageOnce ? 'SCR-DRV-002' : 'SCR-DRV-001');
                }}
                className="w-full rounded-xl bg-[#0F2744] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#17365d] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {t.login}
              </button>

              <button
                type="button"
                onClick={() => setShowFaceIdModal(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ScanFace className="h-4 w-4 text-[#0F2744]" />
                <span>{t.loginFaceId}</span>
              </button>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-3 text-center">
            <p className="text-[11px] text-slate-500">{t.supportLine}</p>
          </div>
        </div>
      )}

      {/* ==================== SCR-DRV-001: LANGUAGE SELECTION ==================== */}
      {screen === 'SCR-DRV-001' && (
        <div className="phone-scroll flex flex-1 flex-col justify-between overflow-y-auto bg-white px-5 pb-5 pt-6">
          <div>
            <div className="flex flex-col items-center text-center">
              <ETLogo compact />
              <div className="mt-3 text-xs font-bold uppercase tracking-wider text-[#C8102E]">
                Emirates Transport
              </div>
              <h1 className="mt-3 text-xl font-bold text-[#0F2744]">{t.selectLanguageTitle}</h1>
              <p className="mt-1 text-xs text-slate-500">{t.selectLanguageSub}</p>
            </div>

            <div className="mt-7 space-y-3">
              {[
                { code: 'EN' as Language, native: 'English', sub: 'Left-to-Right (LTR)' },
                { code: 'AR' as Language, native: 'العربية', sub: 'من اليمين إلى اليسار (RTL)' },
                { code: 'UR' as Language, native: 'اردو', sub: 'دائیں سے بائیں (RTL)' },
              ].map((opt) => {
                const active = tempLang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setTempLang(opt.code)}
                    className={`flex w-full items-center justify-between rounded-2xl border-2 px-4 py-4 text-start transition ${
                      active
                        ? 'border-[#0F2744] bg-blue-50/50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="text-lg font-bold text-slate-900">{opt.native}</div>
                      <div className="text-[11px] font-medium text-slate-500">{opt.sub}</div>
                    </div>
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                        active
                          ? 'border-[#0F2744] bg-[#0F2744] text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={!tempLang}
            onClick={() => {
              onConfirmInitialLanguage(tempLang);
              onNavigate('SCR-DRV-002');
            }}
            className="mt-6 w-full rounded-xl bg-[#0F2744] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#17365d]"
          >
            {t.confirm}
          </button>
        </div>
      )}

      {/* ==================== SCR-DRV-002: BUS ID & PRE-INSPECTION ==================== */}
      {screen === 'SCR-DRV-002' && (
        <>
          <div className="flex items-center justify-between bg-[#0F2744] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-amber-300" />
              <span className="text-sm font-bold">{t.busPreInspection}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <LanguagePill
                lang={lang}
                onChange={onChangeLang}
                onOpenFullSelector={() => onNavigate('SCR-DRV-001')}
                dark
              />
            </div>
          </div>

          <div className="phone-scroll flex-1 space-y-3.5 overflow-y-auto p-4 pb-6">
            {/* Read-only session header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {t.driver}
                  </div>
                  <div className="mt-0.5 font-semibold text-slate-800">Mohammed Al-Rashidi</div>
                  <div className="text-[11px] text-slate-500">EMP-10482</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {t.station}
                  </div>
                  <div className="mt-0.5 font-semibold text-slate-800">Al Quoz</div>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                    <Clock className="h-3 w-3" />
                    <span>{nowStr}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick trip gate link (BR-09) */}
            <button
              type="button"
              onClick={() => onNavigate('TRIP-HOME')}
              className="flex w-full items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-start text-xs transition hover:bg-indigo-50"
            >
              <div>
                <div className="font-bold text-indigo-950">Morning Trip Schedule (BR-09 Gate)</div>
                <div className="text-[11px] text-indigo-700">
                  {selectedBus ? `${selectedBus.busId} · ${selectedBus.scheduledMorning}` : 'View Home-to-School trip gate'}
                </div>
              </div>
              <NextIcon className="h-4 w-4 text-indigo-700" />
            </button>

            {/* Bus Number + QR */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  {t.busNumber} <span className="text-[#C8102E]">*</span>
                </label>
                {selectedBus && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    {t.verified}
                  </span>
                )}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={busInput}
                  onChange={(e) => handleVerifyBus(e.target.value)}
                  placeholder="ET-BUS-0412"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold uppercase text-slate-900 outline-none focus:border-[#0F2744] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <QrCode className="h-4 w-4" />
                  <span>{t.scanQr}</span>
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {['ET-BUS-0412', 'ET-BUS-0187', 'ET-BUS-0305'].map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleVerifyBus(id)}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                      selectedBus?.busId === id
                        ? 'border-[#0F2744] bg-[#0F2744] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {id}
                  </button>
                ))}
              </div>
              {busError && (
                <p className="mt-2 text-xs font-medium text-[#C8102E]">{busError}</p>
              )}
              {selectedBus && (
                <div className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                  Plate: <strong className="text-slate-800">{selectedBus.plate}</strong> · Last Odo:{' '}
                  <strong className="text-slate-800">{selectedBus.lastOdometer.toLocaleString()} km</strong>
                </div>
              )}
            </div>

            {/* BR-02 Existing Inspection Banner */}
            {selectedBus && existingSub && (
              <div
                className={`rounded-2xl border p-3.5 ${
                  existingSub.dispatcherStatus === 'Rejected — Review Required'
                    ? 'border-red-300 bg-red-50'
                    : 'border-emerald-300 bg-emerald-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {existingSub.dispatcherStatus === 'Rejected — Review Required'
                        ? 'Previous Inspection Rejected — Re-inspection Required (BR-02)'
                        : "Today's Inspection Already Submitted (BR-01 / BR-02)"}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-700">
                      Record: <strong>{existingSub.recordNo}</strong> · Result:{' '}
                      <strong>{existingSub.overallResult}</strong> · {existingSub.submittedAt}
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold text-slate-800">
                      Status: {existingSub.dispatcherStatus === 'NONE' ? 'Passed' : existingSub.dispatcherStatus}
                    </div>
                    {existingSub.dispatcherRemarks && (
                      <div className="mt-1.5 rounded-lg bg-white/80 p-2 text-[11px] text-red-800">
                        Dispatcher remarks: “{existingSub.dispatcherRemarks}”
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('SCR-DRV-004')}
                  className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#0F2744] underline"
                >
                  <span>View Submission Result</span>
                </button>
              </div>
            )}

            {/* Odometer & Fuel & Remarks */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t.odometer} <span className="text-[#C8102E]">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={odometer}
                  onChange={(e) => onChangeOdometer(e.target.value.replace(/[^\d.]/g, ''))}
                  placeholder={selectedBus ? `>= ${selectedBus.lastOdometer}` : '140922'}
                  className={`w-full rounded-xl border px-3 py-2.5 text-sm font-semibold outline-none ${
                    odoError
                      ? 'border-red-400 bg-red-50 text-red-900'
                      : 'border-slate-200 bg-slate-50 text-slate-900 focus:border-[#0F2744] focus:bg-white'
                  }`}
                />
                {odoError && <p className="mt-1 text-[11px] font-medium text-[#C8102E]">{odoError}</p>}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t.fuelLevel} <span className="text-[#C8102E]">*</span>
                </label>
                <select
                  value={fuelLevel}
                  onChange={(e) => onChangeFuelLevel(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#0F2744] focus:bg-white"
                >
                  <option value="">{t.selectFuel}</option>
                  <option value="Full">Full</option>
                  <option value="3/4">3/4</option>
                  <option value="1/2">1/2</option>
                  <option value="1/4">1/4</option>
                  <option value="Empty">Empty</option>
                </select>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">{t.driverRemarks}</label>
                  <span className="text-[10px] text-slate-400">{driverRemarks.length} / 500</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={driverRemarks}
                  onChange={(e) => onChangeDriverRemarks(e.target.value)}
                  placeholder="Optional pre-trip note..."
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0F2744] focus:bg-white"
                />
              </div>
            </div>

            {!hasBlockingExistingToday && (
              <div>
                <button
                  type="button"
                  disabled={!canStartInspection}
                  onClick={() => {
                    onLogAudit(
                      'AUD-001',
                      'Inspection Started',
                      `Bus ${selectedBus?.busId}, Lang ${lang}, Odo ${odometer} km`
                    );
                    onNavigate('SCR-DRV-003-A');
                  }}
                  className="w-full rounded-xl bg-[#0F2744] py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#17365d] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  {answeredCount > 0 ? t.continueInspection : t.startInspection}
                </button>
                {!canStartInspection && (
                  <p className="mt-1.5 text-center text-[11px] text-slate-500">
                    {t.completeRequiredHelper}
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* ==================== SCR-DRV-003 VIEW A: CATEGORY HOME ==================== */}
      {screen === 'SCR-DRV-003-A' && (
        <>
          <div className="bg-[#0F2744] px-4 pb-4 pt-3 text-white">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigate('SCR-DRV-002')}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-xs font-medium hover:bg-white/20"
              >
                <BackIcon className="h-3.5 w-3.5" />
                <span>{t.back}</span>
              </button>
              <div className="text-center">
                <div className="text-sm font-bold">{t.inspection}</div>
                <div className="text-[11px] text-blue-200">
                  {selectedBus?.busId ?? 'ET-BUS-0412'} · {t.checksCount}
                </div>
              </div>
              <LanguagePill
                lang={lang}
                onChange={onChangeLang}
                onOpenFullSelector={() => onNavigate('SCR-DRV-001')}
                dark
              />
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span>
                  {completeCategoriesCount} of 17 {t.categoriesComplete}
                </span>
                <span>{answeredCount} / 35 screens</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${Math.round((answeredCount / 35) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="phone-scroll flex-1 space-y-2 overflow-y-auto p-3.5 pb-4">
            {/* Quick-fill helper bar for faster prototype testing */}
            {!allAnswered && (
              <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px]">
                <span className="font-medium text-amber-900">
                  Prototype helper: jump or auto-fill remaining
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onQuickFillAllPass();
                    showToast('All remaining checks marked Pass');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2 py-1 font-bold text-white hover:bg-amber-700"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Fill Pass</span>
                </button>
              </div>
            )}

            {categoryProgress.map((cat) => {
              const isComplete = cat.done === cat.total;
              const isInProgress = cat.done > 0 && cat.done < cat.total;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    const target =
                      cat.firstUnansweredIndex !== -1 ? cat.firstUnansweredIndex : cat.firstIndex;
                    setCurrentScreenIndex(target);
                    onNavigate('SCR-DRV-003-B');
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-start transition hover:border-[#0F2744]/40 hover:bg-slate-50/70"
                >
                  <div className="min-w-0 pe-2">
                    <div className="truncate text-xs font-bold text-slate-800">
                      {cat.id}. {cat.name[lang]}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                      <span
                        className={`font-semibold ${
                          isComplete
                            ? 'text-emerald-600'
                            : isInProgress
                            ? 'text-amber-600'
                            : 'text-slate-400'
                        }`}
                      >
                        {isComplete ? t.complete : isInProgress ? t.inProgress : t.notStarted}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500">
                        {cat.done}/{cat.total}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-[11px] font-bold ${
                        isComplete
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                          : isInProgress
                          ? 'border-amber-400 bg-amber-50 text-amber-700'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                      }`}
                    >
                      {cat.done}/{cat.total}
                    </div>
                    <NextIcon className="h-4 w-4 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-200 bg-white p-3.5">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onSaveDraft();
                  showToast('Draft saved on device (BR-09: trip remains blocked until submitted)');
                }}
                className="flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {t.saveDraft} {draftSaved ? '✓' : ''}
              </button>
              {allAnswered ? (
                <button
                  type="button"
                  onClick={() => setShowSubmitDialog(true)}
                  className="flex-[1.5] rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                >
                  {t.reviewAndSubmit}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openFirstUnanswered}
                  className="flex-[1.5] rounded-xl bg-[#0F2744] py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#17365d]"
                >
                  {t.continueInspection}
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {/* ==================== SCR-DRV-003 VIEW B: CHECK SCREEN ==================== */}
      {screen === 'SCR-DRV-003-B' && (
        <>
          <div className="bg-[#0F2744] px-4 pb-3 pt-3 text-white">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigate('SCR-DRV-003-A')}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-xs font-medium hover:bg-white/20"
              >
                <BackIcon className="h-3.5 w-3.5" />
                <span>Categories</span>
              </button>
              <div className="text-center">
                <div className="text-xs font-bold">
                  {t.checkOf.replace('{n}', String(currentScreenIndex + 1))}
                </div>
                <div className="text-[10px] text-blue-200">
                  {t.categoryOf.replace('{x}', String(currentItem.categoryId))}
                </div>
              </div>
              <LanguagePill lang={lang} onChange={onChangeLang} dark />
            </div>
          </div>

          <div className="phone-scroll flex-1 space-y-3.5 overflow-y-auto p-4">
            {/* Category + Point ref + Severity */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-lg bg-slate-200/80 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                {currentItem.categoryName[lang]} · #{currentItem.ref}
              </span>
              {currentItem.severity === 'See sub-items' ? (
                <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-800">
                  SUB-ITEMS
                </span>
              ) : (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    currentItem.severity === 'High'
                      ? 'bg-red-100 text-red-700'
                      : currentItem.severity === 'Medium'
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {currentItem.severity}
                </span>
              )}
            </div>

            {/* Critical notice */}
            {currentItem.criticalAlert && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-red-300 bg-red-50 p-3 text-red-900">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E]" />
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#C8102E]">
                    Critical Alert Item
                  </div>
                  <div className="text-xs font-medium">{t.criticalNotice}</div>
                </div>
              </div>
            )}

            {/* Check wording card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <p className="text-base font-bold leading-snug text-slate-900">
                {getCheckText(currentItem)}
              </p>
              {currentItem.clientNote && (
                <p className="mt-2 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] text-blue-800">
                  FRS Note: {currentItem.clientNote}
                </p>
              )}
              <div className="mt-2.5 text-[10px] font-medium text-slate-400">
                Route on fail:{' '}
                {currentItem.integrationRoute === 'MRO_SR'
                  ? 'MRO Service Request'
                  : currentItem.integrationRoute === 'SF_CASE'
                  ? 'Salesforce Case'
                  : 'None (audit only)'}
              </div>
            </div>

            {/* Three answer buttons */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleTapPass(currentItem)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl border-2 py-3.5 text-xs font-bold transition ${
                  currentAnswer?.result === 'PASS'
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                    : 'border-emerald-200 bg-emerald-50/60 text-emerald-800 hover:bg-emerald-50'
                }`}
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>{t.pass}</span>
              </button>

              <button
                type="button"
                onClick={() => handleTapFail(currentItem)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl border-2 py-3.5 text-xs font-bold transition ${
                  currentAnswer?.result === 'FAIL'
                    ? 'border-[#C8102E] bg-[#C8102E] text-white shadow-sm'
                    : 'border-red-200 bg-red-50/60 text-red-800 hover:bg-red-50'
                }`}
              >
                <XCircle className="h-5 w-5" />
                <span>{t.fail}</span>
              </button>

              <button
                type="button"
                disabled={!currentItem.naAllowed || currentItem.isGroupHeader}
                onClick={() => handleTapNa(currentItem)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl border-2 py-3.5 text-xs font-bold transition ${
                  !currentItem.naAllowed || currentItem.isGroupHeader
                    ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                    : currentAnswer?.result === 'NA'
                    ? 'border-slate-700 bg-slate-700 text-white shadow-sm'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {!currentItem.naAllowed || currentItem.isGroupHeader ? (
                  <Lock className="h-5 w-5" />
                ) : (
                  <span className="text-sm font-extrabold">—</span>
                )}
                <span>{t.na}</span>
              </button>
            </div>

            {(!currentItem.naAllowed || currentItem.isGroupHeader) && (
              <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
                <Lock className="h-3 w-3" />
                <span>{t.naLocked}</span>
              </div>
            )}

            {/* Selected sub-checks summary when Group Header failed */}
            {currentItem.isGroupHeader && currentAnswer?.result === 'FAIL' && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-red-900">
                    Failed Sub-checks ({currentAnswer.failedSubChecks?.length ?? 0})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTapFail(currentItem)}
                    className="text-xs font-bold text-[#C8102E] underline"
                  >
                    Edit selection
                  </button>
                </div>
                <ul className="mt-1.5 space-y-1 text-xs text-red-800">
                  {currentAnswer.failedSubChecks?.map((sr) => {
                    const sub = currentItem.subChecks?.find((s) => s.ref === sr);
                    return (
                      <li key={sr} className="flex items-center justify-between">
                        <span>
                          • {sr} {sub?.text[lang]}
                        </span>
                        {sub?.critical && (
                          <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            CRITICAL
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Fail Comment & Photos (shown when FAIL) */}
            {currentAnswer?.result === 'FAIL' && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">{t.failComment}</label>
                    <span className="text-[10px] text-slate-400">
                      {(currentAnswer.comment ?? '').length} / 300
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={currentAnswer.comment ?? ''}
                    onChange={(e) =>
                      onAnswerCheck(currentItem.ref, {
                        ...currentAnswer,
                        comment: e.target.value,
                      })
                    }
                    placeholder="Describe defect..."
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0F2744] focus:bg-white"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">{t.photos}</span>
                    {(currentAnswer.photos?.length ?? 0) < 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          const existing = currentAnswer.photos ?? [];
                          const nextPhoto = SAMPLE_PHOTOS[existing.length % SAMPLE_PHOTOS.length];
                          onAnswerCheck(currentItem.ref, {
                            ...currentAnswer,
                            photos: [...existing, nextPhoto],
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        <span>{t.addPhoto}</span>
                      </button>
                    )}
                  </div>
                  {(currentAnswer.photos?.length ?? 0) > 0 ? (
                    <div className="flex gap-2">
                      {currentAnswer.photos!.map((url, idx) => (
                        <div key={idx} className="relative h-16 w-16 overflow-hidden rounded-xl border border-slate-200">
                          <img
                            src={url}
                            alt={`Evidence ${idx + 1}`}
                            onClick={() => setLightboxUrl(url)}
                            className="h-full w-full cursor-pointer object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextPhotos = currentAnswer.photos!.filter((_, i) => i !== idx);
                              onAnswerCheck(currentItem.ref, { ...currentAnswer, photos: nextPhotos });
                            }}
                            className="absolute end-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/70 text-white"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">Compressed to JPEG on device (optional).</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Previous / Next Footer */}
          <div className="flex items-center justify-between gap-2.5 border-t border-slate-200 bg-white p-3.5">
            <button
              type="button"
              disabled={currentScreenIndex === 0}
              onClick={() => setCurrentScreenIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-40"
            >
              <BackIcon className="h-4 w-4" />
              <span>{t.previous}</span>
            </button>

            {currentScreenIndex === CHECKLIST_ITEMS.length - 1 ? (
              <button
                type="button"
                disabled={!allAnswered}
                onClick={() => setShowSubmitDialog(true)}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-400"
              >
                {t.reviewAndSubmit}
              </button>
            ) : (
              <button
                type="button"
                disabled={!currentAnswer}
                onClick={() => setCurrentScreenIndex((i) => Math.min(CHECKLIST_ITEMS.length - 1, i + 1))}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#0F2744] py-2.5 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-400"
              >
                <span>{t.next}</span>
                <NextIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        </>
      )}

      {/* ==================== SCR-DRV-005: CRITICAL ALERT CONFIRMATION ==================== */}
      {screen === 'SCR-DRV-005' && (
        <div className="flex flex-1 flex-col justify-between bg-white">
          <div className="bg-[#C8102E] px-5 pb-6 pt-5 text-white">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                SCR-DRV-005 · BR-05
              </span>
              <Bell className="h-5 w-5 animate-bounce" />
            </div>
            <h1 className="mt-3 text-2xl font-extrabold">{t.coordinatorNotified}</h1>
            <p className="mt-1 text-xs text-red-100">{t.criticalItemText}</p>
          </div>

          <div className="phone-scroll flex-1 space-y-3.5 overflow-y-auto p-4">
            <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5">
              <div className="text-xs font-bold text-red-900">
                {activeAlert?.checkTitle ?? '19 Brake pedal responsiveness'} — FAIL
              </div>
              <div className="mt-1 text-[11px] text-red-700">{t.criticalItemText}</div>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Bus</span>
                <span className="font-bold text-slate-900">{activeAlert?.busId ?? selectedBus?.busId ?? 'ET-BUS-0412'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Coordinator</span>
                <span className="font-semibold text-slate-900">
                  Tariq Al-Mansoori · Notified {activeAlert?.raisedAt ?? nowStr}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    activeAlert?.status === 'Acknowledged'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {activeAlert?.status === 'Acknowledged'
                    ? `${t.acknowledged} (${activeAlert.acknowledgedAt})`
                    : t.awaitingResponse}
                </span>
              </div>
              {activeAlert?.escalated && (
                <div className="rounded-lg bg-red-100 px-2.5 py-1.5 text-[11px] font-bold text-red-800">
                  Escalated to Station Supervisor & Branch Manager (BR-11 · 30m+)
                </div>
              )}
            </div>

            <div className="rounded-2xl border-2 border-[#C8102E] bg-red-50/60 p-3.5 text-center">
              <AlertTriangle className="mx-auto h-6 w-6 text-[#C8102E]" />
              <p className="mt-1.5 text-xs font-bold text-red-900">{t.doNotDispatch}</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 bg-white p-4">
            <button
              type="button"
              onClick={() => setShowCallModal('Operations Coordinator (+971 4 208 0440)')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Phone className="h-4 w-4 text-[#C8102E]" />
              <span>{t.callCoordinator}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextIdx = CHECKLIST_ITEMS.findIndex((i) => !answers[i.ref]);
                if (nextIdx !== -1) {
                  setCurrentScreenIndex(nextIdx);
                  onNavigate('SCR-DRV-003-B');
                } else {
                  onNavigate('SCR-DRV-003-A');
                }
              }}
              className="w-full rounded-xl bg-[#0F2744] py-3 text-xs font-bold text-white hover:bg-[#17365d]"
            >
              {t.continueInspection}
            </button>
          </div>
        </div>
      )}

      {/* ==================== SCR-DRV-004: SUBMISSION RESULT & STATUS ==================== */}
      {screen === 'SCR-DRV-004' && activeSubmission && (
        <>
          <div
            className={`px-4 pb-4 pt-3 text-white ${
              activeSubmission.overallResult === 'PASS' ? 'bg-emerald-600' : 'bg-[#C8102E]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                SCR-DRV-004
              </span>
              <LanguagePill lang={lang} onChange={onChangeLang} dark />
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider opacity-90">
                  {t.overallResult}
                </div>
                <div className="text-2xl font-extrabold">{activeSubmission.overallResult}</div>
              </div>
              {activeSubmission.overallResult === 'PASS' ? (
                <CheckCircle2 className="h-10 w-10 text-white/90" />
              ) : (
                <AlertTriangle className="h-10 w-10 text-white/90" />
              )}
            </div>
            {activeSubmission.overallResult === 'FAIL' && (
              <p className="mt-1.5 rounded-lg bg-black/20 px-2.5 py-1.5 text-xs font-semibold">
                {t.doNotDispatchFail}
              </p>
            )}
          </div>

          <div className="phone-scroll flex-1 space-y-3 overflow-y-auto p-4">
            {/* Dispatcher status badge (BR-07) */}
            {activeSubmission.dispatcherStatus !== 'NONE' && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3">
                <span className="text-xs font-semibold text-slate-600">{t.dispatcherStatus}</span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    activeSubmission.dispatcherStatus === 'Approved'
                      ? 'bg-emerald-100 text-emerald-700'
                      : activeSubmission.dispatcherStatus === 'Rejected — Review Required'
                      ? 'bg-red-100 text-red-700'
                      : activeSubmission.dispatcherStatus === 'Follow-up Task Raised'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {activeSubmission.dispatcherStatus}
                </span>
              </div>
            )}

            {activeSubmission.dispatcherRemarks && (
              <div className="rounded-2xl border border-slate-200 bg-white p-3 text-xs">
                <div className="font-bold text-slate-700">{t.dispatcherRemarks}</div>
                <p className="mt-1 text-slate-600">{activeSubmission.dispatcherRemarks}</p>
              </div>
            )}

            {/* Record IDs with copy */}
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{t.recordNo}</span>
                <button
                  type="button"
                  onClick={() => {
                    setCopiedText(activeSubmission.recordNo);
                    showToast(`Copied ${activeSubmission.recordNo}`);
                  }}
                  className="inline-flex items-center gap-1 font-mono font-bold text-[#0F2744]"
                >
                  <span>{activeSubmission.recordNo}</span>
                  <Copy className="h-3 w-3" />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{t.submissionId}</span>
                <button
                  type="button"
                  onClick={() => {
                    setCopiedText(activeSubmission.submissionId);
                    showToast('Copied Submission UUID');
                  }}
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600"
                >
                  <span>{activeSubmission.submissionId.slice(0, 13)}…</span>
                  <Copy className="h-3 w-3" />
                </button>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="text-slate-500">Bus · Station</span>
                <span className="font-semibold text-slate-800">
                  {activeSubmission.busId} · {activeSubmission.station}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Submitted</span>
                <span className="font-semibold text-slate-800">{activeSubmission.submittedAt}</span>
              </div>
            </div>

            {/* KPI Counts */}
            {(() => {
              let passC = 0;
              let naC = 0;
              let failH = 0;
              let failM = 0;
              let failL = 0;
              const failedList: { ref: string; text: string; sev: string; subs?: string[] }[] = [];

              CHECKLIST_ITEMS.forEach((item) => {
                const a = activeSubmission.answers[item.ref];
                if (!a) return;
                if (a.result === 'PASS') {
                  passC += item.isGroupHeader && item.subChecks ? item.subChecks.length : 1;
                } else if (a.result === 'NA') {
                  naC += 1;
                } else if (a.result === 'FAIL') {
                  if (item.isGroupHeader && item.subChecks) {
                    const failSubs = a.failedSubChecks ?? [];
                    passC += item.subChecks.length - failSubs.length;
                    failSubs.forEach((sr) => {
                      const s = item.subChecks!.find((x) => x.ref === sr);
                      if (s?.severity === 'High') failH++;
                      if (s?.severity === 'Medium') failM++;
                      if (s?.severity === 'Low') failL++;
                    });
                    failedList.push({
                      ref: item.ref,
                      text: item.text[lang],
                      sev: failSubs.includes('12.4') ? 'High' : 'Medium',
                      subs: failSubs,
                    });
                  } else {
                    if (item.severity === 'High') failH++;
                    if (item.severity === 'Medium') failM++;
                    if (item.severity === 'Low') failL++;
                    failedList.push({
                      ref: item.ref,
                      text: item.text[lang],
                      sev: item.severity,
                    });
                  }
                }
              });

              const busAlerts = alerts.filter((al) => al.busId === activeSubmission.busId);

              return (
                <>
                  <div className="grid grid-cols-5 gap-1.5 text-center">
                    <div className="rounded-xl bg-emerald-50 p-2">
                      <div className="text-sm font-extrabold text-emerald-700">{passC}</div>
                      <div className="text-[10px] font-semibold text-emerald-800">{t.passCount}</div>
                    </div>
                    <div className="rounded-xl bg-red-50 p-2">
                      <div className="text-sm font-extrabold text-red-700">{failH}</div>
                      <div className="text-[10px] font-semibold text-red-800">High</div>
                    </div>
                    <div className="rounded-xl bg-orange-50 p-2">
                      <div className="text-sm font-extrabold text-orange-700">{failM}</div>
                      <div className="text-[10px] font-semibold text-orange-800">Med</div>
                    </div>
                    <div className="rounded-xl bg-lime-50 p-2">
                      <div className="text-sm font-extrabold text-lime-700">{failL}</div>
                      <div className="text-[10px] font-semibold text-lime-800">Low</div>
                    </div>
                    <div className="rounded-xl bg-slate-200/70 p-2">
                      <div className="text-sm font-extrabold text-slate-700">{naC}</div>
                      <div className="text-[10px] font-semibold text-slate-600">{t.naCount}</div>
                    </div>
                  </div>

                  {busAlerts.length > 0 && (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-3">
                      <div className="text-xs font-bold text-red-900">{t.criticalAlerts}</div>
                      <div className="mt-1.5 space-y-1.5">
                        {busAlerts.map((al) => (
                          <div
                            key={al.id}
                            className="flex items-center justify-between rounded-xl bg-white px-2.5 py-2 text-[11px]"
                          >
                            <span className="font-semibold text-slate-800">
                              #{al.checkRef} · {al.raisedAt}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                al.status === 'Acknowledged'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : al.status === 'Withdrawn'
                                  ? 'bg-slate-100 text-slate-500'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {al.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {failedList.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-3">
                      <div className="text-xs font-bold text-slate-800">{t.failedChecks}</div>
                      <div className="mt-2 space-y-2">
                        {failedList.map((f) => (
                          <div key={f.ref} className="rounded-xl bg-slate-50 p-2.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800">#{f.ref}</span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  f.sev === 'High'
                                    ? 'bg-red-100 text-red-700'
                                    : f.sev === 'Medium'
                                    ? 'bg-orange-100 text-orange-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {f.sev}
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] text-slate-600">{f.text}</div>
                            {f.subs && f.subs.length > 0 && (
                              <div className="mt-1 text-[10px] font-semibold text-red-700">
                                Sub-checks: {f.subs.join(', ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          <div className="space-y-2 border-t border-slate-200 bg-white p-3.5">
            <button
              type="button"
              onClick={() => setShowPdfModal(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <FileText className="h-4 w-4 text-[#0F2744]" />
              <span>{t.downloadPdf}</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('TRIP-HOME')}
                className="rounded-xl border border-indigo-200 bg-indigo-50 py-2.5 text-xs font-bold text-indigo-900 hover:bg-indigo-100"
              >
                Trips (BR-09)
              </button>
              <button
                type="button"
                onClick={onStartNewInspection}
                className="rounded-xl bg-[#0F2744] py-2.5 text-xs font-bold text-white hover:bg-[#17365d]"
              >
                {t.startNewInspection}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ==================== TRIP-HOME (Shows disabled Start Trip per BR-09) ==================== */}
      {screen === 'TRIP-HOME' && (
        <>
          <div className="flex items-center justify-between bg-[#0F2744] px-4 py-3 text-white">
            <button
              type="button"
              onClick={() => onNavigate('SCR-DRV-002')}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-xs font-medium hover:bg-white/20"
            >
              <BackIcon className="h-3.5 w-3.5" />
              <span>{t.back}</span>
            </button>
            <span className="text-sm font-bold">Driver Trips · BR-09</span>
            <LanguagePill lang={lang} onChange={onChangeLang} dark />
          </div>

          <div className="phone-scroll flex-1 space-y-3.5 overflow-y-auto p-4">
            {(() => {
              const targetBus = selectedBus ?? BUS_MASTER[0];
              const gate = br09StatusForBus(targetBus.busId);
              return (
                <>
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Assigned Bus
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-slate-900">
                      {targetBus.busId} · {targetBus.routeMorning}
                    </div>
                  </div>

                  {/* Morning Trip Card (Subject to BR-09) */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                        {t.homeToSchool}
                      </span>
                      <span className="text-xs font-bold text-slate-600">{targetBus.scheduledMorning}</span>
                    </div>
                    <div className="mt-2 text-sm font-bold text-slate-900">{targetBus.routeMorning}</div>
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (gate.allowed) {
                            showToast(`Morning trip started for ${targetBus.busId}!`);
                          } else {
                            setTripRefusalReason(gate.reasonCode ?? 'NOT_STARTED');
                            onLogAudit(
                              'AUD-016',
                              'Morning Trip Start Refused',
                              `Bus ${targetBus.busId}, Reason ${gate.reasonCode}`
                            );
                            onNavigate('SCR-DRV-006');
                          }
                        }}
                        className={`w-full rounded-xl py-3 text-xs font-bold transition ${
                          gate.allowed
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        }`}
                      >
                        {gate.allowed ? t.startTrip : `${t.startTrip} (Disabled — Tap to preview SCR-DRV-006)`}
                      </button>
                      {!gate.allowed && (
                        <p className="mt-1.5 text-center text-[11px] font-semibold text-[#C8102E]">
                          {t.completeInspectionFirst}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Afternoon Trip Card (NOT gated by BR-09) */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-800">
                        {t.schoolToHome}
                      </span>
                      <span className="text-xs font-bold text-slate-600">14:15</span>
                    </div>
                    <div className="mt-2 text-sm font-bold text-slate-900">
                      School → Al Quoz Residential Drop
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Note (FRS Section 1.5, C1): School-to-Home trip is not blocked by the BR-09 morning gate (closing it triggers Supervisor Midday Prompt SCR-SUP-002).
                    </p>
                  </div>
                </>
              );
            })()}
          </div>
        </>
      )}

      {/* ==================== SCR-DRV-006: MORNING TRIP — INSPECTION REQUIRED ==================== */}
      {screen === 'SCR-DRV-006' && (
        <div className="flex flex-1 flex-col justify-between bg-white">
          <div className="bg-[#0F2744] px-5 pb-6 pt-5 text-white">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                SCR-DRV-006 · BR-09 · HTTP 409
              </span>
              <LanguagePill lang={lang} onChange={onChangeLang} dark />
            </div>
            <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-3 text-lg font-extrabold leading-snug">{t.morningTripTitle}</h1>
            <p className="mt-1 text-xs text-blue-200">
              Bus {(selectedBus ?? BUS_MASTER[0]).busId} · {(selectedBus ?? BUS_MASTER[0]).routeMorning} · scheduled{' '}
              {(selectedBus ?? BUS_MASTER[0]).scheduledMorning}
            </p>
          </div>

          <div className="phone-scroll flex-1 space-y-4 overflow-y-auto p-4">
            {/* Reason code switcher for UAT testing */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                Simulate Server Reason Code
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {(['NOT_STARTED', 'DRAFT', 'PENDING_FAIL', 'REJECTED'] as const).map((rc) => (
                  <button
                    key={rc}
                    type="button"
                    onClick={() => setTripRefusalReason(rc)}
                    className={`rounded-lg px-2 py-1.5 text-[10px] font-bold ${
                      tripRefusalReason === rc
                        ? 'bg-[#0F2744] text-white'
                        : 'border border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {rc}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#C8102E]">
                Reason: {tripRefusalReason}
              </div>
              <p className="mt-1 text-sm font-semibold text-red-950">
                {tripRefusalReason === 'NOT_STARTED' &&
                  'No inspection has been submitted for this bus today.'}
                {tripRefusalReason === 'DRAFT' &&
                  'Your inspection is saved but not submitted.'}
                {tripRefusalReason === 'PENDING_FAIL' &&
                  'The inspection failed. The bus is held until the Coordinator approves.'}
                {tripRefusalReason === 'REJECTED' &&
                  'The Coordinator rejected the inspection. Please inspect the bus again.'}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 bg-white p-4">
            {tripRefusalReason !== 'PENDING_FAIL' && (
              <button
                type="button"
                onClick={() => {
                  if (tripRefusalReason === 'DRAFT') {
                    onNavigate('SCR-DRV-003-A');
                  } else {
                    onNavigate('SCR-DRV-002');
                  }
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2744] py-3 text-xs font-bold text-white hover:bg-[#17365d]"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>{t.startResumeInspection}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCallModal('Operations Coordinator (+971 4 208 0440)')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Phone className="h-4 w-4 text-[#C8102E]" />
              <span>{t.callCoordinator}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('TRIP-HOME')}
              className="w-full py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              {t.back}
            </button>
          </div>
        </div>
      )}

      {/* ==================== VIEW C: FAIL PICKER SHEET (FLUIDS 12 / SEATBELTS 17) ==================== */}
      {failPickerItem && (
        <div className="absolute inset-0 z-40 flex flex-col justify-end bg-black/50">
          <div className="max-h-[88%] overflow-y-auto rounded-t-3xl bg-white p-4 shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase text-[#C8102E]">
                  View C · #{failPickerItem.ref}
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{t.itemMarkedFail}</h3>
                <p className="text-xs text-slate-500">{t.selectSubChecksPrompt}</p>
              </div>
              <button
                type="button"
                onClick={() => setFailPickerItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {pickerSelectedSubs.includes('12.4') && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-900">
                <Bell className="h-4 w-4 shrink-0 text-[#C8102E]" />
                <span>{t.brakeFluidAlertBanner}</span>
              </div>
            )}

            <div className="mt-3 space-y-2">
              {failPickerItem.subChecks?.map((sub) => {
                const checked = pickerSelectedSubs.includes(sub.ref);
                return (
                  <button
                    key={sub.ref}
                    type="button"
                    onClick={() => {
                      setPickerSelectedSubs((prev) =>
                        prev.includes(sub.ref) ? prev.filter((r) => r !== sub.ref) : [...prev, sub.ref]
                      );
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-start transition ${
                      checked
                        ? 'border-[#C8102E] bg-red-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded border ${
                          checked ? 'border-[#C8102E] bg-[#C8102E] text-white' : 'border-slate-300'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">
                          {sub.ref} {sub.text[lang]}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {sub.critical && (
                        <span className="rounded bg-[#C8102E] px-1.5 py-0.5 text-[9px] font-bold text-white">
                          CRITICAL
                        </span>
                      )}
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          sub.severity === 'High'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {sub.severity}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3">
              <button
                type="button"
                onClick={() => setPickerCommentOpen(!pickerCommentOpen)}
                className="flex items-center gap-1 text-xs font-semibold text-[#0F2744]"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 transition ${pickerCommentOpen ? 'rotate-180' : ''}`}
                />
                <span>{t.addComment}</span>
              </button>
              {pickerCommentOpen && (
                <textarea
                  rows={2}
                  maxLength={300}
                  value={pickerComment}
                  onChange={(e) => setPickerComment(e.target.value)}
                  placeholder="Optional note (max 300 chars)"
                  className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs outline-none focus:border-[#0F2744]"
                />
              )}
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled={pickerSelectedSubs.length === 0}
                onClick={handleConfirmFailPicker}
                className="w-full rounded-xl bg-[#C8102E] py-3 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-400"
              >
                {t.confirmFailure.replace('{n}', String(pickerSelectedSubs.length))}
              </button>
              <button
                type="button"
                onClick={() => setFailPickerItem(null)}
                className="py-1.5 text-xs font-semibold text-slate-500"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== REVIEW & SUBMIT DIALOG ==================== */}
      {showSubmitDialog && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full rounded-3xl bg-white p-5 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#0F2744]">{t.reviewAndSubmit}</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {reviewSummary.total} failures ({reviewSummary.high} High, {reviewSummary.medium} Medium,{' '}
              {reviewSummary.low} Low, {reviewSummary.critical} Critical). Submitting will notify your
              Dispatcher. Confirm?
            </p>
            <div className="mt-3 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600">
              Expected Overall Result (BR-04):{' '}
              <strong className={reviewSummary.high > 0 ? 'text-[#C8102E]' : 'text-emerald-700'}>
                {reviewSummary.high > 0 ? 'FAIL (Bus Held for Approval)' : 'PASS'}
              </strong>
              {reviewSummary.high === 0 && reviewSummary.medium + reviewSummary.low > 0 && (
                <div className="mt-1 text-blue-700">
                  BR-07: Bus released; 1 consolidated Follow-up Task created for Medium/Low items.
                </div>
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowSubmitDialog(false)}
                className="flex-1 rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-slate-700"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSubmitDialog(false);
                  onSubmitInspection();
                }}
                className="flex-1 rounded-xl bg-[#0F2744] py-2.5 text-xs font-bold text-white"
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODALS: QR, FACE ID, FORGOT PW, CALL, LIGHTBOX, PDF ==================== */}
      {showQrModal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full rounded-3xl bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Scan Bus QR Code</h3>
              <button type="button" onClick={() => setShowQrModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="mt-3 flex h-32 items-center justify-center rounded-2xl border-2 border-dashed border-[#0F2744]/40 bg-slate-900 text-white">
              <div className="text-center">
                <QrCode className="mx-auto h-10 w-10 text-emerald-400" />
                <div className="mt-1 text-[11px] text-slate-300">Tap a bus QR below to simulate scan</div>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              {BUS_MASTER.map((b) => (
                <button
                  key={b.busId}
                  type="button"
                  onClick={() => {
                    handleVerifyBus(b.busId);
                    setShowQrModal(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-start text-xs hover:bg-slate-50"
                >
                  <span className="font-bold text-slate-800">{b.busId}</span>
                  <span className="text-[10px] text-slate-500">
                    {!b.active ? 'Decommissioned' : !b.assignedToday ? 'Not Assigned' : b.station}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showFaceIdModal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full rounded-3xl bg-white p-5 text-center shadow-2xl">
            <ScanFace className="mx-auto h-12 w-12 text-[#0F2744]" />
            <h3 className="mt-2 text-sm font-bold text-slate-900">Face ID Authentication</h3>
            <p className="mt-1 text-xs text-slate-500">
              Using device biometric prompt for {empId || 'EMP-10482'}.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowFaceIdModal(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFaceIdModal(false);
                  onLoginSuccess();
                  onNavigate(hasChosenLanguageOnce ? 'SCR-DRV-002' : 'SCR-DRV-001');
                }}
                className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white"
              >
                Verify Face ID
              </button>
            </div>
          </div>
        </div>
      )}

      {showForgotModal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full rounded-3xl bg-white p-5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900">Emirates Transport Password Reset</h3>
            <p className="mt-1.5 text-xs text-slate-600">
              Password resets are handled via ET Identity Self-Service or IT Service Desk (800 6006).
            </p>
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              className="mt-4 w-full rounded-xl bg-[#0F2744] py-2.5 text-xs font-bold text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showCallModal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full rounded-3xl bg-slate-900 p-5 text-center text-white shadow-2xl">
            <Phone className="mx-auto h-10 w-10 animate-pulse text-emerald-400" />
            <div className="mt-2 text-sm font-bold">Dialing Operations</div>
            <div className="mt-1 text-xs text-slate-300">{showCallModal}</div>
            <button
              type="button"
              onClick={() => setShowCallModal(null)}
              className="mt-4 w-full rounded-xl bg-[#C8102E] py-2.5 text-xs font-bold text-white"
            >
              End Call
            </button>
          </div>
        </div>
      )}

      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          <img src={lightboxUrl} alt="Enlarged" className="max-h-full rounded-2xl object-contain" />
        </div>
      )}

      {showPdfModal && activeSubmission && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-3">
          <div className="flex max-h-[85%] w-full flex-col rounded-3xl bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="text-xs font-extrabold text-[#0F2744]">
                Audit PDF Summary · {activeSubmission.recordNo}
              </div>
              <button type="button" onClick={() => setShowPdfModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="phone-scroll mt-3 flex-1 space-y-2 overflow-y-auto text-[11px] text-slate-700">
              <div className="rounded-xl bg-slate-50 p-2.5">
                <div><strong>Bus:</strong> {activeSubmission.busId}</div>
                <div><strong>Driver:</strong> {activeSubmission.driverName} ({activeSubmission.driverId})</div>
                <div><strong>Odometer / Fuel:</strong> {activeSubmission.odometer} km · {activeSubmission.fuelLevel}</div>
                <div><strong>Result:</strong> {activeSubmission.overallResult}</div>
              </div>
              <div className="font-bold text-slate-800">44-Check Snapshot</div>
              {CHECKLIST_ITEMS.map((item) => {
                const ans = activeSubmission.answers[item.ref];
                return (
                  <div key={item.ref} className="flex justify-between border-b border-slate-100 py-1">
                    <span className="pe-2">#{item.ref} {item.text.EN}</span>
                    <span
                      className={`shrink-0 font-bold ${
                        ans?.result === 'FAIL'
                          ? 'text-red-600'
                          : ans?.result === 'PASS'
                          ? 'text-emerald-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {ans?.result ?? '—'}
                    </span>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowPdfModal(false);
                showToast(`Downloaded ${activeSubmission.recordNo}.pdf`);
              }}
              className="mt-3 w-full rounded-xl bg-[#0F2744] py-2.5 text-xs font-bold text-white"
            >
              Save PDF to Device
            </button>
          </div>
        </div>
      )}

      {copiedText && <span className="sr-only">{copiedText}</span>}
    </div>
  );
};
