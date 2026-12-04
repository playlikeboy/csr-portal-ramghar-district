import type {ReactNode} from 'react';
import {Center} from '@astryxdesign/core/Center';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {BrandMark} from '@/components/shell/brand-mark';

/** Centered frame for register / password pages, with the brand and a way back home. */
export function AuthFrame({children, maxWidth = 560}: {children: ReactNode; maxWidth?: number}) {
  return (
    <Center axis="both" padding={6} minHeight="100dvh">
      <VStack gap={5} maxWidth={maxWidth} width="100%">
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <Link href="/" type="inherit">
            <HStack gap={2} vAlign="center">
              <BrandMark size={32} />
              <Text weight="bold">Ramgarh CSR Connect</Text>
            </HStack>
          </Link>
          <Link href="/login">Sign in</Link>
        </HStack>
        {children}
      </VStack>
    </Center>
  );
}
