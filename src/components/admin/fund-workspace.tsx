'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {VStack,HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Selector} from '@astryxdesign/core/Selector';
import {Banner} from '@astryxdesign/core/Banner';
import {Table,TableHeader,TableBody,TableRow,TableCell,TableHeaderCell} from '@astryxdesign/core/Table';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {formatDate,formatDateTime,formatINR,formatINRCompact} from '@/lib/format';
import type {FundDashboard} from '@/server/services/funds';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {createFundAccountAction,recordFundCreditAction,allocateFundAction,releaseFundAction,reconcileFundAction} from '@/server/actions/funds';

function Tile({label,value,help}:{label:string;value:number;help:string}){
  return <Card><VStack gap={1}><Text type="supporting" size="sm">{label}</Text><Text size="2xl" weight="semibold" hasTabularNumbers>{formatINRCompact(value)}</Text><Text type="supporting" size="xsm">{help}</Text></VStack></Card>;
}
export function FundWorkspace({data,canManage}:{data:FundDashboard;canManage:boolean}){
  const router=useRouter();const {run,isPending,error}=useActionRunner();
  const [accountName,setAccountName]=useState('District CSR Bank Account');
  const [bankName,setBankName]=useState('');const [branchName,setBranchName]=useState('');const [masked,setMasked]=useState('');
  const [opening,setOpening]=useState('');const [openingDate,setOpeningDate]=useState('');
  const [company,setCompany]=useState('');const [companyId,setCompanyId]=useState<string|null>(null);
  const [creditAmount,setCreditAmount]=useState('');const [creditDate,setCreditDate]=useState('');const [creditRef,setCreditRef]=useState('');const [creditNote,setCreditNote]=useState('');
  const [interestAmount,setInterestAmount]=useState('');const [interestDate,setInterestDate]=useState('');const [interestRef,setInterestRef]=useState('');
  const [sourceId,setSourceId]=useState<string|null>(null);const [projectId,setProjectId]=useState<string|null>(null);
  const [allocationAmount,setAllocationAmount]=useState('');const [allocationRef,setAllocationRef]=useState('');const [allocationDate,setAllocationDate]=useState('');const [purpose,setPurpose]=useState('');
  const [allocationId,setAllocationId]=useState<string|null>(null);const [releaseAmount,setReleaseAmount]=useState('');const [releaseDate,setReleaseDate]=useState('');
  const [instalment,setInstalment]=useState('1');const [paymentRef,setPaymentRef]=useState('');const [releaseNote,setReleaseNote]=useState('');
  const [statementDate,setStatementDate]=useState('');const [statementBalance,setStatementBalance]=useState('');const [statementRef,setStatementRef]=useState('');const [statementNote,setStatementNote]=useState('');
  const a=data.account;const p=data.position;
  async function submit(action:()=>Promise<unknown>,done:()=>void=()=>{}){
    const result=await run(action as never);
    if(result.ok){done();router.refresh();}
  }
  if(!a)return <VStack gap={3}>
    <Banner status="info" title="Initialise the district CSR bank ledger"
      description="Enter the verified bank balance as the opening balance and the statement date. Later company deposits, bank interest and releases are recorded as dated entries. This is a manual ledger, not a live bank connection."/>
    {error?<Banner status="error" title={error}/>:null}
    {canManage?<Card><VStack gap={3}><Heading level={2}>Create fund account</Heading>
      <TextInput label="Account display name" value={accountName} onChange={setAccountName} isRequired/>
      <HStack gap={3} wrap="wrap"><TextInput label="Bank name" value={bankName} onChange={setBankName} isRequired/><TextInput label="Branch" value={branchName} onChange={setBranchName}/></HStack>
      <TextInput label="Masked account number" value={masked} onChange={setMasked} placeholder="XXXX XXXX 1234"/>
      <HStack gap={3} wrap="wrap"><TextInput label="Opening balance (₹)" value={opening} onChange={setOpening} isRequired/><DateInput label="Balance as on" value={openingDate||undefined} onChange={v=>setOpeningDate(v??'')} isRequired/></HStack>
      <Button label="Create district fund ledger" isLoading={isPending} isDisabled={!accountName.trim()||!bankName.trim()||!opening.trim()||Number(opening)<0||!openingDate} onClick={()=>submit(()=>createFundAccountAction({accountName,bankName,branchName,maskedAccountNumber:masked,openingBalance:Number(opening),openingBalanceDate:openingDate}))}/>
    </VStack></Card>:<EmptyState title="District CSR account not configured" description="An authorised district fund manager must initialise it using a verified opening bank balance."/>}
  </VStack>;
  const p0=p!;
  const allocationOptions=data.allocations.filter(x=>x.status==='ACTIVE'&&x.remaining>0).map(x=>({value:x.id,label:`${x.projectReference} · ${formatINR(x.remaining)} yet to release`}));
  const chosen=data.allocations.find(x=>x.id===allocationId);
  return <VStack gap={4}>
    {error?<Banner status="error" title={error}/>:null}
    {data.accounts.length>1?<Selector label="District bank account" options={data.accounts.map(x=>({value:x.id,label:x.accountName+' · '+x.bankName}))} value={a.id} onChange={v=>router.push('/admin/funds?account='+encodeURIComponent(v))}/>:null}
    <Banner status="info" title={a.accountName+' · '+a.bankName}
      description={`Opening balance ${formatINR(Number(a.openingBalance))} as on ${formatDate(a.openingBalanceDate)}. All subsequent changes are posted with bank dates and references. These figures are not a live bank feed.`}/>
    <Grid columns={{minWidth:190,repeat:'fit'}} gap={3}>
      <Tile label="Current bank ledger balance" value={p0.bankBalance} help="Opening balance + credits − actual outflows."/>
      <Tile label="Available for new allocation" value={p0.availableForAllocation} help="Bank balance less the unreleased portion of approved project allocations."/>
      <Tile label="Committed / reserved" value={p0.reserved} help="Approved allocations yet to be released."/>
      <Tile label="Total allocated" value={p0.totalAllocated} help="Mapped to specific contribution / interest sources."/>
      <Tile label="Released to projects" value={p0.totalReleased} help="Instalments posted as bank outflows."/>
      <Tile label="Company deposits" value={p0.companyReceipts} help="Direct company credits recorded in the district account."/>
      <Tile label="Bank interest added" value={p0.interestCredits} help="Interest separately posted to the same main balance."/>
    </Grid>
    {canManage?<Grid columns={{minWidth:320,repeat:'fit'}} gap={3}>
      <Card><VStack gap={3}><Heading level={2}>Record a company deposit</Heading>
        <Text type="supporting" size="sm">For money a company directly deposits / transfers to the district CSR bank account. It is a bank credit first; project allocation is a separate step.</Text>
        <TextInput label="Company / depositor name" value={company} onChange={setCompany} isRequired/>
        <Selector label="Registered company (optional)" options={data.corporates.map(x=>({value:x.id,label:x.name}))} value={companyId??undefined} hasClear onChange={setCompanyId}/>
        <TextInput label="Amount credited (₹)" value={creditAmount} onChange={setCreditAmount} isRequired/>
        <DateInput label="Bank credit date" value={creditDate||undefined} onChange={v=>setCreditDate(v??'')} isRequired/>
        <TextInput label="UTR / bank reference" value={creditRef} onChange={setCreditRef}/>
        <TextArea label="Narration / deposit details" value={creditNote} onChange={setCreditNote} rows={2} isRequired/>
        <Button label="Add company deposit to main balance" isLoading={isPending} isDisabled={!company.trim()||!creditAmount||Number(creditAmount)<=0||!creditDate||!creditNote.trim()}
          onClick={()=>submit(()=>recordFundCreditAction({accountId:a.id,entryType:'COMPANY_RECEIPT',amount:Number(creditAmount),transactionDate:creditDate,bankReference:creditRef,sourceName:company,organizationId:companyId,narration:creditNote}),()=>{setCompany('');setCompanyId(null);setCreditAmount('');setCreditRef('');setCreditNote('');})}/>
      </VStack></Card>
      <Card><VStack gap={3}><Heading level={2}>Add bank interest to main balance</Heading>
        <Text type="supporting" size="sm">Whenever the bank credits interest, record it here with its statement date and reference. This increases the current ledger balance and available funds.</Text>
        <TextInput label="Interest amount credited (₹)" value={interestAmount} onChange={setInterestAmount} isRequired/>
        <DateInput label="Interest credit date" value={interestDate||undefined} onChange={v=>setInterestDate(v??'')} isRequired/>
        <TextInput label="Bank statement / credit reference" value={interestRef} onChange={setInterestRef} isRequired/>
        <Button label="Add interest to main fund balance" isLoading={isPending} isDisabled={!interestAmount||Number(interestAmount)<=0||!interestDate||!interestRef.trim()}
          onClick={()=>submit(()=>recordFundCreditAction({accountId:a.id,entryType:'INTEREST_CREDIT',amount:Number(interestAmount),transactionDate:interestDate,bankReference:interestRef,sourceName:'Bank interest',narration:'Interest credited by the bank to the district CSR account.'}),()=>{setInterestAmount('');setInterestRef('');})}/>
      </VStack></Card>
    </Grid>:<Card><VStack gap={1}><Heading level={3}>Executive view</Heading><Text>Read-only district-wide visibility. Fund entries and project allocations can be recorded only by the District CSR Nodal Officer in this pilot role setup.</Text></VStack></Card>}
    {canManage?<Grid columns={{minWidth:320,repeat:'fit'}} gap={3}>
      <Card><VStack gap={3}><Heading level={2}>Allocate money to a project</Heading>
        <Text type="supporting" size="sm">Map each project allocation to a real company receipt or bank-interest credit. One project may receive money from multiple sources.</Text>
        <Selector label="Fund source" options={data.sources.map(x=>({value:x.id,label:x.label}))} value={sourceId??undefined} onChange={setSourceId}/>
        <Selector label="Approved project" options={data.projects.map(x=>({value:x.id,label:`${x.reference} · ${x.title}`}))} value={projectId??undefined} onChange={setProjectId} hasSearch/>
        <TextInput label="Allocation amount (₹)" value={allocationAmount} onChange={setAllocationAmount} isRequired/>
        <TextInput label="Allocation order / reference" value={allocationRef} onChange={setAllocationRef} isRequired/>
        <DateInput label="Allocation date" value={allocationDate||undefined} onChange={v=>setAllocationDate(v??'')} isRequired/>
        <TextArea label="Purpose / allocation note" value={purpose} onChange={setPurpose} rows={2} isRequired/>
        <Button label="Allocate to project" isLoading={isPending} isDisabled={!sourceId||!projectId||!allocationAmount||Number(allocationAmount)<=0||!allocationRef.trim()||!allocationDate||!purpose.trim()}
          onClick={()=>submit(()=>allocateFundAction({accountId:a.id,sourceEntryId:sourceId,projectId,amount:Number(allocationAmount),allocationReference:allocationRef,allocationDate,purpose}),()=>{setAllocationAmount('');setAllocationRef('');setPurpose('');})}/>
      </VStack></Card>
      <Card><VStack gap={3}><Heading level={2}>Release a project instalment</Heading>
        <Text type="supporting" size="sm">Each actual payment becomes a debit with an instalment number and bank reference.</Text>
        <Selector label="Approved project allocation" options={allocationOptions} value={allocationId??undefined} onChange={setAllocationId}/>
        {chosen?<Text type="supporting" size="sm">Remaining to release: {formatINR(chosen.remaining)}</Text>:null}
        <TextInput label="Instalment number" value={instalment} onChange={setInstalment} isRequired/>
        <TextInput label="Amount released (₹)" value={releaseAmount} onChange={setReleaseAmount} isRequired/>
        <DateInput label="Release / payment date" value={releaseDate||undefined} onChange={v=>setReleaseDate(v??'')} isRequired/>
        <TextInput label="UTR / payment reference" value={paymentRef} onChange={setPaymentRef} isRequired/>
        <TextArea label="Remarks" value={releaseNote} onChange={setReleaseNote} rows={2}/>
        <Button label="Record instalment release" isLoading={isPending} isDisabled={!allocationId||!releaseAmount||Number(releaseAmount)<=0||!releaseDate||!paymentRef.trim()}
          onClick={()=>submit(()=>releaseFundAction({accountId:a.id,allocationId,amount:Number(releaseAmount),releaseDate,instalmentNumber:Number(instalment),paymentReference:paymentRef,remarks:releaseNote}),()=>{setReleaseAmount('');setPaymentRef('');setReleaseNote('');setAllocationId(null);})}/>
      </VStack></Card>
    </Grid>:null}
    <Card><VStack gap={3}><Heading level={2}>Project allocation register</Heading>
      {data.allocations.length===0?<EmptyState isCompact title="No allocations recorded"/>:
      <Table density="compact" hasHover><TableHeader><TableRow><TableHeaderCell>Project</TableHeaderCell><TableHeaderCell>Fund source</TableHeaderCell><TableHeaderCell>Order / date</TableHeaderCell><TableHeaderCell>Allocated</TableHeaderCell><TableHeaderCell>Released</TableHeaderCell><TableHeaderCell>Remaining</TableHeaderCell></TableRow></TableHeader>
      <TableBody>{data.allocations.map(x=><TableRow key={x.id}><TableCell><VStack gap={0}><Text weight="medium">{x.projectReference} · {x.projectTitle}</Text><Text type="supporting" size="xsm">{x.purpose}</Text></VStack></TableCell><TableCell>{x.companyName??x.sourceName??x.sourceType}</TableCell><TableCell>{x.allocationReference} · {formatDate(x.allocationDate)}</TableCell><TableCell>{formatINR(Number(x.amount))}</TableCell><TableCell>{formatINR(x.released)}</TableCell><TableCell><Badge label={formatINR(x.remaining)} variant={x.remaining>0?'warning':'success'}/></TableCell></TableRow>)}</TableBody></Table>}
    </VStack></Card>
    <Card><VStack gap={3}><Heading level={2}>Bank ledger and fund-use history</Heading>
      <Text type="supporting" size="sm">Every credit and debit behind the current balance, including source, bank reference, linked project, recorder and timestamp.</Text>
      {data.entries.length===0?<EmptyState isCompact title="No entries recorded"/>:
      <Table density="compact" hasHover><TableHeader><TableRow><TableHeaderCell>Date</TableHeaderCell><TableHeaderCell>Type / source</TableHeaderCell><TableHeaderCell>Bank reference</TableHeaderCell><TableHeaderCell>Project</TableHeaderCell><TableHeaderCell>Credit / debit</TableHeaderCell><TableHeaderCell>Recorded by</TableHeaderCell></TableRow></TableHeader>
      <TableBody>{data.entries.map(x=><TableRow key={x.id}><TableCell>{formatDate(x.transactionDate)}</TableCell><TableCell><VStack gap={0}><Text weight="medium">{x.entryType.replaceAll('_',' ')}</Text><Text type="supporting" size="xsm">{x.organizationName??x.sourceName??'—'} · {x.narration}</Text></VStack></TableCell><TableCell>{x.bankReference??'—'}</TableCell><TableCell>{x.projectReference?x.projectReference+' · '+x.projectTitle:'—'}</TableCell><TableCell><Text weight="semibold">{x.direction==='CREDIT'?'+':'−'}{formatINR(Number(x.amount))}</Text></TableCell><TableCell>{x.actorName??'—'}<Text type="supporting" size="xsm">{formatDateTime(x.createdAt)}</Text></TableCell></TableRow>)}</TableBody></Table>}
    </VStack></Card>
    {canManage?<Card><VStack gap={3}><Heading level={2}>Reconcile with bank statement</Heading>
      <Text type="supporting" size="sm">Record the statement closing balance and compare it with the calculated ledger balance. A variance is shown for investigation; this action never silently changes the ledger.</Text>
      <Grid columns={{minWidth:220,repeat:'fit'}} gap={3}>
        <DateInput label="Statement date" value={statementDate||undefined} onChange={v=>setStatementDate(v??'')} isRequired/>
        <TextInput label="Statement closing balance (₹)" value={statementBalance} onChange={setStatementBalance} isRequired/>
        <TextInput label="Statement reference" value={statementRef} onChange={setStatementRef}/>
      </Grid>
      <TextArea label="Reconciliation notes" value={statementNote} onChange={setStatementNote} rows={2}/>
      <Button label="Record bank reconciliation" isLoading={isPending} isDisabled={!statementDate||!statementBalance||Number(statementBalance)<0}
        onClick={()=>submit(()=>reconcileFundAction({accountId:a.id,statementDate,statementClosingBalance:Number(statementBalance),statementReference:statementRef,notes:statementNote}),()=>{setStatementDate('');setStatementBalance('');setStatementRef('');setStatementNote('');})}/>
      {data.reconciliations.length>0?<Table density="compact"><TableHeader><TableRow><TableHeaderCell>Statement date</TableHeaderCell><TableHeaderCell>Statement balance</TableHeaderCell><TableHeaderCell>Ledger balance</TableHeaderCell><TableHeaderCell>Variance</TableHeaderCell><TableHeaderCell>Reference</TableHeaderCell></TableRow></TableHeader>
        <TableBody>{data.reconciliations.map(x=><TableRow key={x.id}><TableCell>{formatDate(x.statementDate)}</TableCell><TableCell>{formatINR(Number(x.statementClosingBalance))}</TableCell><TableCell>{formatINR(Number(x.ledgerBalance))}</TableCell><TableCell><Badge label={formatINR(Number(x.variance))} variant={Number(x.variance)===0?'success':'warning'}/></TableCell><TableCell>{x.statementReference??'—'}</TableCell></TableRow>)}</TableBody></Table>:null}
    </VStack></Card>:null}
  </VStack>;
}
