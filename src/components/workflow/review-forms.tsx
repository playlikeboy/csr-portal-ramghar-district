'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@astryxdesign/core/Button';
import {Selector} from '@astryxdesign/core/Selector';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Banner} from '@astryxdesign/core/Banner';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {useToast} from '@astryxdesign/core/Toast';
import {addCommentAction, assignReviewerAction, departmentReviewAction} from '@/server/actions/projects';

/** Nodal officer: assign a department reviewer. */
export function AssignReviewerForm({projectId, reviewers, currentReviewerId}: {projectId: string; reviewers: Array<{id: string; name: string}>; currentReviewerId: string | null}) {
  const router = useRouter();
  const showToast = useToast();
  const [value, setValue] = useState<string | null>(currentReviewerId);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  if (reviewers.length === 0) return <Banner status="warning" title="No active reviewer is registered for this department." description="Ask the system administrator to create a department reviewer account." />;
  return (
    <VStack gap={2}>
      {error ? <Banner status="error" title={error} /> : null}
      <HStack gap={2} vAlign="end" wrap="wrap">
        <Selector label="Department reviewer" options={reviewers.map((r) => ({value: r.id, label: r.name}))} value={value ?? undefined} onChange={(v) => setValue(v)} placeholder="Choose reviewer" />
        <Button
          label={currentReviewerId ? 'Reassign' : 'Assign reviewer'}
          isLoading={isSaving}
          isDisabled={!value || value === currentReviewerId}
          onClick={async () => {
            if (!value) return;
            setIsSaving(true);
            const res = await assignReviewerAction(projectId, value);
            setIsSaving(false);
            if (!res.ok) return setError(res.error);
            setError(null);
            showToast({body: res.message ?? 'Reviewer assigned.'});
            router.refresh();
          }}
        />
      </HStack>
    </VStack>
  );
}

/** Internal comment (visible to district and department users only). */
export function InternalCommentForm({projectId}: {projectId: string}) {
  const router = useRouter();
  const showToast = useToast();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  return (
    <VStack gap={2}>
      {error ? <Banner status="error" title={error} /> : null}
      <TextArea label="Add an internal comment" description="Visible to district and department users only — never shown publicly." value={text} onChange={setText} rows={3} maxLength={4000} />
      <HStack hAlign="end">
        <Button
          label="Add comment"
          isLoading={isSaving}
          isDisabled={text.trim().length < 2}
          onClick={async () => {
            setIsSaving(true);
            const res = await addCommentAction(projectId, text);
            setIsSaving(false);
            if (!res.ok) return setError(res.error);
            setError(null);
            setText('');
            showToast({body: res.message ?? 'Comment added.'});
            router.refresh();
          }}
        />
      </HStack>
    </VStack>
  );
}

/** Department reviewer: record verification (recommend) or a remark while under review. */
export function DepartmentReviewForm({projectId}: {projectId: string}) {
  const router = useRouter();
  const showToast = useToast();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<'RECOMMEND' | 'COMMENT' | null>(null);
  const submit = async (decision: 'RECOMMEND' | 'COMMENT') => {
    setSaving(decision);
    const res = await departmentReviewAction(projectId, decision, text);
    setSaving(null);
    if (!res.ok) return setError(res.error);
    setError(null);
    setText('');
    showToast({body: res.message ?? 'Recorded.'});
    router.refresh();
  };
  return (
    <VStack gap={2}>
      {error ? <Banner status="error" title={error} /> : null}
      <TextArea
        label="Verification remarks"
        description="Confirm site, need, cost estimate and O&M arrangement. Use “Return for changes” above if corrections are needed."
        value={text}
        onChange={setText}
        rows={4}
        maxLength={4000}
      />
      <HStack gap={2} hAlign="end" wrap="wrap">
        <Button label="Record remark only" isLoading={saving === 'COMMENT'} isDisabled={text.trim().length < 2} onClick={() => void submit('COMMENT')} />
        <Button label="Verify & recommend to district" variant="primary" isLoading={saving === 'RECOMMEND'} isDisabled={text.trim().length < 2} onClick={() => void submit('RECOMMEND')} />
      </HStack>
    </VStack>
  );
}
