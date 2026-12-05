'use client';

import {useState} from 'react';
import {VStack} from '@astryxdesign/core/Stack';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Selector} from '@astryxdesign/core/Selector';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {submitContact} from '@/server/actions/public';
import {useT} from '@/lib/i18n/client';

const SUBJECT_KEYS = ['GENERAL', 'PARTNERSHIP', 'DATA_CORRECTION', 'ACCESSIBILITY'] as const;

export function ContactForm({defaultSubject}: {defaultSubject?: string}) {
  const t = useT();
  const f = t.contactForm;
  const SUBJECTS = SUBJECT_KEYS.map((k) => ({value: k, label: f.subjects[k]}));
  const [v, setV] = useState({name: '', email: '', organization: '', subject: SUBJECT_KEYS.some((s) => s === defaultSubject) ? defaultSubject! : 'GENERAL', message: '', website: ''});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ok: boolean; text: string} | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({...s, [k]: val}));
  const err = (k: string) => (errors[k] ? {type: 'error' as const, message: errors[k]} : undefined);

  if (result?.ok) {
    return <Banner status="success" title={result.text} description={f.sentText} />;
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setIsLoading(true);
        const res = await submitContact(v);
        setIsLoading(false);
        if (res.ok) setResult({ok: true, text: res.message ?? f.sentFallback});
        else {
          setErrors(res.fieldErrors ?? {});
          setResult({ok: false, text: res.error});
        }
      }}>
      <VStack gap={4}>
        {result && !result.ok ? <Banner status="error" title={result.text} /> : null}
        <TextInput label={f.name} value={v.name} onChange={set('name')} isRequired autoComplete="name" status={err('name')} />
        <TextInput label={f.email} type="email" value={v.email} onChange={set('email')} isRequired autoComplete="email" status={err('email')} />
        <TextInput label={f.organization} value={v.organization} onChange={set('organization')} isOptional autoComplete="organization" />
        <Selector label={f.topic} options={SUBJECTS} value={v.subject} onChange={(x) => set('subject')(x ?? 'GENERAL')} status={err('subject')} />
        <TextArea label={f.message} value={v.message} onChange={set('message')} rows={6} maxLength={4000} isRequired status={err('message')} description={f.messageHelp} />
        {/* Honeypot field, hidden from people and assistive technology. */}
        <div hidden aria-hidden="true">
          <input tabIndex={-1} autoComplete="off" name="website" value={v.website} onChange={(e) => set('website')(e.target.value)} />
        </div>
        <Button type="submit" variant="primary" label={f.send} isLoading={isLoading} />
      </VStack>
    </form>
  );
}
