import {Center} from '@astryxdesign/core/Center';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/Stack';

export const metadata = {title: 'Access denied'};

export default function AccessDenied() {
  return (
    <Center axis="both" padding={6} minHeight="100dvh">
      <EmptyState
        headingLevel={1}
        title="You don’t have access to this page"
        description="Your role does not include this area. If you believe this is a mistake, contact the District CSR Cell."
        actions={
          <HStack gap={2}>
            <Button href="/workspace" variant="primary" label="Go to my workspace" />
            <Button href="/" label="Public portal" />
          </HStack>
        }
      />
    </Center>
  );
}
