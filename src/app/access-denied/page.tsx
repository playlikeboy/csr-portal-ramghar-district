import {Center} from '@astryxdesign/core/Center';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Button} from '@astryxdesign/core/Button';
import type {Metadata} from 'next';
import {HStack} from '@astryxdesign/core/Stack';
import {getT} from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {title: (await getT()).auth.denied.metaTitle};
}

export default async function AccessDenied() {
  const d = (await getT()).auth.denied;
  return (
    <Center axis="both" padding={6} minHeight="100dvh">
      <EmptyState
        headingLevel={1}
        title={d.title}
        description={d.text}
        actions={
          <HStack gap={2}>
            <Button href="/workspace" variant="primary" label={d.workspace} />
            <Button href="/" label={d.publicPortal} />
          </HStack>
        }
      />
    </Center>
  );
}
