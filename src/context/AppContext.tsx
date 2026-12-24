import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedData } from '../data/seedData';
import {
  AppBackupPayload,
  AppNotification,
  Claim,
  Communication,
  DocumentAttachment,
  Policy,
  PolicyHolder,
  PolicyProData,
  PremiumPayment,
  Renewal,
  RouteId,
  User,
  UserRole,
} from '../types';
import { addMonthsToISO, getFrequencyMonths, todayISO } from '../utils/format';
import {
  generateClaimId,
  generateHolderId,
  generateMessageId,
  generateNotificationId,
  generatePaymentId,
  generatePolicyId,
  generateReceiptNumber,
  generateRenewalId,
  generateTransactionId,
} from '../utils/id';
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

export const ROLE_ROUTES: Record<UserRole, RouteId[]> = {
  Admin: [
    'dashboard',
    'holders',
    'holder-detail',
    'policies',
    'premiums',
    'renewals',
    'claims',
    'communications',
    'reports',
    'settings',
  ],
  Manager: [
    'dashboard',
    'holders',
    'holder-detail',
    'policies',
    'premiums',
    'renewals',
    'claims',
    'communications',
    'reports',
  ],
  Agent: [
    'dashboard',
    'holders',
    'holder-detail',
    'policies',
    'premiums',
    'renewals',
    'communications',
  ],
};

interface AppContextValue {
  data: PolicyProData;
  currentUser: User | null;
  activeRoute: RouteId;
  selectedHolderId: string | null;
  canAccess: (route: RouteId) => boolean;
  navigate: (route: RouteId, holderId?: string) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string; user?: User };
  logout: () => void;
  // Scoped collections (Agents see their assigned customers; Admin/Manager see all)
  visibleHolders: PolicyHolder[];
  visiblePolicies: Policy[];
  visiblePayments: PremiumPayment[];
  visibleRenewals: Renewal[];
  visibleClaims: Claim[];
  visibleCommunications: Communication[];
  // CRUD actions
  addHolder: (holder: Omit<PolicyHolder, 'id'>) => PolicyHolder;
  updateHolder: (id: string, updates: Partial<PolicyHolder>) => void;
  deleteHolder: (id: string) => void;
  addHolderDocument: (holderId: string, doc: DocumentAttachment) => void;
  addPolicy: (policy: Omit<Policy, 'id' | 'createdAt'>) => Policy;
  updatePolicy: (id: string, updates: Partial<Policy>) => void;
  deletePolicy: (id: string) => void;
  addPolicyDocument: (policyId: string, doc: DocumentAttachment) => void;
  recordPayment: (
    payment: Omit<PremiumPayment, 'id' | 'receiptNumber' | 'transactionId' | 'recordedBy'> & {
      transactionId?: string;
    },
    linkedRenewalId?: string
  ) => PremiumPayment;
  updatePaymentStatus: (id: string, status: PremiumPayment['status']) => void;
  markRenewalRenewed: (renewalId: string) => void;
  sendRenewalReminder: (renewalId: string) => void;
  addClaim: (claim: Omit<Claim, 'id'>) => Claim;
  updateClaim: (id: string, updates: Partial<Claim>) => void;
  deleteClaim: (id: string) => void;
  sendCommunication: (comm: Omit<Communication, 'id' | 'sentAt' | 'sentBy' | 'status'>) => Communication;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  // Backup / Restore / Reset
  exportBackupPayload: () => AppBackupPayload;
  importBackupPayload: (raw: unknown) => { ok: boolean; error?: string };
  resetDemoData: () => void;
  getHolderById: (id: string) => PolicyHolder | undefined;
  getPolicyById: (id: string) => Policy | undefined;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function isValidPolicyProData(obj: unknown): obj is PolicyProData {
  if (!obj || typeof obj !== 'object') return false;
  const candidate = obj as Record<string, unknown>;
  return (
    Array.isArray(candidate.users) &&
    Array.isArray(candidate.holders) &&
    Array.isArray(candidate.policies) &&
    Array.isArray(candidate.payments) &&
    Array.isArray(candidate.renewals) &&
    Array.isArray(candidate.claims) &&
    Array.isArray(candidate.communications) &&
    Array.isArray(candidate.notifications)
  );
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PolicyProData>(() => {
    const stored = readStorage<PolicyProData | null>(STORAGE_KEYS.DATA, null);
    if (stored && isValidPolicyProData(stored)) {
      return stored;
    }
    const seeded = createSeedData();
    writeStorage(STORAGE_KEYS.DATA, seeded);
    return seeded;
  });

  const [sessionUserId, setSessionUserId] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.SESSION_USER_ID, null)
  );

  const [activeRoute, setActiveRoute] = useState<RouteId>('dashboard');
  const [selectedHolderId, setSelectedHolderId] = useState<string | null>(null);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.DATA, data);
  }, [data]);

  const currentUser = useMemo(
    () => data.users.find((u) => u.id === sessionUserId) ?? null,
    [data.users, sessionUserId]
  );

  const canAccess = useCallback(
    (route: RouteId) => {
      if (!currentUser) return false;
      return ROLE_ROUTES[currentUser.role].includes(route);
    },
    [currentUser]
  );

  const navigate = useCallback((route: RouteId, holderId?: string) => {
    if (holderId) {
      setSelectedHolderId(holderId);
    }
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const user = data.users.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      );
      if (!user) {
        return { ok: false, error: 'Invalid email or password. Use one of the demo accounts below.' };
      }
      setSessionUserId(user.id);
      writeStorage(STORAGE_KEYS.SESSION_USER_ID, user.id);
      setActiveRoute('dashboard');
      return { ok: true, user };
    },
    [data.users]
  );

  const logout = useCallback(() => {
    setSessionUserId(null);
    removeStorage(STORAGE_KEYS.SESSION_USER_ID);
    setActiveRoute('dashboard');
    setSelectedHolderId(null);
  }, []);

  // Push notification helper
  const makeNotification = (
    title: string,
    description: string,
    category: AppNotification['category'],
    targetRoute: RouteId
  ): AppNotification => ({
    id: generateNotificationId(),
    title,
    description,
    timestamp: new Date().toISOString(),
    category,
    read: false,
    targetRoute,
  });

  // Role-scoped data visibility
  const visibleHolders = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'Agent') {
      return data.holders.filter((h) => h.assignedAgentId === currentUser.id);
    }
    return data.holders;
  }, [currentUser, data.holders]);

  const visibleHolderIds = useMemo(
    () => new Set(visibleHolders.map((h) => h.id)),
    [visibleHolders]
  );

  const visiblePolicies = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'Agent') {
      return data.policies.filter(
        (p) => p.agentId === currentUser.id || visibleHolderIds.has(p.holderId)
      );
    }
    return data.policies;
  }, [currentUser, data.policies, visibleHolderIds]);

  const visiblePayments = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'Agent') {
      return data.payments.filter((p) => visibleHolderIds.has(p.holderId));
    }
    return data.payments;
  }, [currentUser, data.payments, visibleHolderIds]);

  const visibleRenewals = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'Agent') {
      return data.renewals.filter((r) => visibleHolderIds.has(r.holderId));
    }
    return data.renewals;
  }, [currentUser, data.renewals, visibleHolderIds]);

  const visibleClaims = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'Agent') {
      return data.claims.filter((c) => visibleHolderIds.has(c.holderId));
    }
    return data.claims;
  }, [currentUser, data.claims, visibleHolderIds]);

  const visibleCommunications = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'Agent') {
      return data.communications.filter((c) => visibleHolderIds.has(c.holderId));
    }
    return data.communications;
  }, [currentUser, data.communications, visibleHolderIds]);

  const getHolderById = useCallback(
    (id: string) => data.holders.find((h) => h.id === id),
    [data.holders]
  );

  const getPolicyById = useCallback(
    (id: string) => data.policies.find((p) => p.id === id),
    [data.policies]
  );

  const addHolder = useCallback(
    (holderInput: Omit<PolicyHolder, 'id'>): PolicyHolder => {
      const id = generateHolderId(data.holders.map((h) => h.id));
      const newHolder: PolicyHolder = {
        ...holderInput,
        id,
      };
      setData((prev) => ({
        ...prev,
        holders: [newHolder, ...prev.holders],
        notifications: [
          makeNotification(
            'New policy holder registered',
            `${newHolder.fullName} (${newHolder.id}) was added to the registry.`,
            'policy',
            'holders'
          ),
          ...prev.notifications,
        ],
      }));
      return newHolder;
    },
    [data.holders]
  );

  const updateHolder = useCallback((id: string, updates: Partial<PolicyHolder>) => {
    setData((prev) => ({
      ...prev,
      holders: prev.holders.map((h) => (h.id === id ? { ...h, ...updates } : h)),
    }));
  }, []);

  const deleteHolder = useCallback((id: string) => {
    setData((prev) => {
      const removedPolicyIds = new Set(
        prev.policies.filter((p) => p.holderId === id).map((p) => p.id)
      );
      return {
        ...prev,
        holders: prev.holders.filter((h) => h.id !== id),
        policies: prev.policies.filter((p) => p.holderId !== id),
        payments: prev.payments.filter(
          (p) => p.holderId !== id && !removedPolicyIds.has(p.policyId)
        ),
        renewals: prev.renewals.filter(
          (r) => r.holderId !== id && !removedPolicyIds.has(r.policyId)
        ),
        claims: prev.claims.filter(
          (c) => c.holderId !== id && !removedPolicyIds.has(c.policyId)
        ),
        communications: prev.communications.filter((c) => c.holderId !== id),
      };
    });
    if (selectedHolderId === id) {
      setSelectedHolderId(null);
      setActiveRoute('holders');
    }
  }, [selectedHolderId]);

  const addHolderDocument = useCallback((holderId: string, doc: DocumentAttachment) => {
    setData((prev) => ({
      ...prev,
      holders: prev.holders.map((h) =>
        h.id === holderId ? { ...h, documents: [doc, ...(h.documents ?? [])] } : h
      ),
    }));
  }, []);

  const addPolicy = useCallback(
    (policyInput: Omit<Policy, 'id' | 'createdAt'>): Policy => {
      const id = generatePolicyId(data.policies.map((p) => p.id));
      const newPolicy: Policy = {
        ...policyInput,
        id,
        createdAt: new Date().toISOString(),
      };
      const newRenewal: Renewal | null =
        policyInput.status !== 'Matured'
          ? {
              id: generateRenewalId(data.renewals.map((r) => r.id)),
              policyId: id,
              holderId: policyInput.holderId,
              policyType: policyInput.policyType,
              renewalDate: policyInput.nextDueDate,
              premiumDue: policyInput.premiumAmount,
              status: policyInput.nextDueDate < todayISO() ? 'Overdue' : 'Upcoming',
              reminderSentCount: 0,
            }
          : null;

      const holder = data.holders.find((h) => h.id === policyInput.holderId);
      setData((prev) => ({
        ...prev,
        policies: [newPolicy, ...prev.policies],
        renewals: newRenewal ? [newRenewal, ...prev.renewals] : prev.renewals,
        notifications: [
          makeNotification(
            `Policy issued: ${id}`,
            `${policyInput.policyType} issued for ${holder?.fullName ?? policyInput.holderId}.`,
            'policy',
            'policies'
          ),
          ...prev.notifications,
        ],
      }));
      return newPolicy;
    },
    [data.policies, data.renewals, data.holders]
  );

  const updatePolicy = useCallback((id: string, updates: Partial<Policy>) => {
    setData((prev) => ({
      ...prev,
      policies: prev.policies.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    }));
  }, []);

  const deletePolicy = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      policies: prev.policies.filter((p) => p.id !== id),
      payments: prev.payments.filter((p) => p.policyId !== id),
      renewals: prev.renewals.filter((r) => r.policyId !== id),
      claims: prev.claims.filter((c) => c.policyId !== id),
    }));
  }, []);

  const addPolicyDocument = useCallback((policyId: string, doc: DocumentAttachment) => {
    setData((prev) => ({
      ...prev,
      policies: prev.policies.map((p) =>
        p.id === policyId ? { ...p, documents: [doc, ...(p.documents ?? [])] } : p
      ),
    }));
  }, []);

  const recordPayment = useCallback(
    (
      paymentInput: Omit<PremiumPayment, 'id' | 'receiptNumber' | 'transactionId' | 'recordedBy'> & {
        transactionId?: string;
      },
      linkedRenewalId?: string
    ): PremiumPayment => {
      const id = generatePaymentId(data.payments.map((p) => p.id));
      const receiptNumber = generateReceiptNumber(data.payments.map((p) => p.receiptNumber));
      const transactionId =
        paymentInput.transactionId?.trim() || generateTransactionId(paymentInput.paymentMethod);

      const newPayment: PremiumPayment = {
        ...paymentInput,
        id,
        receiptNumber,
        transactionId,
        recordedBy: currentUser?.name ?? 'System',
      };

      setData((prev) => {
        const policy = prev.policies.find((p) => p.id === paymentInput.policyId);
        let updatedRenewals = prev.renewals;
        let updatedPolicies = prev.policies;

        if (paymentInput.status === 'Paid' && policy) {
          const nextCycleDate = addMonthsToISO(
            policy.nextDueDate,
            getFrequencyMonths(policy.paymentFrequency)
          );

          if (linkedRenewalId) {
            updatedRenewals = prev.renewals.map((r) =>
              r.id === linkedRenewalId
                ? {
                    ...r,
                    status: 'Renewed',
                    renewedDate: paymentInput.paymentDate,
                    paymentId: id,
                  }
                : r
            );
            updatedPolicies = prev.policies.map((p) =>
              p.id === policy.id
                ? { ...p, status: 'Active', nextDueDate: nextCycleDate }
                : p
            );
          } else {
            // If an overdue/upcoming renewal exists for this policy, mark the earliest one renewed
            const pendingRenewal = prev.renewals.find(
              (r) => r.policyId === policy.id && r.status !== 'Renewed'
            );
            if (pendingRenewal) {
              updatedRenewals = prev.renewals.map((r) =>
                r.id === pendingRenewal.id
                  ? {
                      ...r,
                      status: 'Renewed',
                      renewedDate: paymentInput.paymentDate,
                      paymentId: id,
                    }
                  : r
              );
              updatedPolicies = prev.policies.map((p) =>
                p.id === policy.id
                  ? { ...p, status: 'Active', nextDueDate: nextCycleDate }
                  : p
              );
            }
          }
        }

        const holder = prev.holders.find((h) => h.id === paymentInput.holderId);
        return {
          ...prev,
          payments: [newPayment, ...prev.payments],
          renewals: updatedRenewals,
          policies: updatedPolicies,
          notifications: [
            makeNotification(
              `Premium recorded: ${receiptNumber}`,
              `Simulated ${paymentInput.paymentMethod} payment from ${holder?.fullName ?? paymentInput.holderId}.`,
              'payment',
              'premiums'
            ),
            ...prev.notifications,
          ],
        };
      });

      return newPayment;
    },
    [data.payments, currentUser]
  );

  const updatePaymentStatus = useCallback((id: string, status: PremiumPayment['status']) => {
    setData((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  }, []);

  const markRenewalRenewed = useCallback((renewalId: string) => {
    const today = todayISO();
    setData((prev) => {
      const renewal = prev.renewals.find((r) => r.id === renewalId);
      if (!renewal) return prev;
      const policy = prev.policies.find((p) => p.id === renewal.policyId);
      const nextDueDate = policy
        ? addMonthsToISO(renewal.renewalDate, getFrequencyMonths(policy.paymentFrequency))
        : renewal.renewalDate;

      return {
        ...prev,
        renewals: prev.renewals.map((r) =>
          r.id === renewalId ? { ...r, status: 'Renewed', renewedDate: today } : r
        ),
        policies: prev.policies.map((p) =>
          p.id === renewal.policyId ? { ...p, status: 'Active', nextDueDate } : p
        ),
        notifications: [
          makeNotification(
            `Policy renewed: ${renewal.policyId}`,
            `Marked as renewed on ${today}. Next cycle due ${nextDueDate}.`,
            'renewal',
            'renewals'
          ),
          ...prev.notifications,
        ],
      };
    });
  }, []);

  const sendRenewalReminder = useCallback(
    (renewalId: string) => {
      const now = new Date().toISOString();
      setData((prev) => {
        const renewal = prev.renewals.find((r) => r.id === renewalId);
        if (!renewal) return prev;
        const holder = prev.holders.find((h) => h.id === renewal.holderId);
        if (!holder) return prev;
        const msgId = generateMessageId(prev.communications.map((c) => c.id));
        const newComm: Communication = {
          id: msgId,
          holderId: holder.id,
          recipientEmail: holder.email,
          recipientPhone: holder.phone,
          channel: 'Email',
          category: 'Renewal Reminder',
          subject: `Renewal Reminder: ${renewal.policyId} (${renewal.policyType})`,
          message: `Dear ${holder.fullName}, your renewal premium of ₹${renewal.premiumDue.toLocaleString('en-IN')} for policy ${renewal.policyId} is due on ${renewal.renewalDate}. This is a simulated reminder from PolicyPro.`,
          sentAt: now,
          sentBy: currentUser?.name ?? 'System',
          status: 'Delivered (Simulated)',
        };
        return {
          ...prev,
          renewals: prev.renewals.map((r) =>
            r.id === renewalId
              ? {
                  ...r,
                  reminderSentCount: r.reminderSentCount + 1,
                  lastReminderDate: todayISO(),
                }
              : r
          ),
          communications: [newComm, ...prev.communications],
          notifications: [
            makeNotification(
              'Simulated reminder sent',
              `Email reminder queued for ${holder.fullName} (${renewal.policyId}).`,
              'renewal',
              'communications'
            ),
            ...prev.notifications,
          ],
        };
      });
    },
    [currentUser]
  );

  const addClaim = useCallback(
    (claimInput: Omit<Claim, 'id'>): Claim => {
      const id = generateClaimId(data.claims.map((c) => c.id));
      const newClaim: Claim = { ...claimInput, id };
      setData((prev) => {
        const holder = prev.holders.find((h) => h.id === claimInput.holderId);
        return {
          ...prev,
          claims: [newClaim, ...prev.claims],
          notifications: [
            makeNotification(
              `Claim submitted: ${id}`,
              `${claimInput.claimType} claim filed by ${holder?.fullName ?? claimInput.holderId}.`,
              'claim',
              'claims'
            ),
            ...prev.notifications,
          ],
        };
      });
      return newClaim;
    },
    [data.claims]
  );

  const updateClaim = useCallback(
    (id: string, updates: Partial<Claim>) => {
      setData((prev) => {
        const existing = prev.claims.find((c) => c.id === id);
        const updatedClaims = prev.claims.map((c) => (c.id === id ? { ...c, ...updates } : c));
        const shouldNotify = updates.status && existing && updates.status !== existing.status;
        return {
          ...prev,
          claims: updatedClaims,
          notifications: shouldNotify
            ? [
                makeNotification(
                  `Claim ${id}: ${updates.status}`,
                  `Status updated by ${currentUser?.name ?? 'Reviewer'}.`,
                  'claim',
                  'claims'
                ),
                ...prev.notifications,
              ]
            : prev.notifications,
        };
      });
    },
    [currentUser]
  );

  const deleteClaim = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      claims: prev.claims.filter((c) => c.id !== id),
    }));
  }, []);

  const sendCommunication = useCallback(
    (commInput: Omit<Communication, 'id' | 'sentAt' | 'sentBy' | 'status'>): Communication => {
      const id = generateMessageId(data.communications.map((c) => c.id));
      const newComm: Communication = {
        ...commInput,
        id,
        sentAt: new Date().toISOString(),
        sentBy: currentUser?.name ?? 'System',
        status: 'Delivered (Simulated)',
      };
      setData((prev) => ({
        ...prev,
        communications: [newComm, ...prev.communications],
        notifications: [
          makeNotification(
            `${commInput.channel} notification simulated`,
            `${commInput.subject} sent to ${commInput.recipientEmail}.`,
            'system',
            'communications'
          ),
          ...prev.notifications,
        ],
      }));
      return newComm;
    },
    [data.communications, currentUser]
  );

  const markNotificationRead = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const clearNotifications = useCallback(() => {
    setData((prev) => ({ ...prev, notifications: [] }));
  }, []);

  const exportBackupPayload = useCallback(
    (): AppBackupPayload => ({
      app: 'PolicyPro',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      company: 'Data Alcott Systems',
      taskId: 'WD-LIC-002',
      data,
    }),
    [data]
  );

  const importBackupPayload = useCallback((raw: unknown): { ok: boolean; error?: string } => {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'Invalid JSON file format.' };
    }
    const obj = raw as Record<string, unknown>;
    const candidate = obj.data ?? obj;
    if (!isValidPolicyProData(candidate)) {
      return {
        ok: false,
        error: 'Backup file is missing required PolicyPro collections.',
      };
    }
    setData(candidate);
    return { ok: true };
  }, []);

  const resetDemoData = useCallback(() => {
    const seeded = createSeedData();
    setData(seeded);
    setSelectedHolderId(null);
    setActiveRoute('dashboard');
  }, []);

  return (
    <AppContext.Provider
      value={{
        data,
        currentUser,
        activeRoute,
        selectedHolderId,
        canAccess,
        navigate,
        login,
        logout,
        visibleHolders,
        visiblePolicies,
        visiblePayments,
        visibleRenewals,
        visibleClaims,
        visibleCommunications,
        addHolder,
        updateHolder,
        deleteHolder,
        addHolderDocument,
        addPolicy,
        updatePolicy,
        deletePolicy,
        addPolicyDocument,
        recordPayment,
        updatePaymentStatus,
        markRenewalRenewed,
        sendRenewalReminder,
        addClaim,
        updateClaim,
        deleteClaim,
        sendCommunication,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        exportBackupPayload,
        importBackupPayload,
        resetDemoData,
        getHolderById,
        getPolicyById,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
