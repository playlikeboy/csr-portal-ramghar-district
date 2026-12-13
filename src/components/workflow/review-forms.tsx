'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {toast} from '@/components/base/toast/toast';
import {AlertBanner} from '@/components/ui/common';
import {addCommentAction, assignReviewerAction, departmentReviewAction} from '@/server/actions/projects';

export function AssignReviewerForm({
  projectId,
  reviewers,
  currentReviewerId,
}: {
  projectId: string;
  reviewers: Array<{id: string; name: string}>;
  currentReviewerId: string | null;
}) {
  const router = useRouter();
  const [value, setValue] = useState<string | null>(currentReviewerId);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (reviewers.length === 0) {
    return (
      <AlertBanner
        tone="warning"
        title="No active reviewer is registered for this department."
        description="Ask the system administrator to create a department reviewer account."
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? <AlertBanner tone="danger" title={error} /> : null}
      <div className="flex flex-wrap items-end gap-2">
        <Select
          label="Department reviewer"
          placeholder="Choose reviewer"
          selectedKey={value ?? undefined}
          onSelectionChange={(k) => setValue(k ? String(k) : null)}
          className="min-w-[220px]"
        >
          {reviewers.map((r) => (
            <SelectItem key={r.id} id={r.id}>
              {r.name}
            </SelectItem>
          ))}
        </Select>
        <Button
          variant="primary"
          size="small"
          disabled={!value || value === currentReviewerId || isSaving}
          onClick={async () => {
            if (!value) return;
            setIsSaving(true);
            const res = await assignReviewerAction(projectId, value);
            setIsSaving(false);
            if (!res.ok) return setError(res.error);
            setError(null);
            toast.success(res.message ?? 'Reviewer assigned.');
            router.refresh();
          }}
        >
          {isSaving ? 'Saving…' : currentReviewerId ? 'Reassign' : 'Assign reviewer'}
        </Button>
      </div>
    </div>
  );
}

export function InternalCommentForm({projectId}: {projectId: string}) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      {error ? <AlertBanner tone="danger" title={error} /> : null}
      <Textarea
        label="Add an internal comment"
        hint="Visible to district and department users only — never shown publicly."
        value={text}
        onChange={setText}
        rows={3}
        maxLength={4000}
      />
      <div className="flex justify-end">
        <Button
          variant="primary"
          size="small"
          disabled={text.trim().length < 2 || isSaving}
          onClick={async () => {
            setIsSaving(true);
            const res = await addCommentAction(projectId, text);
            setIsSaving(false);
            if (!res.ok) return setError(res.error);
            setError(null);
            setText('');
            toast.success(res.message ?? 'Comment added.');
            router.refresh();
          }}
        >
          {isSaving ? 'Adding…' : 'Add comment'}
        </Button>
      </div>
    </div>
  );
}

export function DepartmentReviewForm({projectId}: {projectId: string}) {
  const router = useRouter();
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
    toast.success(res.message ?? 'Recorded.');
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-3">
      {error ? <AlertBanner tone="danger" title={error} /> : null}
      <Textarea
        label="Verification remarks"
        hint="Confirm site, need, cost estimate and O&M arrangement. Use “Return for changes” above if corrections are needed."
        value={text}
        onChange={setText}
        rows={4}
        maxLength={4000}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" size="small" disabled={text.trim().length < 2 || saving !== null} onClick={() => void submit('COMMENT')}>
          {saving === 'COMMENT' ? 'Saving…' : 'Record remark only'}
        </Button>
        <Button variant="primary" size="small" disabled={text.trim().length < 2 || saving !== null} onClick={() => void submit('RECOMMEND')}>
          {saving === 'RECOMMEND' ? 'Saving…' : 'Verify & recommend to district'}
        </Button>
      </div>
    </div>
  );
}
