'use client';

import {useState} from 'react';
import {RecordActions} from '@/components/admin/record-actions';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {NumberField} from '@/components/base/number-field/number-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Switch} from '@/components/base/switch/switch';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner} from '@/components/ui/common';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {deleteAdminUnitAction, deleteContactMessageAction, deleteDepartmentAction, saveAdminUnitAction, saveDepartmentAction, saveSettingAction, setContactStatusAction} from '@/server/actions/admin';

/* ───────────── Department ───────────── */

export interface DepartmentValue {
  id?: string;
  name: string;
  shortName: string | null;
  officialCode: string | null;
  description: string | null;
  active: boolean;
}

export function DepartmentEditor({
  value,
  triggerLabel = 'Edit',
  triggerVariant = 'ghost',
}: {
  value?: DepartmentValue;
  triggerLabel?: string;
  triggerVariant?: 'primary' | 'secondary' | 'ghost';
}) {
  const [open, setOpen] = useState(false);
  const {run, isPending, error, fieldError} = useActionRunner();
  const [name, setName] = useState(value?.name ?? '');
  const [shortName, setShortName] = useState(value?.shortName ?? '');
  const [officialCode, setOfficialCode] = useState(value?.officialCode ?? '');
  const [description, setDescription] = useState(value?.description ?? '');
  const [active, setActive] = useState(value?.active ?? true);

  return (
    <>
      <Button size="small" variant={triggerVariant} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <Modal isOpen={open} onOpenChange={setOpen} size="md">
        <ModalHeader title={value ? 'Edit department' : 'Add department'} />
        <ModalBody>
          <div className="flex flex-col gap-4">
            {error ? <AlertBanner status="error" title={error} /> : null}
            <Input
              label="Department name"
              value={name}
              onChange={setName}
              isRequired
              isInvalid={Boolean(fieldError('name'))}
              errorMessage={fieldError('name')}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Short name" value={shortName} onChange={setShortName} />
              <Input
                label="Official code"
                value={officialCode}
                onChange={setOfficialCode}
                isInvalid={Boolean(fieldError('officialCode'))}
                errorMessage={fieldError('officialCode')}
              />
            </div>
            <Textarea label="Description" value={description} onChange={setDescription} rows={3} />
            <Switch isSelected={active} onChange={setActive}>
              Active (can submit proposals and be assigned users)
            </Switch>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            isLoading={isPending}
            onClick={async () => {
              const res = await run(() => saveDepartmentAction({id: value?.id ?? null, name, shortName, officialCode, description, active}));
              if (res.ok) setOpen(false);
            }}
          >
            Save
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}

export function DeleteDepartmentButton({id, name}: {id: string; name: string}) {
  return <RecordActions noun="department" name={name} isCompact onDelete={(reason) => deleteDepartmentAction({id, reason})} deleteNote="This cannot be undone." />;
}

/* ───────────── Administrative unit ───────────── */

export interface UnitValue {
  id?: string;
  unitType: 'BLOCK' | 'PANCHAYAT' | 'VILLAGE';
  parentId: string | null;
  name: string;
  nameHi: string | null;
  officialCode: string | null;
  centroidLat: number | null;
  centroidLng: number | null;
  isVerified: boolean;
  source: string | null;
}

export function UnitEditor({
  value,
  defaults,
  parents,
  triggerLabel = 'Edit',
  triggerVariant = 'ghost',
}: {
  value?: UnitValue;
  defaults?: Partial<UnitValue>;
  parents: Array<{value: string; label: string}>;
  triggerLabel?: string;
  triggerVariant?: 'primary' | 'secondary' | 'ghost';
}) {
  const init = {
    unitType: 'PANCHAYAT' as const,
    parentId: null,
    name: '',
    nameHi: null,
    officialCode: null,
    centroidLat: null,
    centroidLng: null,
    isVerified: false,
    source: null,
    ...defaults,
    ...value,
  };
  const [open, setOpen] = useState(false);
  const {run, isPending, error, fieldError} = useActionRunner();
  const [name, setName] = useState(init.name);
  const [nameHi, setNameHi] = useState(init.nameHi ?? '');
  const [officialCode, setOfficialCode] = useState(init.officialCode ?? '');
  const [parentId, setParentId] = useState<string | null>(init.parentId);
  const [lat, setLat] = useState<number | null>(init.centroidLat);
  const [lng, setLng] = useState<number | null>(init.centroidLng);
  const [isVerified, setIsVerified] = useState(init.isVerified);
  const [source, setSource] = useState(init.source ?? '');
  const typeLabel = init.unitType.charAt(0) + init.unitType.slice(1).toLowerCase();

  return (
    <>
      <Button size="small" variant={triggerVariant} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <Modal isOpen={open} onOpenChange={setOpen} size="md">
        <ModalHeader
          title={`${value ? 'Edit' : 'Add'} ${typeLabel.toLowerCase()}`}
          description="Mark a record verified only when it matches an official source, and name that source."
        />
        <ModalBody>
          <div className="flex flex-col gap-4">
            {error ? <AlertBanner status="error" title={error} /> : null}
            {init.unitType !== 'BLOCK' ? (
              <Select
                label={init.unitType === 'PANCHAYAT' ? 'Block' : 'Panchayat'}
                placeholder="Select parent"
                selectedKey={parentId ?? undefined}
                onSelectionChange={(k) => setParentId(k ? String(k) : null)}
                isRequired
              >
                {parents.map((p) => (
                  <SelectItem key={p.value} id={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </Select>
            ) : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label={`${typeLabel} name`}
                value={name}
                onChange={setName}
                isRequired
                isInvalid={Boolean(fieldError('name'))}
                errorMessage={fieldError('name')}
              />
              <Input label="Name in Hindi" value={nameHi} onChange={setNameHi} />
            </div>
            <Input label="Official code (LGD)" value={officialCode} onChange={setOfficialCode} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <NumberField
                label="Centroid latitude"
                value={lat ?? NaN}
                onChange={(n) => setLat(Number.isFinite(n) ? n : null)}
                minValue={23}
                maxValue={24.5}
                step={0.0001}
                isInvalid={Boolean(fieldError('centroidLat'))}
                hint={fieldError('centroidLat')}
              />
              <NumberField
                label="Centroid longitude"
                value={lng ?? NaN}
                onChange={(n) => setLng(Number.isFinite(n) ? n : null)}
                minValue={84.8}
                maxValue={86.3}
                step={0.0001}
                isInvalid={Boolean(fieldError('centroidLng'))}
                hint={fieldError('centroidLng')}
              />
            </div>
            <Switch isSelected={isVerified} onChange={setIsVerified}>
              Verified against an official source
            </Switch>
            <Input
              label="Source"
              hint="e.g. LGD directory, district census handbook, DC office letter no."
              value={source}
              onChange={setSource}
              isRequired={isVerified}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            isLoading={isPending}
            onClick={async () => {
              const res = await run(() =>
                saveAdminUnitAction({
                  id: value?.id ?? null,
                  unitType: init.unitType,
                  parentId,
                  name,
                  nameHi,
                  officialCode,
                  centroidLat: lat ?? '',
                  centroidLng: lng ?? '',
                  isVerified,
                  source,
                }),
              );
              if (res.ok) setOpen(false);
            }}
          >
            Save
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}

export function DeleteUnitButton({id, name}: {id: string; name: string}) {
  const {run, isPending} = useActionRunner();
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <div className="flex items-center gap-1.5">
      <Button size="small" variant="danger" isLoading={isPending} onClick={() => void run(() => deleteAdminUnitAction({id}))}>
        Delete {name}
      </Button>
      <Button size="small" variant="ghost" onClick={() => setConfirm(false)}>
        Keep
      </Button>
    </div>
  ) : (
    <Button size="small" variant="ghost" onClick={() => setConfirm(true)}>
      Delete
    </Button>
  );
}

/* ───────────── Contact inbox ───────────── */

const CONTACT_STATUSES = [
  {value: 'NEW', label: 'New'},
  {value: 'IN_PROGRESS', label: 'In progress'},
  {value: 'RESOLVED', label: 'Resolved'},
  {value: 'SPAM', label: 'Spam'},
];

export function ContactStatusSelect({id, status}: {id: string; status: string}) {
  const {run, isPending} = useActionRunner();
  return (
    <div className="w-36 sm:w-40">
      <Select
        aria-label="Contact status"
        size="sm"
        selectedKey={status}
        isDisabled={isPending}
        onSelectionChange={(k) => {
          const v = k ? String(k) : '';
          if (v && v !== status) void run(() => setContactStatusAction({id, status: v}));
        }}
      >
        {CONTACT_STATUSES.map((s) => (
          <SelectItem key={s.value} id={s.value}>
            {s.label}
          </SelectItem>
        ))}
      </Select>
    </div>
  );
}

export function DeleteMessageButton({id, name}: {id: string; name: string}) {
  return <RecordActions noun="message" name={name} isCompact onDelete={(reason) => deleteContactMessageAction({id, reason})} deleteNote="The message cannot be recovered." />;
}

/* ───────────── Settings ───────────── */

export function SettingEditor({
  settingKey,
  label,
  description,
  kind,
  value,
}: {
  settingKey: string;
  label: string;
  description: string;
  kind: 'number' | 'text' | 'longtext';
  value: string | number | null;
}) {
  const {run, isPending, error} = useActionRunner();
  const [v, setV] = useState<string | number | null>(value);
  const changed = v !== value;

  return (
    <div className="flex flex-col gap-3">
      {kind === 'number' ? (
        <div className="max-w-xs">
          <NumberField
            label={label}
            hint={description}
            value={typeof v === 'number' ? v : v === null ? NaN : Number(v)}
            onChange={(n) => setV(Number.isFinite(n) ? n : null)}
          />
        </div>
      ) : kind === 'longtext' ? (
        <Textarea label={label} hint={description} value={String(v ?? '')} onChange={setV} rows={3} />
      ) : (
        <Input label={label} hint={description} value={String(v ?? '')} onChange={setV} />
      )}
      {error ? <AlertBanner status="error" title={error} /> : null}
      <div>
        <Button
          size="small"
          variant={changed ? 'primary' : 'secondary'}
          isDisabled={!changed}
          isLoading={isPending}
          onClick={() => void run(() => saveSettingAction({key: settingKey, value: v}))}
        >
          Save
        </Button>
      </div>
    </div>
  );
}
