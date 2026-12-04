'use client';

import {useState} from 'react';
import {VStack} from '@astryxdesign/core/Stack';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Selector} from '@astryxdesign/core/Selector';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {submitContact} from '@/server/actions/public';

const SUBJECTS = [
  {value: 'GENERAL', label: 'General question'},
  {value: 'PARTNERSHIP', label: 'CSR partnership enquiry'},
  {value: 'DATA_CORRECTION', label: 'Report a data error'},
  {value: 'ACCESSIBILITY', label: 'Accessibility problem'},
];

export function ContactForm({defaultSubject}: {defaultSubject?: string}) {
  const [v, setV] = useState({name: '', email: '', organization: '', subject: SUBJECTS.some((s) => s.value === defaultSubject) ? defaultSubject! : 'GENERAL', message: '', website: ''});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ok: boolean; text: string} | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({...s, [k]: val}));
  const err = (k: string) => (errors[k] ? {type: 'error' as const, message: errors[k]} : undefined);

  if (result?.ok) {
    return <Banner status="success" title={result.text} description="We usually reply within five working days. For urgent matters, contact the DC Office directly." />;
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setIsLoading(true);
        const res = await submitContact(v);
        setIsLoading(false);
        if (res.ok) setResult({ok: true, text: res.message ?? 'Message sent.'});
        else {
          setErrors(res.fieldErrors ?? {});
          setResult({ok: false, text: res.error});
        }
      }}>
      <VStack gap={4}>
        {result && !result.ok ? <Banner status="error" title={result.text} /> : null}
        <TextInput label="Your name" value={v.name} onChange={set('name')} isRequired autoComplete="name" status={err('name')} />
        <TextInput label="Email address" type="email" value={v.email} onChange={set('email')} isRequired autoComplete="email" status={err('email')} />
        <TextInput label="Organization" value={v.organization} onChange={set('organization')} isOptional autoComplete="organization" />
        <Selector label="Topic" options={SUBJECTS} value={v.subject} onChange={(x) => set('subject')(x ?? 'GENERAL')} status={err('subject')} />
        <TextArea label="Message" value={v.message} onChange={set('message')} rows={6} maxLength={4000} isRequired status={err('message')} description="Please do not include personal data about beneficiaries." />
        {/* Honeypot field, hidden from people and assistive technology. */}
        <div hidden aria-hidden="true">
          <input tabIndex={-1} autoComplete="off" name="website" value={v.website} onChange={(e) => set('website')(e.target.value)} />
        </div>
        <Button type="submit" variant="primary" label="Send message" isLoading={isLoading} />
      </VStack>
    </form>
  );
}
