import 'server-only';
import {env} from './env';
import {log} from './log';

export type EmailResult = {status: 'SENT' | 'NOT_CONFIGURED' | 'FAILED'; error?: string};

/**
 * Configurable email adapter (Resend-compatible HTTP API, works on Workers via fetch).
 * Without EMAIL_API_KEY / EMAIL_FROM the platform keeps working and reports NOT_CONFIGURED —
 * it never pretends an email was delivered.
 */
export async function sendEmail(msg: {to: string; subject: string; text: string}): Promise<EmailResult> {
  const {EMAIL_API_KEY, EMAIL_FROM} = env();
  if (!EMAIL_API_KEY || !EMAIL_FROM) {
    log.info('email.not_configured', {to: maskEmail(msg.to), subject: msg.subject});
    return {status: 'NOT_CONFIGURED'};
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {Authorization: `Bearer ${EMAIL_API_KEY}`, 'Content-Type': 'application/json'},
      body: JSON.stringify({from: EMAIL_FROM, to: [msg.to], subject: msg.subject, text: msg.text}),
    });
    if (!res.ok) {
      const error = `HTTP ${res.status}`;
      log.warn('email.failed', {to: maskEmail(msg.to), error});
      return {status: 'FAILED', error};
    }
    return {status: 'SENT'};
  } catch (err) {
    const error = err instanceof Error ? err.message : 'unknown error';
    log.warn('email.failed', {to: maskEmail(msg.to), error});
    return {status: 'FAILED', error};
  }
}

export const isEmailConfigured = () => Boolean(env().EMAIL_API_KEY && env().EMAIL_FROM);

function maskEmail(e: string) {
  const [u, d] = e.split('@');
  return `${u.slice(0, 2)}***@${d ?? ''}`;
}
