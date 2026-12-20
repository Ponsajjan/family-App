/**
 * A wa.me chat link for a saved phone number, optionally with a message
 * filled in. Numbers saved without a country code are taken as Indian (+91),
 * like the rest of the app. Null if it doesn't look like a phone number.
 */
export function whatsAppLink(phone: string, text?: string): string | null {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 11 || digits.length > 15) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
