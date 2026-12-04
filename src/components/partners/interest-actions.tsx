'use client';

import {useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Selector} from '@astryxdesign/core/Selector';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {DateInput} from '@astryxdesign/core/DateInput';
import type {ISODateString} from '@astryxdesign/core/utils';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {INTEREST_LABEL} from '@/lib/format';
import {assignInterestAction, logInterestActivityAction, setInterestStatusAction} from '@/server/actions/interests-admin';
import {useActionRunner} from '@/components/monitoring/use-action-runner';

const todayISO = () => new Date().toISOString().slice(0, 10);

export function AssignFollowUp({interestId, officers, currentId}: {interestId: string; officers: Array<{id: string; name: string; designation: string | null}>; currentId: string | null}) {
  const {run, isPending, error} = useActionRunner();
  const [officer, setOfficer] = useState<string | null>(currentId);
  const [nextAction, setNextAction] = useState('');
  const [due, setDue] = useState<ISODateString | undefined>();
  return (
    <Card>
      <VStack gap={3}>
        <Heading level={3}>Follow-up owner</Heading>
        {error ? <Banner status="error" title={error} /> : null}
        <Selector
          label="District officer"
          options={officers.map((o) => ({value: o.id, label: o.designation ? `${o.name} — ${o.designation}` : o.name}))}
          value={officer ?? undefined}
          onChange={setOfficer}
        />
        <TextInput label="Next action" value={nextAction} onChange={setNextAction} isOptional placeholder="e.g. Joint site visit with department engineer" />
        <DateInput label="Next action due" value={due} onChange={setDue} isOptional min={todayISO() as ISODateString} />
        <HStack hAlign="end">
          <Button
            label={currentId ? 'Reassign' : 'Assign'}
            variant="primary"
            isLoading={isPending}
            isDisabled={!officer}
            onClick={() => void run(() => assignInterestAction({interestId, assignedUserId: officer ?? '', nextAction, nextActionDue: due ?? ''}))}
          />
        </HStack>
      </VStack>
    </Card>
  );
}

export function LogActivity({interestId}: {interestId: string}) {
  const {run, isPending, error, fieldStatus} = useActionRunner();
  const [type, setType] = useState<'MEETING' | 'CALL' | 'NOTE' | 'SITE_VISIT'>('MEETING');
  const [date, setDate] = useState<ISODateString | undefined>(todayISO() as ISODateString);
  const [participants, setParticipants] = useState('');
  const [summary, setSummary] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [due, setDue] = useState<ISODateString | undefined>();
  return (
    <Card>
      <VStack gap={3}>
        <Heading level={3}>Log meeting, call or note</Heading>
        {error ? <Banner status="error" title={error} /> : null}
        <SegmentedControl value={type} onChange={(v) => setType(v as typeof type)} label="Activity type">
          <SegmentedControlItem value="MEETING" label="Meeting" />
          <SegmentedControlItem value="CALL" label="Call" />
          <SegmentedControlItem value="SITE_VISIT" label="Site visit" />
          <SegmentedControlItem value="NOTE" label="Note" />
        </SegmentedControl>
        <HStack gap={3} wrap="wrap">
          <DateInput label="Date" value={date} onChange={setDate} isRequired max={todayISO() as ISODateString} />
          <TextInput label="Participants" value={participants} onChange={setParticipants} isOptional width={280} />
        </HStack>
        <TextArea label="Summary" value={summary} onChange={setSummary} rows={3} isRequired status={fieldStatus('summary')} />
        <HStack gap={3} wrap="wrap">
          <TextInput label="Next action" value={nextAction} onChange={setNextAction} isOptional width={300} />
          <DateInput label="Due" value={due} onChange={setDue} isOptional min={todayISO() as ISODateString} />
        </HStack>
        <HStack hAlign="end">
          <Button
            label="Save activity"
            variant="primary"
            isLoading={isPending}
            isDisabled={!summary.trim() || !date}
            onClick={async () => {
              const res = await run(() => logInterestActivityAction({interestId, activityType: type, occurredOn: date ?? '', participants, summary, nextAction, nextActionDue: due ?? ''}));
              if (res.ok) {
                setSummary('');
                setParticipants('');
                setNextAction('');
                setDue(undefined);
              }
            }}
          />
        </HStack>
      </VStack>
    </Card>
  );
}

export function InterestStatusControl({interestId, current, next}: {interestId: string; current: string; next: string[]}) {
  const {run, isPending, error} = useActionRunner();
  const [status, setStatus] = useState<string | null>(null);
  const [note, setNote] = useState('');
  if (next.length === 0) {
    return (
      <Text type="supporting">
        {current === 'CONVERTED' ? 'Converted to a partnership record. No further status changes.' : 'No further status changes available.'}
      </Text>
    );
  }
  return (
    <VStack gap={3}>
      {error ? <Banner status="error" title={error} /> : null}
      <Selector label="Move to" options={next.map((s) => ({value: s, label: INTEREST_LABEL[s] ?? s}))} value={status ?? undefined} onChange={setStatus} />
      <TextArea label={status === 'CLOSED' ? 'Reason for closing' : 'Note'} value={note} onChange={setNote} rows={2} isRequired={status === 'CLOSED'} isOptional={status !== 'CLOSED'} />
      <HStack hAlign="end">
        <Button
          label="Update status"
          isLoading={isPending}
          isDisabled={!status || (status === 'CLOSED' && !note.trim())}
          onClick={async () => {
            const res = await run(() => setInterestStatusAction({interestId, status: status as 'ACKNOWLEDGED', note}));
            if (res.ok) {
              setStatus(null);
              setNote('');
            }
          }}
        />
      </HStack>
    </VStack>
  );
}
