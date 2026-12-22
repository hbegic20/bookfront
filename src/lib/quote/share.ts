import { phoneDigits } from '../text';

export function internationalPhone(phone: string, countryCode = '387'): string {
  const digits = phoneDigits(phone);
  if (digits.startsWith('+')) return digits.slice(1);
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) return countryCode + digits.slice(1);
  return digits;
}

export function shareLinks(phone: string, text: string) {
  const body = encodeURIComponent(text);
  return {
    viber: `viber://chat?number=%2B${internationalPhone(phone)}&draft=${body}`,
    whatsapp: `https://wa.me/${internationalPhone(phone)}?text=${body}`,
    sms: `sms:${phoneDigits(phone)}?&body=${body}`,
  };
}
