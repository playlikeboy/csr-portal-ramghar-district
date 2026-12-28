import {describe, expect, it, vi} from 'vitest';

vi.mock('@opennextjs/cloudflare', () => ({getCloudflareContext: async () => ({env: {}})}));

import {hashPassword, verifyPassword, passwordPolicyError} from '@/server/password';
import {formatINR, formatINRCompact, formatNumber, formatDate, formatDateTime, todayIST, FINANCIAL_CATEGORIES} from '@/lib/format';
import {validateUpload, sha256Hex, MAX_UPLOAD_BYTES} from '@/server/storage';

describe('password hashing (PBKDF2)', () => {
  it('hashes and verifies', async () => {
    const h = await hashPassword('Correct horse 42');
    expect(h).toMatch(/^pbkdf2\$sha256\$100000\$/);
    expect(await verifyPassword({hash: h, password: 'Correct horse 42'})).toBe(true);
  });
  it('rejects a wrong password', async () => {
    const h = await hashPassword('Correct horse 42');
    expect(await verifyPassword({hash: h, password: 'Correct horse 43'})).toBe(false);
  });
  it('salts every hash', async () => {
    expect(await hashPassword('same-pass-123')).not.toBe(await hashPassword('same-pass-123'));
  });
  it('rejects malformed hashes', async () => {
    expect(await verifyPassword({hash: 'scrypt:abc', password: 'x'})).toBe(false);
  });
  it('enforces the password policy', () => {
    expect(passwordPolicyError('short1')).toMatch(/10 characters/);
    expect(passwordPolicyError('onlyletterslong')).toMatch(/letters and numbers/);
    expect(passwordPolicyError('Ramgarh2026x')).toBeNull();
  });
});

describe('formatting', () => {
  it('uses Indian grouping for INR', () => {
    expect(formatINR(4800000)).toBe('₹48,00,000');
    expect(formatNumber(1234567)).toBe('12,34,567');
  });
  it('compacts to lakh and crore', () => {
    expect(formatINRCompact(4800000)).toBe('₹48.0 L');
    expect(formatINRCompact('72000000')).toBe('₹7.20 Cr');
    expect(formatINRCompact(95000)).toBe('₹95,000');
  });
  it('shows a dash for missing values', () => {
    expect(formatINR(null)).toBe('—');
    expect(formatINRCompact('')).toBe('—');
    expect(formatDate(null)).toBe('—');
    expect(formatDate('not a date')).toBe('—');
  });
  it('formats dates in Indian time regardless of the runtime zone', () => {
    expect(formatDate('2026-12-01')).toBe('01 Dec 2026');
    // 20:00 UTC on 30 Nov is already 1 Dec in India.
    expect(formatDate(new Date('2026-11-30T20:00:00Z'))).toBe('01 Dec 2026');
    expect(formatDateTime('2026-11-30T20:00:00Z')).toMatch(/^01 Dec 2026/);
  });
  it('gives today as an IST calendar date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T20:00:00Z'));
    expect(todayIST()).toBe('2026-12-01');
    vi.useRealTimers();
  });
  it('keeps the seven financial categories distinct', () => {
    expect(FINANCIAL_CATEGORIES.map((c) => c.key)).toEqual([
      'estimatedBudget',
      'approvedBudget',
      'csrCommitment',
      'fundsReleased',
      'expenditureReported',
      'expenditureVerified',
      'otherSchemeFunding',
    ]);
  });
});

describe('upload validation', () => {
  const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
  it('accepts a real PDF and PNG', () => {
    expect(validateUpload('dpr.pdf', 'application/pdf', pdf)).toBeNull();
    expect(validateUpload('site.png', 'image/png', png)).toBeNull();
  });
  it('rejects spoofed content', () => {
    expect(validateUpload('dpr.pdf', 'application/pdf', png)).toMatch(/not a valid PDF/);
    expect(validateUpload('photo.jpg', 'image/jpeg', pdf)).toMatch(/not a valid JPEG/);
  });
  it('rejects disallowed types and extensions', () => {
    expect(validateUpload('run.exe', 'application/octet-stream', pdf)).toMatch(/Allowed types/);
    expect(validateUpload('dpr.exe', 'application/pdf', pdf)).toMatch(/Allowed types/);
  });
  it('rejects empty and oversized files', () => {
    expect(validateUpload('a.pdf', 'application/pdf', new Uint8Array())).toMatch(/empty/);
    const big = new Uint8Array(MAX_UPLOAD_BYTES + 1);
    big.set(pdf);
    expect(validateUpload('a.pdf', 'application/pdf', big)).toMatch(/15 MB/);
  });
  it('computes SHA-256', async () => {
    expect(await sha256Hex(new TextEncoder().encode('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});
