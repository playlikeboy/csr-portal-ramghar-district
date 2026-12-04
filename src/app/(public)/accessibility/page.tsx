import type {Metadata} from 'next';
import {Link} from '@astryxdesign/core/Link';
import {ProsePage} from '@/components/public/prose';

export const metadata: Metadata = {title: 'Accessibility statement'};

export default function AccessibilityPage() {
  return (
    <ProsePage
      title="Accessibility statement"
      crumb="Accessibility"
      description="We want everyone to be able to use this portal, including people using screen readers, keyboards or low-bandwidth connections."
      updated="December 2026"
      sections={[
        {
          heading: 'Standard',
          paragraphs: ['The portal aims to meet WCAG 2.1 level AA and the Guidelines for Indian Government Websites (GIGW).'],
        },
        {
          heading: 'What we have done',
          bullets: [
            {label: 'Keyboard access', description: 'Every control can be reached and operated from the keyboard, with visible focus.'},
            {label: 'Charts have tables', description: 'Every chart on the impact dashboard is paired with a data table, and all data can be downloaded.'},
            {label: 'Readable text', description: 'Text contrast meets AA, layouts reflow on small screens, and text can be enlarged to 200%.'},
            {label: 'Hindi support', description: 'Block and sector names are shown in Hindi alongside English; fonts include Devanagari.'},
            {label: 'Plain language', description: 'Figures carry definitions; jargon is explained where it is unavoidable.'},
          ],
        },
        {
          heading: 'Known limitations',
          paragraphs: ['The interactive map is a visual aid; the same information is available in the project directory list and block cards. Some uploaded PDF documents may not be fully accessible.'],
        },
        {
          heading: 'Report a problem',
          paragraphs: [
            <>
              If something is hard to use, <Link href="/contact?topic=ACCESSIBILITY">tell the District CSR Cell</Link> and describe the page and the problem.
            </>,
          ],
        },
      ]}
    />
  );
}
