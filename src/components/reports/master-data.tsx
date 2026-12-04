'use client';

import {useState} from 'react';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Selector} from '@astryxdesign/core/Selector';
import {Switch} from '@astryxdesign/core/Switch';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Text} from '@astryxdesign/core/Text';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {deleteAdminUnitAction, saveAdminUnitAction, saveDepartmentAction, saveSettingAction, setContactStatusAction} from '@/server/actions/admin';

/* ───────────── Department ───────────── */

export interface DepartmentValue {
  id?: string;
  name: string;
  shortName: string | null;
  officialCode: string | null;
  description: string | null;
  active: boolean;
}

export function DepartmentEditor({value, triggerLabel = 'Edit', triggerVariant = 'ghost'}: {value?: DepartmentValue; triggerLabel?: string; triggerVariant?: 'primary' | 'secondary' | 'ghost'}) {
  const [open, setOpen] = useState(false);
  const {run, isPending, error, fieldStatus} = useActionRunner();
  const [name, setName] = useState(value?.name ?? '');
  const [shortName, setShortName] = useState(value?.shortName ?? '');
  const [officialCode, setOfficialCode] = useState(value?.officialCode ?? '');
  const [description, setDescription] = useState(value?.description ?? '');
  const [active, setActive] = useState(value?.active ?? true);
  return (
    <>
      <Button size="sm" label={triggerLabel} variant={triggerVariant} onClick={() => setOpen(true)} />
      {open ? (
        <Dialog isOpen onOpenChange={setOpen} width={540} purpose="form" padding={5}>
          <VStack gap={4}>
            <DialogHeader title={value ? 'Edit department' : 'Add department'} onOpenChange={setOpen} />
            {error ? <Banner status="error" title={error} /> : null}
            <TextInput label="Department name" value={name} onChange={setName} isRequired status={fieldStatus('name')} />
            <HStack gap={3}>
              <TextInput label="Short name" value={shortName} onChange={setShortName} isOptional />
              <TextInput label="Official code" value={officialCode} onChange={setOfficialCode} isOptional status={fieldStatus('officialCode')} />
            </HStack>
            <TextArea label="Description" value={description} onChange={setDescription} rows={3} isOptional />
            <Switch label="Active (can submit proposals and be assigned users)" value={active} onChange={setActive} />
            <HStack gap={2} hAlign="end">
              <Button label="Cancel" variant="ghost" onClick={() => setOpen(false)} />
              <Button
                label="Save"
                variant="primary"
                isLoading={isPending}
                onClick={async () => {
                  const res = await run(() => saveDepartmentAction({id: value?.id ?? null, name, shortName, officialCode, description, active}));
                  if (res.ok) setOpen(false);
                }}
              />
            </HStack>
          </VStack>
        </Dialog>
      ) : null}
    </>
  );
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

export function UnitEditor({value, defaults, parents, triggerLabel = 'Edit', triggerVariant = 'ghost'}: {value?: UnitValue; defaults?: Partial<UnitValue>; parents: Array<{value: string; label: string}>; triggerLabel?: string; triggerVariant?: 'primary' | 'secondary' | 'ghost'}) {
  const init = {unitType: 'PANCHAYAT' as const, parentId: null, name: '', nameHi: null, officialCode: null, centroidLat: null, centroidLng: null, isVerified: false, source: null, ...defaults, ...value};
  const [open, setOpen] = useState(false);
  const {run, isPending, error, fieldStatus} = useActionRunner();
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
      <Button size="sm" label={triggerLabel} variant={triggerVariant} onClick={() => setOpen(true)} />
      {open ? (
        <Dialog isOpen onOpenChange={setOpen} width={560} purpose="form" padding={5}>
          <VStack gap={4}>
            <DialogHeader title={`${value ? 'Edit' : 'Add'} ${typeLabel.toLowerCase()}`} subtitle="Mark a record verified only when it matches an official source, and name that source." onOpenChange={setOpen} />
            {error ? <Banner status="error" title={error} /> : null}
            {init.unitType !== 'BLOCK' ? <Selector hasClear label={init.unitType === 'PANCHAYAT' ? 'Block' : 'Panchayat'} options={parents} value={parentId} onChange={setParentId} hasSearch isRequired /> : null}
            <HStack gap={3}>
              <TextInput label={`${typeLabel} name`} value={name} onChange={setName} isRequired status={fieldStatus('name')} />
              <TextInput label="Name in Hindi" value={nameHi} onChange={setNameHi} isOptional />
            </HStack>
            <TextInput label="Official code (LGD)" value={officialCode} onChange={setOfficialCode} isOptional />
            <HStack gap={3}>
              <NumberInput label="Centroid latitude" value={lat} onChange={setLat} hasClear min={23} max={24.5} isOptional status={fieldStatus('centroidLat')} />
              <NumberInput label="Centroid longitude" value={lng} onChange={setLng} hasClear min={84.8} max={86.3} isOptional status={fieldStatus('centroidLng')} />
            </HStack>
            <Switch label="Verified against an official source" value={isVerified} onChange={setIsVerified} />
            <TextInput label="Source" description="e.g. LGD directory, district census handbook, DC office letter no." value={source} onChange={setSource} isOptional={!isVerified} isRequired={isVerified} />
            <HStack gap={2} hAlign="end">
              <Button label="Cancel" variant="ghost" onClick={() => setOpen(false)} />
              <Button
                label="Save"
                variant="primary"
                isLoading={isPending}
                onClick={async () => {
                  const res = await run(() => saveAdminUnitAction({id: value?.id ?? null, unitType: init.unitType, parentId, name, nameHi, officialCode, centroidLat: lat ?? '', centroidLng: lng ?? '', isVerified, source}));
                  if (res.ok) setOpen(false);
                }}
              />
            </HStack>
          </VStack>
        </Dialog>
      ) : null}
    </>
  );
}

export function DeleteUnitButton({id, name}: {id: string; name: string}) {
  const {run, isPending} = useActionRunner();
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <HStack gap={1}>
      <Button size="sm" variant="destructive" label={`Delete ${name}`} isLoading={isPending} onClick={() => void run(() => deleteAdminUnitAction({id}))} />
      <Button size="sm" variant="ghost" label="Keep" onClick={() => setConfirm(false)} />
    </HStack>
  ) : (
    <Button size="sm" variant="ghost" label="Delete" onClick={() => setConfirm(true)} />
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
  return <Selector label="Status" isLabelHidden size="sm" width={150} options={CONTACT_STATUSES} value={status} isDisabled={isPending} onChange={(v) => v && v !== status && void run(() => setContactStatusAction({id, status: v}))} />;
}

/* ───────────── Settings ───────────── */

export function SettingEditor({settingKey, label, description, kind, value}: {settingKey: string; label: string; description: string; kind: 'number' | 'text' | 'longtext'; value: string | number | null}) {
  const {run, isPending, error} = useActionRunner();
  const [v, setV] = useState<string | number | null>(value);
  const changed = v !== value;
  return (
    <VStack gap={2}>
      {kind === 'number' ? (
        <NumberInput label={label} description={description} value={typeof v === 'number' ? v : v === null ? null : Number(v)} onChange={setV} isIntegerOnly width={200} />
      ) : kind === 'longtext' ? (
        <TextArea label={label} description={description} value={String(v ?? '')} onChange={setV} rows={3} />
      ) : (
        <TextInput label={label} description={description} value={String(v ?? '')} onChange={setV} />
      )}
      {error ? <Banner status="error" title={error} /> : null}
      <HStack>
        <Button size="sm" label="Save" variant={changed ? 'primary' : 'secondary'} isDisabled={!changed} isLoading={isPending} onClick={() => void run(() => saveSettingAction({key: settingKey, value: v}))} />
      </HStack>
    </VStack>
  );
}
