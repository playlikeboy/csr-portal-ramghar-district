import type {ReactNode} from 'react';
import {PartnerLayout} from '@/components/partner-workspace/partner-layout';

export default function AgencyLayout({children}: {children: ReactNode}) {
  return <PartnerLayout workspace="agency">{children}</PartnerLayout>;
}
