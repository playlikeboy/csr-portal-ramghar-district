import type {ReactNode} from 'react';
import {PartnerLayout} from '@/components/partner-workspace/partner-layout';

export default function CorporateLayout({children}: {children: ReactNode}) {
  return <PartnerLayout workspace="corporate">{children}</PartnerLayout>;
}
