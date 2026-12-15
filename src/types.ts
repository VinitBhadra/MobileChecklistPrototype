export type Language = 'EN' | 'AR' | 'UR';
export type Severity = 'High' | 'Medium' | 'Low';
export type IntegrationRoute = 'MRO_SR' | 'SF_CASE' | 'NONE';
export type AppMode = 'driver' | 'coordinator' | 'supervisor';

export type DriverScreenId =
  | 'SCR-DRV-000'
  | 'SCR-DRV-001'
  | 'SCR-DRV-002'
  | 'SCR-DRV-003-A'
  | 'SCR-DRV-003-B'
  | 'SCR-DRV-004'
  | 'SCR-DRV-005'
  | 'SCR-DRV-006'
  | 'TRIP-HOME';

export type CoordinatorScreenId =
  | 'SCR-OCA-000'
  | 'SCR-OCA-001'
  | 'SCR-OCA-002'
  | 'SCR-OCA-003'
  | 'SCR-OCA-004';

export type SupervisorScreenId = 'SCR-SUP-002';

export type BusStatusState =
  | 'Not Started'
  | 'Submitted – Pending Review'
  | 'Approved – Integration Triggered'
  | 'Rejected – Resubmission Required'
  | 'Passed'
  | 'Passed – Follow-up Task Open'
  | 'Passed – Follow-up Task Closed';

export interface SubCheckItem {
  ref: string;
  text: Record<Language, string>;
  severity: Severity;
  critical: boolean;
}

export interface ChecklistScreenItem {
  ref: string;
  screenSort: number;
  categoryId: number;
  categoryName: Record<Language, string>;
  text: Record<Language, string>;
  severity: Severity | 'See sub-items';
  naAllowed: boolean;
  criticalAlert: boolean;
  isGroupHeader: boolean;
  subChecks?: SubCheckItem[];
  integrationRoute: IntegrationRoute;
  clientNote?: string;
}

export interface BusRecord {
  busId: string;
  fleetNo: string;
  plate: string;
  station: string;
  lastOdometer: number;
  assignedToday: boolean;
  active: boolean;
  hasRearCamera: boolean;
  hasAutoStep: boolean;
  hasWheelchairLift: boolean;
  hammerMin: number;
  hammerMax: number;
  routeMorning: string;
  scheduledMorning: string;
}

export type CheckAnswerValue = 'PASS' | 'FAIL' | 'NA';

export interface CheckAnswer {
  result: CheckAnswerValue;
  failedSubChecks?: string[];
  comment?: string;
  photos?: string[];
  answeredAt: string;
}

export interface CriticalAlertItem {
  id: string;
  busId: string;
  driverName: string;
  station: string;
  checkRef: string;
  checkTitle: string;
  raisedAt: string;
  status: 'Awaiting response' | 'Acknowledged' | 'Withdrawn';
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  escalated?: boolean;
  escalatedAt?: string;
  submissionId?: string;
}

export interface IntegrationResultRow {
  ref: string;
  checkTitle: string;
  route: IntegrationRoute;
  status: 'Created' | 'Retrying' | 'Failed';
  referenceNo?: string;
  timestamp: string;
  error?: string;
}

export interface InspectionSubmission {
  submissionId: string;
  recordNo: string;
  busId: string;
  driverId: string;
  driverName: string;
  station: string;
  submittedAt: string;
  odometer: number;
  fuelLevel: string;
  driverRemarks: string;
  overallResult: 'PASS' | 'FAIL';
  dispatcherStatus:
    | 'NONE'
    | 'Awaiting Approval'
    | 'Approved'
    | 'Rejected — Review Required'
    | 'Follow-up Task Raised';
  dispatcherRemarks?: string;
  approvedBy?: string;
  approvedAt?: string;
  answers: Record<string, CheckAnswer>;
  integrationResults?: IntegrationResultRow[];
  followUpTaskId?: string;
}

export interface FollowUpTask {
  taskId: string;
  taskNo: string;
  submissionId: string;
  recordNo: string;
  busId: string;
  driverName: string;
  station: string;
  createdAt: string;
  status: 'Open' | 'Acknowledged' | 'Closed – Requests Raised' | 'Closed – No Action';
  escalated?: boolean;
  escalatedAt?: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  closedBy?: string;
  closedAt?: string;
  remarks?: string;
  failedPoints: {
    ref: string;
    title: string;
    severity: Severity;
    route: IntegrationRoute;
    subChecks?: string[];
    comment?: string;
    photos?: string[];
  }[];
  integrationResults?: IntegrationResultRow[];
}

export interface AuditEvent {
  id: string;
  code: string;
  description: string;
  actor: string;
  detail: string;
  timestamp: string;
}

export interface MisuseEvent {
  id: string;
  type: string;
  time: string;
  location: string;
  details: string;
}

export interface MiddayPromptItem {
  id: string;
  busId: string;
  driverName: string;
  routeName: string;
  closedAt: string;
  status: 'Open' | 'Recorded';
  misuseEvents: MisuseEvent[];
  misuseUnavailable?: boolean;
  outcome?: 'No issues found' | 'Issue found' | 'Misuse confirmed';
  linkedEvents?: string[];
  remarks?: string;
  photos?: string[];
  sendStatus?: 'Sent' | 'Retrying' | 'Failed';
}
