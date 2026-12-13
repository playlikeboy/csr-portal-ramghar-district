'use client';

import {useState} from 'react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {SegmentedControl, SegmentedControlItem} from '@/components/base/segmented-control/segmented-control';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {INTEREST_LABEL} from '@/lib/format';
import {assignInterestAction, logInterestActivityAction, setInterestStatusAction} from '@/server/actions/interests-admin';

const todayISO = () => new Date().toISOString().slice(0, 10);

export function AssignFollowUp({
  interestId,
  officers,
  currentId,
}: {
  interestId: string;
  officers: Array<{id: string; name: string; designation: string | null}>;
  currentId: string | null;
}) {
  const {run, isPending, error} = useActionRunner();
  const [officer, setOfficer] = useState<string | null>(currentId);
  const [nextAction, setNextAction] = useState('');
  const [due, setDue] = useState('');

  return (
    <SurfaceCard title="Follow-up owner">
      <div className="flex flex-col gap-3">
        {error ? <AlertBanner status="error" title={error} /> : null}
        <Select
          label="District officer"
          placeholder="Select officer"
          selectedKey={officer ?? undefined}
          onSelectionChange={(k) => setOfficer(k ? String(k) : null)}
        >
          {officers.map((o) => (
            <SelectItem key={o.id} id={o.id}>
              {o.designation ? `${o.name} — ${o.designation}` : o.name}
            </SelectItem>
          ))}
        </Select>
        <Input
          label="Next action"
          value={nextAction}
          onChange={setNextAction}
          placeholder="e.g. Joint site visit with department engineer"
        />
        <Input label="Next action due" type="date" value={due} onChange={setDue} />
        <div className="flex justify-end">
          <Button
            variant="primary"
            isLoading={isPending}
            isDisabled={!officer}
            onClick={() => void run(() => assignInterestAction({interestId, assignedUserId: officer ?? '', nextAction, nextActionDue: due}))}
          >
            {currentId ? 'Reassign' : 'Assign'}
          </Button>
        </div>
      </div>
    </SurfaceCard>
  );
}

export function LogActivity({interestId}: {interestId: string}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [type, setType] = useState<'MEETING' | 'CALL' | 'NOTE' | 'SITE_VISIT'>('MEETING');
  const [date, setDate] = useState(todayISO());
  const [participants, setParticipants] = useState('');
  const [summary, setSummary] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [due, setDue] = useState('');

  return (
    <SurfaceCard title="Log meeting, call or note">
      <div className="flex flex-col gap-3">
        {error ? <AlertBanner status="error" title={error} /> : null}
        <div className="flex flex-col gap-1">
          <span className="text-body-2-medium text-text-secondary">Activity type</span>
          <SegmentedControl
            aria-label="Activity type"
            selectedKeys={new Set([type])}
            onSelectionChange={(keys) => {
              const first = keys.values().next().value;
              if (first) setType(first as typeof type);
            }}
          >
            <SegmentedControlItem id="MEETING">Meeting</SegmentedControlItem>
            <SegmentedControlItem id="CALL">Call</SegmentedControlItem>
            <SegmentedControlItem id="SITE_VISIT">Site visit</SegmentedControlItem>
            <SegmentedControlItem id="NOTE">Note</SegmentedControlItem>
          </SegmentedControl>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="Date" type="date" value={date} onChange={setDate} isRequired />
          <Input label="Participants" value={participants} onChange={setParticipants} />
        </div>
        <Textarea
          label="Summary"
          value={summary}
          onChange={setSummary}
          rows={3}
          isRequired
          isInvalid={Boolean(fieldError('summary'))}
          hint={fieldError('summary')}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="Next action" value={nextAction} onChange={setNextAction} />
          <Input label="Due" type="date" value={due} onChange={setDue} />
        </div>
        <div className="flex justify-end">
          <Button
            variant="primary"
            isLoading={isPending}
            isDisabled={!summary.trim() || !date}
            onClick={async () => {
              const res = await run(() =>
                logInterestActivityAction({
                  interestId,
                  activityType: type,
                  occurredOn: date,
                  participants,
                  summary,
                  nextAction,
                  nextActionDue: due,
                }),
              );
              if (res.ok) {
                setSummary('');
                setParticipants('');
                setNextAction('');
                setDue('');
              }
            }}
          >
            Save activity
          </Button>
        </div>
      </div>
    </SurfaceCard>
  );
}

export function InterestStatusControl({
  interestId,
  current,
  next,
}: {
  interestId: string;
  current: string;
  next: string[];
}) {
  const {run, isPending, error} = useActionRunner();
  const [status, setStatus] = useState<string | null>(null);
  const [note, setNote] = useState('');

  if (next.length === 0) {
    return (
      <p className="text-body-2-regular text-text-secondary">
        {current === 'CONVERTED'
          ? 'Converted to a partnership record. No further status changes.'
          : 'No further status changes available.'}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? <AlertBanner status="error" title={error} /> : null}
      <Select
        label="Move to"
        placeholder="Choose status"
        selectedKey={status ?? undefined}
        onSelectionChange={(k) => setStatus(k ? String(k) : null)}
      >
        {next.map((s) => (
          <SelectItem key={s} id={s}>
            {INTEREST_LABEL[s] ?? s}
          </SelectItem>
        ))}
      </Select>
      <Textarea
        label={status === 'CLOSED' ? 'Reason for closing' : 'Note'}
        value={note}
        onChange={setNote}
        rows={2}
        isRequired={status === 'CLOSED'}
      />
      <div className="flex justify-end">
        <Button
          variant="primary"
          isLoading={isPending}
          isDisabled={!status || (status === 'CLOSED' && !note.trim())}
          onClick={async () => {
            const res = await run(() => setInterestStatusAction({interestId, status: status as 'ACKNOWLEDGED', note}));
            if (res.ok) {
              setStatus(null);
              setNote('');
            }
          }}
        >
          Update status
        </Button>
      </div>
    </div>
  );
}
