import type { HealthInput, HealthResult, LenderProduct, LoanPurpose, OfferRequest, Rules } from '@hl/engine';

export type Role = 'user' | 'admin' | 'partner';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  partnerId?: string;
  partnerName?: string;
}

export interface AppConfig {
  rules: Rules;
  products: LenderProduct[];
  rateVersion: string;
  features: { applications: boolean; partnerPanel: boolean };
  demoData: boolean;
  consent: { version: string; application: string; waitlist: string };
}

export interface SavedCheck {
  id: string;
  label: string;
  createdAt: string;
  input: HealthInput;
  result: HealthResult;
  rateVersion: string;
}

export type ApplicationStatus = 'submitted' | 'contacted' | 'pre_approved' | 'declined' | 'withdrawn';

/** Issued by a lender through the partner panel. The platform never creates one. */
export interface PreApproval {
  amount: number;
  rate: number;
  tenureMonths: number;
  validUntil: string;
  reference: string;
  issuedAt: string;
  lenderName: string;
}

export interface Application {
  id: string;
  productId: string;
  lenderId: string;
  lenderName: string;
  purpose: LoanPurpose;
  status: ApplicationStatus;
  amount: number;
  tenureMonths: number;
  estimate: { rate: number; apr: number; emi: number; fees: number };
  createdAt: string;
  updatedAt: string;
  consentVersion: string;
  preApproval?: PreApproval;
}

export interface PartnerApplication extends Application {
  applicantName: string;
  phone: string;
  city: string;
  request: OfferRequest;
}

export type EventName =
  | 'check_started'
  | 'check_finished'
  | 'offers_viewed'
  | 'summary_downloaded'
  | 'waitlist_joined';

export type SurveyQuestion = 'knowsSpread' | 'knowsMonthsLeft' | 'askedReprice';
export type SurveyAnswers = Partial<Record<SurveyQuestion, boolean>>;

export interface AdminOverview {
  counts: { users: number; checks: number; applications: number; waitlist: number };
  events: { name: string; count: number }[];
  survey?: { question: SurveyQuestion; yes: number; no: number }[];
}

export interface WaitlistEntry {
  email: string;
  createdAt: string;
  consentVersion: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  verified: boolean;
  createdAt: string;
}

export interface AuditEntry {
  seq: number;
  at: string;
  actor: string;
  action: string;
  target: string;
  hash: string;
}
