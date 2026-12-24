export type UserRole = 'Admin' | 'Manager' | 'Agent';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string; // Simulated demo-only plaintext credential stored locally
  role: UserRole;
  phone: string;
  branch: string;
  designation: string;
  avatarInitials: string;
}

export type Gender = 'Male' | 'Female' | 'Other';
export type HolderStatus = 'Active' | 'Inactive' | 'Pending KYC';

export interface DocumentAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedAt: string;
  category: 'Policy' | 'KYC' | 'Claim' | 'Other';
  dataUrl?: string; // Stored only for files <= 1.2MB to respect LocalStorage limits
}

export interface PolicyHolder {
  id: string; // PH-2026-0001
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: Gender;
  address: string;
  city: string;
  state: string;
  occupation: string;
  annualIncome: number;
  nomineeName: string;
  nomineeRelationship: string;
  registrationDate: string;
  status: HolderStatus;
  assignedAgentId: string;
  assignedAgentName: string;
  documents?: DocumentAttachment[];
}

export type PolicyType =
  | 'Endowment Plan'
  | 'Health Insurance'
  | 'Money Back Plan'
  | 'Child Plan'
  | 'Pension Plan'
  | 'Term Insurance';

export type PaymentFrequency = 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';

export type PolicyStatus = 'Active' | 'Pending' | 'Matured' | 'Lapsed' | 'Renewal Due';

export interface Policy {
  id: string; // POL-LIC-1001
  holderId: string;
  policyType: PolicyType;
  planName: string;
  premiumAmount: number;
  sumAssured: number;
  policyTermYears: number;
  startDate: string;
  endDate: string;
  nextDueDate: string;
  paymentFrequency: PaymentFrequency;
  agentId: string;
  agentName: string;
  status: PolicyStatus;
  documents?: DocumentAttachment[];
  createdAt: string;
}

export type PaymentMethod = 'UPI' | 'Cash' | 'Bank Transfer' | 'Card';
export type PaymentStatus = 'Paid' | 'Pending' | 'Failed' | 'Refunded';

export interface PremiumPayment {
  id: string; // PAY-5001
  receiptNumber: string; // RCP-2026-5001
  transactionId: string;
  holderId: string;
  policyId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  notes?: string;
  recordedBy: string;
}

export type RenewalStatus = 'Upcoming' | 'Overdue' | 'Renewed';

export interface Renewal {
  id: string; // REN-3001
  policyId: string;
  holderId: string;
  policyType: PolicyType;
  renewalDate: string;
  premiumDue: number;
  status: RenewalStatus;
  renewedDate?: string;
  paymentId?: string;
  reminderSentCount: number;
  lastReminderDate?: string;
  notes?: string;
}

export type ClaimType =
  | 'Hospitalization'
  | 'Critical Illness'
  | 'Accidental Benefit'
  | 'Maturity Claim'
  | 'Death Benefit'
  | 'Survival Benefit';

export type ClaimStatus = 'Submitted' | 'Under Review' | 'Approved' | 'Rejected' | 'Settled';

export interface Claim {
  id: string; // CLM-2001
  policyId: string;
  holderId: string;
  claimType: ClaimType;
  claimDate: string;
  claimAmount: number;
  approvedAmount?: number;
  description: string;
  status: ClaimStatus;
  reviewerNotes?: string;
  reviewedBy?: string;
  reviewedDate?: string;
  documents?: DocumentAttachment[];
}

export type CommunicationChannel = 'Email' | 'SMS' | 'In-App';
export type CommunicationCategory =
  | 'Renewal Reminder'
  | 'Premium Due'
  | 'Claim Status'
  | 'Policy Issued'
  | 'General Notice';

export interface Communication {
  id: string; // MSG-7001
  holderId: string;
  recipientEmail: string;
  recipientPhone: string;
  channel: CommunicationChannel;
  category: CommunicationCategory;
  subject: string;
  message: string;
  sentAt: string;
  sentBy: string;
  status: 'Delivered (Simulated)' | 'Queued (Simulated)' | 'Read';
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  category: 'renewal' | 'payment' | 'claim' | 'policy' | 'system';
  read: boolean;
  targetRoute: RouteId;
}

export type RouteId =
  | 'dashboard'
  | 'holders'
  | 'holder-detail'
  | 'policies'
  | 'premiums'
  | 'renewals'
  | 'claims'
  | 'communications'
  | 'reports'
  | 'settings';

export interface PolicyProData {
  users: User[];
  holders: PolicyHolder[];
  policies: Policy[];
  payments: PremiumPayment[];
  renewals: Renewal[];
  claims: Claim[];
  communications: Communication[];
  notifications: AppNotification[];
}

export interface AppBackupPayload {
  app: 'PolicyPro';
  version: string;
  exportedAt: string;
  company: 'Data Alcott Systems';
  taskId: 'WD-LIC-002';
  data: PolicyProData;
}
