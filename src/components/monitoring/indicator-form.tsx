'use client';

import {useState} from 'react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {NumberField} from '@/components/base/number-field/number-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner} from '@/components/ui/common';
import {createIndicatorAction, editIndicatorAction} from '@/server/actions/monitoring-review';
import {useActionRunner} from './use-action-runner';

const FREQUENCIES = [
  {value: 'MONTHLY', label: 'Monthly'},
  {value: 'QUARTERLY', label: 'Quarterly'},
  {value: 'HALF_YEARLY', label: 'Half-yearly'},
  {value: 'ANNUAL', label: 'Annual'},
];

/** What the form edits on an indicator that is already in the list. */
export interface EditableIndicator {
  id: string;
  name: string;
  definition: string;
  unit: string;
  baseline: string | null;
  target: string | null;
  methodology: string;
  frequency: string;
  disaggregation: string | null;
  source: string | null;
  updatedAt: Date;
}

const toNumber = (v: string | null | undefined) => (v === null || v === undefined ? undefined : Number(v));

export function IndicatorForm({indicator, projects = [], onClose}: {indicator: EditableIndicator | null; projects?: Array<{id: string; label: string}>; onClose: () => void}) {
  const {run, isPending, error, fieldErrors} = useActionRunner();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [name, setName] = useState(indicator?.name ?? '');
  const [definition, setDefinition] = useState(indicator?.definition ?? '');
  const [unit, setUnit] = useState(indicator?.unit ?? '');
  const [baseline, setBaseline] = useState(toNumber(indicator?.baseline));
  const [target, setTarget] = useState(toNumber(indicator?.target));
  const [methodology, setMethodology] = useState(indicator?.methodology ?? '');
  const [frequency, setFrequency] = useState(indicator?.frequency ?? 'QUARTERLY');
  const [disaggregation, setDisaggregation] = useState(indicator?.disaggregation ?? '');
  const [source, setSource] = useState(indicator?.source ?? '');

  const save = async () => {
    const terms = {name, definition, unit, baseline: baseline ?? null, target: target ?? null, methodology, frequency: frequency as 'QUARTERLY', disaggregation, source};
    const res = indicator
      ? await run(() => editIndicatorAction({...terms, indicatorId: indicator.id, loadedAt: new Date(indicator.updatedAt).toISOString()}))
      : await run(() => createIndicatorAction({...terms, projectId: projectId ?? ''}));
    if (res.ok) onClose();
  };

  return (
    <Modal size="lg" isOpen onOpenChange={(o) => (!o ? onClose() : undefined)}>
      <ModalHeader
        title={indicator ? 'Edit indicator' : 'Add an impact indicator'}
        description={indicator?.name}
      />
      <ModalBody className="flex flex-col gap-4">
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        {indicator ? null : (
          <>
            <Select label="Project" selectedKey={projectId ?? undefined} onSelectionChange={(k) => setProjectId(k ? String(k) : null)} isRequired>
              {projects.map((p) => (
                <SelectItem key={p.id} id={p.id}>
                  {p.label}
                </SelectItem>
              ))}
            </Select>
            {fieldErrors.projectId ? <p className="text-caption-1-regular text-text-error-primary">{fieldErrors.projectId}</p> : null}
          </>
        )}
        <Input
          label="Indicator name"
          value={name}
          onChange={setName}
          isRequired
          placeholder="e.g. Households with a functional tap"
          isInvalid={Boolean(fieldErrors.name)}
          errorMessage={fieldErrors.name}
        />
        <Textarea
          label="Definition"
          value={definition}
          onChange={setDefinition}
          rows={2}
          isRequired
          hint={fieldErrors.definition ?? 'Exactly what is counted, and what is not.'}
          isInvalid={Boolean(fieldErrors.definition)}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Unit"
            value={unit}
            onChange={setUnit}
            isRequired
            placeholder="households"
            isInvalid={Boolean(fieldErrors.unit)}
            errorMessage={fieldErrors.unit}
          />
          <NumberField label="Baseline" value={baseline} onChange={(v) => setBaseline(Number.isFinite(v) ? v : undefined)} minValue={0} />
          <NumberField label="Target" value={target} onChange={(v) => setTarget(Number.isFinite(v) ? v : undefined)} minValue={0} />
          <Select label="Reporting frequency" selectedKey={frequency} onSelectionChange={(k) => k && setFrequency(String(k))}>
            {FREQUENCIES.map((f) => (
              <SelectItem key={f.value} id={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </Select>
        </div>
        <Textarea
          label="Methodology"
          value={methodology}
          onChange={setMethodology}
          rows={2}
          isRequired
          hint={fieldErrors.methodology ?? 'How the value is measured and verified (registers, surveys, sample checks).'}
          isInvalid={Boolean(fieldErrors.methodology)}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="Disaggregation" value={disaggregation} onChange={setDisaggregation} placeholder="gender, social group, age" />
          <Input label="Source of evidence" value={source} onChange={setSource} placeholder="Agency report; department verification" />
        </div>
      </ModalBody>
      <ModalFooter>
        <Button variant="ghost" size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          size="small"
          disabled={isPending}
          onClick={() => void save()}
        >
          {isPending ? 'Saving…' : 'Save indicator'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

export function NewIndicatorButton({projects}: {projects: Array<{id: string; label: string}>}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="primary" size="small" onClick={() => setIsOpen(true)}>
        Add indicator
      </Button>
      {isOpen ? <IndicatorForm indicator={null} projects={projects} onClose={() => setIsOpen(false)} /> : null}
    </>
  );
}
