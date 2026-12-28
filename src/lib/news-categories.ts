/**
 * Labels and colours of the news categories. Kept outside the news board because server pages read them too,
 * and values exported from a 'use client' file are undefined on the server.
 */
export const NEWS_CATEGORY_META: Record<
  string,
  {en: string; hi: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'accent'}
> = {
  ALL: {en: 'All Updates', hi: 'सभी अपडेट', tone: 'neutral'},
  ANNOUNCEMENT: {en: 'Announcement', hi: 'घोषणा', tone: 'accent'},
  UPDATE: {en: 'Update', hi: 'अपडेट', tone: 'success'},
  CIRCULAR: {en: 'Circular', hi: 'परिपत्र', tone: 'info'},
  NOTICE: {en: 'Notice', hi: 'सूचना', tone: 'warning'},
  EVENT: {en: 'Event', hi: 'कार्यक्रम', tone: 'accent'},
  PRESS_RELEASE: {en: 'Press Release', hi: 'प्रेस विज्ञप्ति', tone: 'info'},
};
