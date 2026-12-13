'use client';

import type {ComponentType} from 'react';
import {
  RiAddCircleLine,
  RiAwardLine,
  RiBankLine,
  RiBarChart2Line,
  RiBookmarkLine,
  RiBuilding2Line,
  RiCheckDoubleLine,
  RiCurrencyLine,
  RiDashboardLine,
  RiFileChartLine,
  RiFolder3Line,
  RiGovernmentLine,
  RiGroupLine,
  RiHandHeartLine,
  RiHistoryLine,
  RiHomeLine,
  RiInboxLine,
  RiMapPin2Line,
  RiNotification3Line,
  RiQuestionLine,
  RiSettings4Line,
  RiShakeHandsLine,
  RiUser3Line,
} from '@remixicon/react';
import type {NavIconKey} from '@/lib/nav';

export type RemixIcon = ComponentType<{className?: string; 'aria-hidden'?: boolean | 'true' | 'false'}>;

export const NAV_ICONS: Record<NavIconKey, RemixIcon> = {
  dashboard: RiDashboardLine,
  projects: RiFolder3Line,
  review: RiCheckDoubleLine,
  add: RiAddCircleLine,
  org: RiBuilding2Line,
  corporate: RiBankLine,
  agency: RiGroupLine,
  interest: RiHandHeartLine,
  partnership: RiShakeHandsLine,
  monitoring: RiBarChart2Line,
  finance: RiCurrencyLine,
  impact: RiAwardLine,
  reports: RiFileChartLine,
  users: RiUser3Line,
  departments: RiGovernmentLine,
  map: RiMapPin2Line,
  audit: RiHistoryLine,
  settings: RiSettings4Line,
  documents: RiFolder3Line,
  profile: RiUser3Line,
  bookmark: RiBookmarkLine,
  inbox: RiInboxLine,
  guide: RiQuestionLine,
  home: RiHomeLine,
  bell: RiNotification3Line,
};
