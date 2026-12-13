'use client';

import {useState} from 'react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {NumberField} from '@/components/base/number-field/number-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner} from '@/components/ui/common';
import {createIndicatorAction} from '@/server/actions/monitoring-review';
import {useActionRunner} from './use-action-runner';

const FREQUENCIES = [
  {value: 'MONTHLY', label: 'Monthly'},
  {value: 'QUARTERLY', label: 'Quarterly'},
  {value: 'HALF_YEARLY', label: 'Half-yearly'},
  {value: 'ANNUAL', label: 'Annual'},
];

export function NewIndicatorButton({projects}: {projects: Array<{id: string; label: string}>}) {
  const [isOpen, setIsOpen] = useState(false);
  const {run, isPending, error, fieldErrors} = useActionRunner();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [definition, setDefinition] = useState('');
  const [unit, setUnit] = useState('');
  const [baseline, setBaseline] = useState<number | undefined>(undefined);
  const [target, setTarget] = useState<number | undefined>(undefined);
  const [methodology, setMethodology] = useState('');
  const [frequency, setFrequency] = useState('QUARTERLY');
  const [disaggregation, setDisaggregation] = useState('');
  const [source, setSource] = useState('');

  const reset = () => {
    setIsOpen(false);
    setName('');
    setDefinition('');
    setUnit('');
    setBaseline(undefined);
    setTarget(undefined);
    setMethodology('');
    setDisaggregation('');
    setSource('');
  };

  return (
    <>
      <Button variant="primary" size="small" onClick={() => setIsOpen(true)}>
        Define indicator
      </Button>
      <Modal size="lg" isOpen={isOpen} onOpenChange={(o) => (!o ? reset() : undefined)}>
        <ModalHeader
          title="Define an impact indicator"
          description="Numbers are only meaningful with a definition, a unit and a measurement method."
        />
        <ModalBody className="flex flex-col gap-4">
          {error ? <AlertBanner tone="danger" title={error} /> : null}
          <Select label="Project" selectedKey={projectId ?? undefined} onSelectionChange={(k) => setProjectId(k ? String(k) : null)} isRequired>
            {projects.map((p) => (
              <SelectItem key={p.id} id={p.id}>
                {p.label}
              </SelectItem>
            ))}
          </Select>
          {fieldErrors.projectId ? <p className="text-caption-1-regular text-text-error-primary">{fieldErrors.projectId}</p> : null}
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
          <Button variant="ghost" size="small" onClick={reset}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="small"
            disabled={isPending}
            onClick={async () => {
              const res = await run(() =>
                createIndicatorAction({
                  projectId: projectId ?? '',
                  name,
                  definition,
                  unit,
                  baseline: baseline ?? null,
                  target: target ?? null,
                  methodology,
                  frequency: frequency as 'QUARTERLY',
                  disaggregation,
                  source,
                }),
              );
              if (res.ok) reset();
            }}
          >
            {isPending ? 'Saving…' : 'Save indicator'}
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
