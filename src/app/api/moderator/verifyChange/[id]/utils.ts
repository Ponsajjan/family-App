// Utility functions
export function normalizeValue(value: any, key: string): string {
  if (value === null || value === undefined || value === '') {
    return 'null';
  }
  if (key === 'descendant' || key === 'deceased') {
    return (value === true || value === 'Yes') ? 'true' : 'false';
  }
  return String(value).trim();
}

export function formatFieldName(key: string): string {
  if (key === 'address') return 'Address';
  if (key === 'city') return 'City/Locality';
  if (key === 'district') return 'District';
  if (key === 'state') return 'State/Region';
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase());
}

export function displayValue(val: any, key: string): string {
  if (val == null) return '-';
  if (key === 'descendant' || key === 'deceased') {
    return val === true || val === 'Yes' ? 'Yes' : 'No';
  }
  return String(val);
}

export function formatDate(date: Date | string | null): string {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }) + ' (IST)';
}

/**
 * Escapes a value for safe interpolation into HTML (text or quoted attribute).
 * Every user-derived value placed into `htmlContent` must go through this.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Error thrown while applying a stored request; aborts the transaction and carries an HTTP status. */
export class ApplyRequestError extends Error {
  status: number;
  constructor(message: string, status = 409) {
    super(message);
    this.name = 'ApplyRequestError';
    this.status = status;
  }
}
