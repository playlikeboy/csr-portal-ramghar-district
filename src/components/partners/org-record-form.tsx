'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiAddLine, RiSaveLine} from '@remixicon/react';
import {RecordActions} from '@/components/admin/record-actions';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {MultiSelect} from '@/components/ui/multi-select';
import {SECTOR_META} from '@/lib/format';
import {ORG_TEXT_FIELDS, ORG_TYPE_LABEL, ORG_TYPES_BY_KIND, type EditableOrganization, type OrgTextField} from '@/lib/org-types';
import {deleteOrganizationAction, saveOrganizationAction} from '@/server/actions/organizations';

type Kind = keyof typeof ORG_TYPES_BY_KIND;
type SaveInput = Parameters<typeof saveOrganizationAction>[0];

const NOUN: Record<Kind, string> = {CORPORATE: 'company', IMPLEMENTING_AGENCY: 'agency'};
const SECTOR_OPTIONS = Object.entries(SECTOR_META).map(([value, m]) => ({value, label: m.label}));

const DETAIL_FIELDS: readonly string[] = ['displayName', 'cin', 'crn', 'registrationReference', 'pan', 'registeredAddress', 'website', 'yearEstablished', 'annualCsrProgramme', 'experienceSummary', 'pastProjects'];

function OrganizationForm({kind, org, blocks, onClose, onSaved}: {kind: Kind; org: EditableOrganization | null; blocks: string[]; onClose: () => void; onSaved?: (id: string) => void}) {
  const {run, isPending, error, fieldErrors, fieldError} = useActionRunner();
  const [texts, setTexts] = useState(() => Object.fromEntries(ORG_TEXT_FIELDS.map((k) => [k, org?.[k] ?? ''])) as Record<OrgTextField, string>);
  const [organizationType, setOrganizationType] = useState<SaveInput['organizationType']>(org?.organizationType ?? ORG_TYPES_BY_KIND[kind][0]);
  const [year, setYear] = useState(org?.yearEstablished ? String(org.yearEstablished) : '');
  const [sectors, setSectors] = useState(org?.sectorsOfInterest ?? []);
  const [blockPreferences, setBlockPreferences] = useState(org?.blockPreferences ?? []);
  const [isVerified, setIsVerified] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const isCorporate = kind === 'CORPORATE';
  // An error inside the closed part would be invisible.
  const isDetailsOpen = showDetails || DETAIL_FIELDS.some((k) => fieldErrors[k]);

  const field = (key: OrgTextField) => ({
    value: texts[key],
    onChange: (value: string) => setTexts((t) => ({...t, [key]: value})),
    isInvalid: Boolean(fieldError(key)),
  });
  const input = (key: OrgTextField) => ({...field(key), errorMessage: fieldError(key)});

  const save = async () => {
    const res = await run(() =>
      saveOrganizationAction({
        ...texts,
        id: org?.id ?? null,
        kind,
        organizationType,
        yearEstablished: year,
        sectorsOfInterest: sectors as SaveInput['sectorsOfInterest'],
        blockPreferences,
        isVerified: org ? false : isVerified,
        loadedAt: org ? new Date(org.updatedAt).toISOString() : null,
      }),
    );
    if (!res.ok) return;
    onClose();
    onSaved?.(res.data.id);
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="lg" isDismissable={false}>
      <ModalHeader title={org ? `Edit ${org.legalName}` : `Add ${isCorporate ? 'a company' : 'an agency'}`} />
      <ModalBody className="flex flex-col gap-4">
        {error ? (
          <p role="alert" className="text-body-2-medium text-text-error-primary">
            {error}
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label={isCorporate ? 'Company name' : 'Agency name'} isRequired autoFocus maxLength={300} {...input('legalName')} />
          <Select label="Type" isRequired selectedKey={organizationType} onSelectionChange={(k) => k && setOrganizationType(k as SaveInput['organizationType'])}>
            {ORG_TYPES_BY_KIND[kind].map((t) => (
              <SelectItem key={t} id={t}>
                {ORG_TYPE_LABEL[t]}
              </SelectItem>
            ))}
          </Select>
          <Input label="Contact person" maxLength={200} {...input('csrContactName')} />
          <Input label="Contact phone" type="tel" maxLength={30} {...input('csrContactPhone')} />
          <Input label="Contact email" type="email" maxLength={200} {...input('csrContactEmail')} />
          <MultiSelect label="Sectors" options={SECTOR_OPTIONS} value={sectors} onChange={setSectors} />
        </div>

        <details open={isDetailsOpen} onToggle={(e) => setShowDetails(e.currentTarget.open)} className="border-t border-separator-border pt-3">
          <summary className="cursor-pointer text-body-2-medium text-text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring">More details</summary>
          <div className="grid grid-cols-1 gap-3 pt-3 sm:grid-cols-2">
            <Input label="Public name" hint="If different from the full name." maxLength={200} {...input('displayName')} />
            <Input label="Website" type="url" placeholder="https://" maxLength={300} {...input('website')} />
            {isCorporate ? <Input label="CIN" maxLength={30} {...input('cin')} /> : <Input label="CSR-1 number (CRN)" maxLength={30} {...input('crn')} />}
            <Input label={isCorporate ? 'Other registration number' : 'Society / trust registration'} maxLength={200} {...input('registrationReference')} />
            <Input label="PAN" maxLength={12} {...input('pan')} />
            <Input label="Year established" inputMode="numeric" maxLength={4} value={year} onChange={setYear} isInvalid={Boolean(fieldError('yearEstablished'))} errorMessage={fieldError('yearEstablished')} />
            <MultiSelect label="Preferred blocks" options={blocks.map((b) => ({value: b, label: b}))} value={blockPreferences} onChange={setBlockPreferences} />
            <Textarea className="sm:col-span-2" label="Address" rows={2} maxLength={1000} hint={fieldError('registeredAddress')} {...field('registeredAddress')} />
            {isCorporate ? (
              <Textarea className="sm:col-span-2" label="Yearly CSR programme" rows={3} maxLength={3000} hint={fieldError('annualCsrProgramme')} {...field('annualCsrProgramme')} />
            ) : (
              <>
                <Textarea className="sm:col-span-2" label="Experience" rows={3} maxLength={3000} hint={fieldError('experienceSummary')} {...field('experienceSummary')} />
                <Textarea className="sm:col-span-2" label="Past projects" rows={3} maxLength={5000} hint={fieldError('pastProjects')} {...field('pastProjects')} />
              </>
            )}
          </div>
        </details>

        {org ? null : (
          <Checkbox isSelected={isVerified} onChange={setIsVerified}>
            Checked by our office, mark as verified
          </Checkbox>
        )}
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" size="small" leadingIcon={RiSaveLine} isLoading={isPending} disabled={isPending || !texts.legalName.trim()} onClick={() => void save()}>
            {org ? 'Save' : `Add ${NOUN[kind]}`}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}

const listPath = (kind: Kind) => (kind === 'CORPORATE' ? '/admin/corporates' : '/admin/implementing-agencies');

export function AddOrganizationButton({kind, blocks}: {kind: Kind; blocks: string[]}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="primary" size="small" leadingIcon={RiAddLine} onClick={() => setIsOpen(true)}>
        {`Add ${NOUN[kind]}`}
      </Button>
      {isOpen ? <OrganizationForm kind={kind} org={null} blocks={blocks} onClose={() => setIsOpen(false)} onSaved={(id) => router.push(`${listPath(kind)}/${id}`)} /> : null}
    </>
  );
}

/** Edit and delete for one company or agency, in a table row or at the top of its own page. */
export function OrganizationActions({kind, org, blocks, isCompact = false}: {kind: Kind; org: EditableOrganization; blocks: string[]; isCompact?: boolean}) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  return (
    <>
      <RecordActions
        noun={NOUN[kind]}
        name={org.legalName}
        isCompact={isCompact}
        onEdit={() => setIsEditing(true)}
        onDelete={(reason) => deleteOrganizationAction({organizationId: org.id, reason})}
        onDeleted={isCompact ? undefined : () => router.replace(listPath(kind))}
        deleteNote="It leaves every list and its logins stop working. Past records keep the name."
      />
      {isEditing ? <OrganizationForm kind={kind} org={org} blocks={blocks} onClose={() => setIsEditing(false)} /> : null}
    </>
  );
}
