'use client';

import {useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Selector} from '@astryxdesign/core/Selector';
import {Banner} from '@astryxdesign/core/Banner';
import {createIndicatorAction} from '@/server/actions/monitoring-review';
import {useActionRunner} from './use-action-runner';

const FREQUENCIES = [
  {value: 'MONTHLY', label: 'Monthly'},
  {value: 'QUARTERLY', label: 'Quarterly'},
  {value: 'HALF_YEARLY', label: 'Half-yearly'},
  {value: 'ANNUAL', label: 'Annual'},
];

/** Define a new impact indicator. Every indicator must state its definition, unit and methodology. */
export function NewIndicatorButton({projects}: {projects: Array<{id: string; label: string}>}) {
  const [isOpen, setIsOpen] = useState(false);
  const {run, isPending, error, fieldStatus} = useActionRunner();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [definition, setDefinition] = useState('');
  const [unit, setUnit] = useState('');
  const [baseline, setBaseline] = useState<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [methodology, setMethodology] = useState('');
  const [frequency, setFrequency] = useState('QUARTERLY');
  const [disaggregation, setDisaggregation] = useState('');
  const [source, setSource] = useState('');

  const reset = () => {
    setIsOpen(false);
    setName('');
    setDefinition('');
    setUnit('');
    setBaseline(null);
    setTarget(null);
    setMethodology('');
    setDisaggregation('');
    setSource('');
  };

  return (
    <>
      <Button label="Define indicator" variant="primary" onClick={() => setIsOpen(true)} />
      {isOpen ? (
        <Dialog isOpen onOpenChange={(o) => (o ? undefined : reset())} width={640} purpose="form" padding={5}>
          <VStack gap={4}>
            <DialogHeader title="Define an impact indicator" subtitle="Numbers are only meaningful with a definition, a unit and a measurement method." onOpenChange={(o) => (o ? undefined : reset())} />
            {error ? <Banner status="error" title={error} /> : null}
            <Selector label="Project" options={projects.map((p) => ({value: p.id, label: p.label}))} value={projectId ?? undefined} onChange={setProjectId} hasSearch isRequired status={fieldStatus('projectId')} />
            <TextInput label="Indicator name" value={name} onChange={setName} isRequired placeholder="e.g. Households with a functional tap" status={fieldStatus('name')} />
            <TextArea label="Definition" value={definition} onChange={setDefinition} rows={2} isRequired description="Exactly what is counted, and what is not." status={fieldStatus('definition')} />
            <HStack gap={3} wrap="wrap">
              <TextInput label="Unit" value={unit} onChange={setUnit} isRequired placeholder="households" width={180} status={fieldStatus('unit')} />
              <NumberInput label="Baseline" value={baseline} onChange={setBaseline} min={0} isOptional width={140} />
              <NumberInput label="Target" value={target} onChange={setTarget} min={0} isOptional width={140} />
              <Selector label="Reporting frequency" options={FREQUENCIES} value={frequency} onChange={(v) => v && setFrequency(v)} width={180} />
            </HStack>
            <TextArea label="Methodology" value={methodology} onChange={setMethodology} rows={2} isRequired description="How the value is measured and verified (registers, surveys, sample checks)." status={fieldStatus('methodology')} />
            <HStack gap={3} wrap="wrap">
              <TextInput label="Disaggregation" value={disaggregation} onChange={setDisaggregation} isOptional placeholder="gender, social group, age" width={280} />
              <TextInput label="Source of evidence" value={source} onChange={setSource} isOptional placeholder="Agency report; department verification" width={280} />
            </HStack>
            <HStack gap={2} hAlign="end">
              <Button label="Cancel" variant="ghost" onClick={reset} />
              <Button
                label="Save indicator"
                variant="primary"
                isLoading={isPending}
                onClick={async () => {
                  const res = await run(() => createIndicatorAction({projectId: projectId ?? '', name, definition, unit, baseline, target, methodology, frequency: frequency as 'QUARTERLY', disaggregation, source}));
                  if (res.ok) reset();
                }}
              />
            </HStack>
          </VStack>
        </Dialog>
      ) : null}
    </>
  );
}
