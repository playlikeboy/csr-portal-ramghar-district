'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Card} from '@astryxdesign/core/Card';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Banner} from '@astryxdesign/core/Banner';
import {List, ListItem} from '@astryxdesign/core/List';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {useToast} from '@astryxdesign/core/Toast';
import {deptTransitionAction} from '@/server/actions/department';

/** Submit / resubmit with the completeness gate (re-checked on the server). */
export function SubmitCard({projectId, isResubmit, gaps}: {projectId: string; isResubmit: boolean; gaps: string[]}) {
  const router = useRouter();
  const showToast = useToast();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const ready = gaps.length === 0 && (!isResubmit || note.trim().length > 0);

  const submit = async () => {
    setSaving(true);
    const res = await deptTransitionAction({projectId, key: isResubmit ? 'resubmit' : 'submit', reason: isResubmit ? note : null});
    setSaving(false);
    if (!res.ok) return setError(res.error);
    showToast({body: 'Submitted. The department reviewer and the District CSR Cell have been notified.'});
    router.refresh();
  };

  return (
    <Card>
      <VStack gap={3}>
        <Text weight="semibold">{isResubmit ? 'Resubmit after changes' : 'Ready to submit?'}</Text>
        {error ? <Banner status="error" title={error} /> : null}
        {gaps.length > 0 ? (
          <VStack gap={1}>
            <Text type="supporting">Complete these fields first:</Text>
            <List density="compact">
              {gaps.map((g) => (
                <ListItem key={g} label={g} startContent={<StatusDot variant="warning" label="Missing" />} />
              ))}
            </List>
          </VStack>
        ) : (
          <Text type="supporting">All required fields are complete. Submission locks the proposal for review.</Text>
        )}
        {isResubmit ? <TextArea label="What did you change?" value={note} onChange={setNote} rows={3} isRequired /> : null}
        <HStack gap={2} wrap="wrap">
          <Button href={`/department/projects/${projectId}/edit`} label="Edit proposal" />
          <Button label={isResubmit ? 'Resubmit for review' : 'Submit for review'} variant="primary" isDisabled={!ready} isLoading={saving} onClick={() => void submit()} />
        </HStack>
      </VStack>
    </Card>
  );
}
