function nextSequence(existingIds: string[], regex: RegExp, startAt: number): number {
  let max = startAt - 1;
  for (const id of existingIds) {
    const match = id.match(regex);
    if (match && match[1]) {
      const n = Number.parseInt(match[1], 10);
      if (Number.isFinite(n) && n > max) {
        max = n;
      }
    }
  }
  return max + 1;
}

export function generateHolderId(existingIds: string[]): string {
  const year = new Date().getFullYear();
  const next = nextSequence(existingIds, /PH-\d{4}-(\d+)/, 1001);
  return `PH-${year}-${String(next).padStart(4, '0')}`;
}

export function generatePolicyId(existingIds: string[]): string {
  const next = nextSequence(existingIds, /POL-LIC-(\d+)/, 1001);
  return `POL-LIC-${next}`;
}

export function generatePaymentId(existingIds: string[]): string {
  const next = nextSequence(existingIds, /PAY-(\d+)/, 5001);
  return `PAY-${next}`;
}

export function generateReceiptNumber(existingReceipts: string[]): string {
  const year = new Date().getFullYear();
  const next = nextSequence(existingReceipts, /RCP-\d{4}-(\d+)/, 5001);
  return `RCP-${year}-${next}`;
}

export function generateTransactionId(method: string): string {
  const prefix =
    method === 'UPI'
      ? 'UPI'
      : method === 'Bank Transfer'
      ? 'NEFT'
      : method === 'Card'
      ? 'CRD'
      : 'CSH';
  const rand = Math.floor(100000 + Math.random() * 899999);
  const stamp = String(Date.now()).slice(-4);
  return `${prefix}${stamp}${rand}`;
}

export function generateRenewalId(existingIds: string[]): string {
  const next = nextSequence(existingIds, /REN-(\d+)/, 3001);
  return `REN-${next}`;
}

export function generateClaimId(existingIds: string[]): string {
  const next = nextSequence(existingIds, /CLM-(\d+)/, 2001);
  return `CLM-${next}`;
}

export function generateMessageId(existingIds: string[]): string {
  const next = nextSequence(existingIds, /MSG-(\d+)/, 7001);
  return `MSG-${next}`;
}

export function generateNotificationId(): string {
  return `NTF-${Date.now()}-${Math.floor(Math.random() * 999)}`;
}

export function generateDocId(): string {
  return `DOC-${Date.now()}-${Math.floor(Math.random() * 999)}`;
}
