'use client';

import {Table, type TableColumn} from '@astryxdesign/core/Table';
import {VStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Code} from '@astryxdesign/core/Code';
import {Button} from '@astryxdesign/core/Button';
import {DEMO_LOGINS, type DemoLogin} from './pitch-content';

/** Demo accounts for the /pitch page. Client component because Table cells are render functions. */
const LOGIN_COLUMNS: TableColumn<DemoLogin>[] = [
  {
    key: 'role',
    header: 'Role',
    width: {type: 'proportional', value: 2, minWidth: 140},
    renderCell: (r: DemoLogin) => <Text weight="semibold">{r.role}</Text>,
  },
  {
    key: 'emails',
    header: 'Email',
    width: {type: 'proportional', value: 3, minWidth: 230},
    renderCell: (r: DemoLogin) =>
      r.emails.length ? (
        <VStack gap={0.5}>
          {r.emails.map((e) => (
            <Code key={e}>{e}</Code>
          ))}
        </VStack>
      ) : (
        <Text color="secondary">No login needed</Text>
      ),
  },
  {
    key: 'can',
    header: 'What this role can do',
    width: {type: 'proportional', value: 3, minWidth: 200},
    renderCell: (r: DemoLogin) => <Text type="supporting">{r.can}</Text>,
  },
  {
    key: 'action',
    header: '',
    width: {type: 'proportional', value: 1, minWidth: 100},
    renderCell: (r: DemoLogin) =>
      r.emails.length ? <Button href="/login" label="Sign in" size="sm" variant="primary" /> : <Button href="/" label="Visit" size="sm" />,
  },
];

export function DemoLoginsTable() {
  return <Table data={DEMO_LOGINS} columns={LOGIN_COLUMNS} idKey="id" verticalAlign="top" />;
}
