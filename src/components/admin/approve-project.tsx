'use client';

import {useState} from 'react';
import {RiCheckLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {approveProjectNowAction} from '@/server/actions/project-admin';
import type {ProjectStatus} from '@/server/db/schema';
import type {ProjectPowers} from '@/server/rbac';
import {APPROVABLE_STATUSES} from '@/server/workflow';

interface ApproveProjectProps {
  id: string;
  name: string;
  status: ProjectStatus;
  isFrozen: boolean;
  powers: ProjectPowers;
}

/** Approves and publishes a proposal in one step. Shown only while the project still waits for approval. */
export function ApproveProject({id, name, status, isFrozen, powers}: ApproveProjectProps) {
  const [isAsking, setIsAsking] = useState(false);
  if (!powers.canApprove || isFrozen || !APPROVABLE_STATUSES.includes(status)) return null;
  return (
    <>
      <Button size="small" variant="primary" leadingIcon={RiCheckLine} aria-label={`Approve ${name}`} onClick={() => setIsAsking(true)}>
        Approve
      </Button>
      {isAsking ? <ApproveDialog id={id} name={name} onClose={() => setIsAsking(false)} /> : null}
    </>
  );
}

function ApproveDialog({id, name, onClose}: {id: string; name: string; onClose: () => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [reference, setReference] = useState('');
  const approve = async () => {
    const res = await run(() => approveProjectNowAction({id, reference}));
    if (res.ok) onClose();
  };
  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="sm" isDismissable={!isPending}>
      <ModalHeader title="Approve this project?" description={`${name}. It goes on the public website at once.`} />
      <ModalBody className="flex flex-col gap-3">
        {error ? (
          <p role="alert" className="text-body-2-medium text-text-error-primary">
            {fieldError('reference') ?? error}
          </p>
        ) : null}
        <Input label="Approval order no. (optional)" value={reference} onChange={setReference} maxLength={160} autoFocus />
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" size="small" leadingIcon={RiCheckLine} isLoading={isPending} disabled={isPending} onClick={() => void approve()}>
            Approve
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}
