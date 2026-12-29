import {describe, expect, it} from 'vitest';
import QRCode from 'qrcode';
import {buildOtpAuthUri, generateBase32Secret, generateCurrentTotpCode, isAuthorityMfaRole, verifyTotpCode} from '@/server/services/mfa';
import {bucketForStatus} from '@/server/sanction-stage';
import {preSanctionStageLabel} from '@/server/services/dc-dashboard';

describe('TOTP MFA & DC Executive helpers', () => {
  it('generates base32 secret and verifies current 6-digit TOTP token', async () => {
    const secret = generateBase32Secret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    const now = 1_765_000_000_000;
    const token = await generateCurrentTotpCode(secret, now);
    expect(token).toMatch(/^\d{6}$/);
    expect(await verifyTotpCode(secret, token, now)).toBe(true);
    expect(await verifyTotpCode(secret, token, now + 29_000)).toBe(true);
    expect(await verifyTotpCode(secret, '000000', now)).toBe(false);
    const uri = buildOtpAuthUri('authority@demo.ramgarh-csr.in', secret);
    expect(uri).toContain('otpauth://totp/');
    const qrDataUrl = await QRCode.toDataURL(uri, {width: 220, margin: 2});
    expect(qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('identifies authority roles requiring MFA enforcement', () => {
    expect(isAuthorityMfaRole('COMPETENT_AUTHORITY')).toBe(true);
    expect(isAuthorityMfaRole('DISTRICT_CSR_NODAL_OFFICER')).toBe(true);
    expect(isAuthorityMfaRole('SYSTEM_ADMIN')).toBe(true);
    expect(isAuthorityMfaRole('CORPORATE_USER')).toBe(false);
  });

  it('categorizes project statuses into Master Register and Pre-Sanction stages', () => {
    expect(bucketForStatus('APPROVED_FOR_LISTING')).toBe('SANCTIONED_NOT_STARTED');
    expect(bucketForStatus('PARTNERSHIP_FORMALIZED')).toBe('SANCTIONED_NOT_STARTED');
    expect(bucketForStatus('IMPLEMENTATION')).toBe('IN_PROGRESS');
    expect(bucketForStatus('DELAYED')).toBe('DELAYED');
    expect(bucketForStatus('COMPLETED')).toBe('COMPLETED');
    expect(bucketForStatus('RECOMMENDED')).toBeNull();
    expect(preSanctionStageLabel('RECOMMENDED')).toBe('Ready for approval');
  });
});
