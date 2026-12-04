/** Active-filter chips; each chip links to the same view without that filter. Server-component safe. */
import {Token} from '@astryxdesign/core/Token';
import {HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';

export function FilterChips({chips, clearHref}: {chips: Array<{key: string; label: string; removeHref: string}>; clearHref: string}) {
  if (chips.length === 0) return null;
  return (
    <HStack gap={1} wrap="wrap" vAlign="center">
      <Text type="supporting" size="sm">
        Filtered by:
      </Text>
      {chips.map((c) => (
        <Token key={c.key} size="sm" color="teal" label={`${c.label}  ×`} href={c.removeHref} description={`Remove filter ${c.label}`} />
      ))}
      <Link href={clearHref} type="supporting">
        Clear all
      </Link>
    </HStack>
  );
}
