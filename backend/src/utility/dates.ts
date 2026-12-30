import { registerDecorator, ValidationOptions } from 'class-validator';
import NepaliDate from 'nepali-date-converter';

const pad = (n: number) => String(n).padStart(2, '0');

function parts(value: any): number[] | null {
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? [+match[1], +match[2], +match[3]] : null;
}

/** A real Gregorian date (2024-02-30 is not one). */
export function isCalendarDate(value: any): boolean {
  const p = parts(value);
  if (!p) return false;
  const date = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  return date.getUTCMonth() === p[1] - 1 && date.getUTCDate() === p[2] && p[0] >= 1900;
}

export function isBsDate(value: any): boolean {
  return bsToAd(value) !== null;
}

/** Bikram Sambat to Gregorian, or null when it is not a real BS date (supported range 2000 to 2090 BS). */
export function bsToAd(value: any): string | null {
  const p = parts(value);
  if (!p) return null;
  try {
    const bs = new NepaliDate(p[0], p[1] - 1, p[2]);
    // The library rolls 2080-13-40 forward instead of rejecting it.
    if (bs.getYear() !== p[0] || bs.getMonth() !== p[1] - 1 || bs.getDate() !== p[2]) return null;
    const { year, month, date } = bs.getAD();
    return `${year}-${pad(month + 1)}-${pad(date)}`;
  } catch {
    return null;
  }
}

export function adToBs(value: any): string | null {
  const p = parts(value);
  if (!p || !isCalendarDate(value)) return null;
  try {
    const { year, month, date } = NepaliDate.fromAD(new Date(p[0], p[1] - 1, p[2])).getBS();
    return `${year}-${pad(month + 1)}-${pad(date)}`;
  } catch {
    return null;
  }
}

const validator = (name: string, validate: (value: any) => boolean) => (options?: ValidationOptions) => (target: any, propertyName: string) =>
  registerDecorator({ name, target: target.constructor, propertyName, options, validator: { validate } });

export const IsCalendarDate = validator('isCalendarDate', isCalendarDate);
export const IsBsDate = validator('isBsDate', isBsDate);
