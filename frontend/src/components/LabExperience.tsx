import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDownToLine, CheckCircle2, CircleAlert, LockKeyhole, Pause, Play, RotateCcw, ShieldCheck, Ticket, UnlockKeyhole, XCircle } from 'lucide-react';
import { RequestTrace, SimulationState } from '../types/sandbox';

interface LabExperienceProps {
  state: SimulationState;
  onTraffic: (patch: Partial<SimulationState['traffic']>) => void;
  onStock: (quantity: number) => void;
  onResourceId: (resourceId: string) => void;
  onStart: () => void;
  onAdvance: () => void;
  onSetStep: (step: number) => void;
  onReleaseRetry: (resourceId: string) => void;
  onPause: () => void;
  onReset: () => void;
  onPlaceHold: (resourceId: string) => void;
  onCancelHold: (resourceId: string) => void;
  onBlockAll: () => void;
  onUnblockAll: () => void;
  onEndRun: () => void;
}

const fmt = (n: number) => n.toLocaleString('en-IN');
const fmtRate = (n: number) => `${n.toFixed(1)}%`;

export function LabExperience(props: LabExperienceProps) {
  const { state } = props;
  const [stockDraft, setStockDraft] = useState(state.inventory.initialStock);
  const [resourceDraft, setResourceDraft] = useState(state.inventory.resourceId);
  const [profile, setProfile] = useState<'go' | 'spring'>('go');
  const [recoveryResource, setRecoveryResource] = useState(state.inventory.resourceId);
  useEffect(() => setStockDraft(state.inventory.initialStock), [state.inventory.initialStock]);
  useEffect(() => setResourceDraft(state.inventory.resourceId), [state.inventory.resourceId]);

  const selectedResourceHeld = state.adminHeldResourceIds.includes(state.inventory.resourceId);
  const selectedResourceBooked = state.requestTraces.some((trace) => trace.resource === state.inventory.resourceId && trace.status === 'CONFIRMED');
  const holdAttemptFailed = state.adminFeedback?.title === 'Hold failed' && state.adminFeedback.resourceId === state.inventory.resourceId;
  const recentDuplicateBuyers = useMemo(() => new Set(state.requestTraces.filter((trace) => trace.status === 'DUPLICATE').map((trace) => trace.buyer)).size, [state.requestTraces]);
  const gateRejectRate = state.metrics.requestsTotal ? state.metrics.rejectedTotal / state.metrics.requestsTotal * 100 : 0;
  const latestTrace = state.requestTraces[0];
  const latestEvent = state.events[0];
  const showEvent = latestEvent.timestamp >= (latestTrace?.timestamp ?? 0) && /admin|resource pool|resource held|target resource|hold released and retry sent/i.test(latestEvent.title);
  const step = Math.min(state.scenarioStep, 2);
  const bookedResources = new Set(state.requestTraces.filter((trace) => trace.status === 'CONFIRMED').map((trace) => trace.resource));
  const resourceChoices = [state.inventory.resourceId, ...['A12', 'B04', 'C08', '13', 'D02', 'E05', 'F09', 'G11'].map((suffix) => `${state.inventory.resourceId}-${suffix}`)]
    .filter((resourceId, index, all) => all.indexOf(resourceId) === index && !bookedResources.has(resourceId) && !state.adminHeldResourceIds.includes(resourceId));
  const recoveryHeld = state.adminHeldResourceIds.includes(recoveryResource);
  const recoveryOptions = recoveryHeld ? [recoveryResource, ...resourceChoices] : resourceChoices;

  return <main className="mx-auto max-w-[1480px] px-4 py-6 lg:px-8">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow text-indigo-600">Ticket reservation run · simulated</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Can the same ticket be claimed twice?</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Change stock, create a hold, and raise traffic. Follow each request to see what got booked, blocked, rejected, or retried.</p>
        <p className="mt-2 text-xs font-medium text-amber-700">UI simulation only · no Go or Spring service is connected</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="button-secondary" onClick={props.onReset}><RotateCcw className="h-4 w-4" aria-hidden="true" /> New run</button>
        <button className="button-primary" onClick={state.traffic.running ? props.onPause : props.onStart} disabled={state.phase === 'COMPLETE'}>
          {state.traffic.running ? <><Pause className="h-4 w-4" aria-hidden="true" /> Pause</> : <><Play className="h-4 w-4" aria-hidden="true" /> Start run</>}
        </button>
        {state.phase !== 'COMPLETE' && <button className="button-secondary" onClick={props.onEndRun} disabled={state.metrics.requestsTotal === 0 && state.metrics.releasedTotal === 0 && state.inventory.reserved === 0}>Finish &amp; report</button>}
      </div>
    </header>

    <section className="mt-6 grid gap-3 md:grid-cols-3" aria-label="Run steps">
      {[
        { title: '1 · Set stock and resource', text: 'Choose total stock, set the resource ID, and try an admin hold.' },
        { title: '2 · Send a traffic spike', text: 'Watch request outcomes change while buyers compete for stock.' },
        { title: '3 · Release and retry', text: 'Free one held ticket, then send a new request for that same resource.' },
      ].map((item, index) => <button key={item.title} type="button" aria-current={step === index ? 'step' : undefined} onClick={() => props.onSetStep(index)} className={`rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${step === index ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/40'}`}>
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{step === index ? 'CURRENT STEP' : `STEP ${index + 1}`}</span>
        <h2 className="mt-2 text-sm font-semibold">{item.title}</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">{item.text}</p>
        <span className="mt-2 inline-block text-[11px] font-medium text-indigo-700">{step === index ? 'You are here' : `Open step ${index + 1} →`}</span>
      </button>)}
    </section>

    <section className="mt-4 grid gap-4 rounded-3xl border border-indigo-200 bg-white p-5 shadow-sm lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Ticket className="h-5 w-5" aria-hidden="true" /></span>
          <div><h2 className="font-semibold">Resource controls</h2><p className="text-xs text-slate-500">Set the stock and choose what the admin action targets.</p></div>
        </div>
        <label className="field-label mt-4">Total tickets in this run
          <input className="config-input" type="number" min={1} max={5000} value={stockDraft} disabled={state.phase === 'COMPLETE'} onChange={(event) => setStockDraft(Number(event.target.value))} onBlur={() => props.onStock(stockDraft)} />
        </label>
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); props.onResourceId(resourceDraft); }}>
          <label className="field-label min-w-[210px] flex-1">Target resource ID
            <input className="config-input font-mono uppercase" value={resourceDraft} disabled={state.phase === 'COMPLETE'} onChange={(event) => setResourceDraft(event.target.value.toUpperCase())} maxLength={40} aria-describedby="resource-id-help" />
          </label>
          <button className="button-secondary" type="submit" disabled={state.phase === 'COMPLETE' || !resourceDraft.trim() || resourceDraft.trim() === state.inventory.resourceId}>Apply ID</button>
        </form>
        <p id="resource-id-help" className="mt-1 text-[11px] text-slate-400">For the prototype, this ID is local. A connected API will supply resource IDs.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <ResourceBadge state={state.allResourcesBlocked ? 'ALL BLOCKED' : selectedResourceHeld ? 'HELD BY ADMIN' : selectedResourceBooked ? 'ALREADY BOOKED' : 'AVAILABLE'} />
          <span className="font-mono text-[11px] text-slate-500">{state.inventory.resourceId}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="button-secondary" onClick={() => props.onPlaceHold(state.inventory.resourceId)} disabled={state.phase === 'COMPLETE' || selectedResourceHeld || holdAttemptFailed}>
            <LockKeyhole className="h-4 w-4" aria-hidden="true" /> {selectedResourceHeld ? 'Resource held' : holdAttemptFailed ? 'Hold failed · change ID' : selectedResourceBooked ? 'Try hold · already booked' : 'Hold this resource'}
          </button>
          <button className="button-secondary" onClick={() => props.onCancelHold(state.inventory.resourceId)} disabled={state.phase === 'COMPLETE' || !selectedResourceHeld}>
            <UnlockKeyhole className="h-4 w-4" aria-hidden="true" /> Release this hold
          </button>
        </div>
        {state.adminFeedback && <div role="status" aria-live="polite" className={`mt-3 rounded-xl border p-3 ${state.adminFeedback.tone === 'FAILURE' ? 'border-rose-200 bg-rose-50' : state.adminFeedback.tone === 'SUCCESS' ? 'border-emerald-200 bg-emerald-50' : 'border-indigo-200 bg-indigo-50'}`}>
          <p className={`text-xs font-semibold ${state.adminFeedback.tone === 'FAILURE' ? 'text-rose-800' : state.adminFeedback.tone === 'SUCCESS' ? 'text-emerald-800' : 'text-indigo-800'}`}>{state.adminFeedback.title}</p>
          <p className="mt-1 text-xs leading-5 text-slate-600">{state.adminFeedback.detail}</p>
        </div>}
        {state.adminHeldResourceIds.length > 0 && <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3"><p className="text-xs font-semibold text-amber-900">Held resources · {state.adminHeldResourceIds.length}</p><div className="mt-2 flex flex-wrap gap-2">{state.adminHeldResourceIds.map((id) => <button key={id} className="button-small" onClick={() => props.onCancelHold(id)} disabled={state.phase === 'COMPLETE'}><UnlockKeyhole className="h-3 w-3" aria-hidden="true" /> Release {id}</button>)}</div></div>}
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-800">Whole stock pool</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">Blocking the pool stops every new reservation. Existing holds stay held until you release them.</p>
          {state.allResourcesBlocked
            ? <button className="button-small mt-2" onClick={props.onUnblockAll} disabled={state.phase === 'COMPLETE'}>Unblock pool · return {fmt(state.inventory.blocked)} to free stock</button>
            : <button className="button-small mt-2" onClick={props.onBlockAll} disabled={state.phase === 'COMPLETE'}>Block all resources</button>}
        </div>
      </div>

      <div className="rounded-2xl bg-slate-950 p-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="eyebrow text-indigo-300">Traffic controls · simulated</p><h2 className="mt-1 font-semibold">Requests per second</h2></div>
          <strong className="font-mono text-2xl text-white">{fmt(state.traffic.targetRps)}</strong>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-live="polite" aria-label="Live ticket stock">
          <StockCounter label="Available" value={state.inventory.available} detail="can be claimed" />
          <StockCounter label="Held" value={state.inventory.reserved} detail="awaiting checkout" />
          <StockCounter label="Booked" value={state.inventory.sold} detail="checkout complete" />
          <StockCounter label="Blocked" value={state.inventory.blocked} detail="admin stopped" />
        </div>
        <label className="mt-4 block"><span className="sr-only">Requests per second</span>
          <input className="w-full accent-indigo-400" type="range" min="50" max="2200" step="10" value={state.traffic.targetRps} disabled={state.phase === 'COMPLETE'} onChange={(event) => props.onTraffic({ targetRps: Number(event.target.value), virtualUsers: Number(event.target.value) * 2 })} aria-label="Requests per second" />
          <span className="mt-1 flex justify-between text-[10px] text-slate-400"><span>50 · normal</span><span>2,200 · spike</span></span>
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="button-dark" disabled={state.phase === 'COMPLETE'} onClick={() => props.onTraffic({ targetRps: 240, virtualUsers: 480, botRatio: 8 })}>Normal · 240</button>
          <button className="button-dark" disabled={state.phase === 'COMPLETE'} onClick={() => { props.onTraffic({ targetRps: 1900, virtualUsers: 3600, botRatio: 42 }); if (state.scenarioStep === 0) props.onAdvance(); if (!state.traffic.running) props.onStart(); }}>Flash sale · 1,900</button>
        </div>
        <p className="mt-3 text-[11px] leading-5 text-slate-400">Admitted = requests past the simulated bot filter and 860 requests/second limit. Rejected = filtered or over the limit.</p>
      </div>
    </section>

    {state.scenarioStep === 2 && state.phase !== 'COMPLETE' && <section className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
      <div><p className="eyebrow text-indigo-700">Step 3 · release and retry</p><h2 className="mt-1 text-sm font-semibold text-slate-900">Choose a free ticket to test recovery</h2><p className="mt-1 text-xs leading-5 text-slate-600">If you have not held a ticket yet, pick one below and hold it. Then release it and immediately send a new request ID for the same ticket.</p></div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="field-label min-w-[240px] flex-1">Available resource to hold
          <select className="config-input font-mono" value={recoveryOptions.includes(recoveryResource) ? recoveryResource : resourceChoices[0] ?? ''} disabled={recoveryOptions.length === 0} onChange={(event) => setRecoveryResource(event.target.value)}>
            {recoveryOptions.length === 0 ? <option value="">No free resource IDs</option> : recoveryOptions.map((resourceId) => <option key={resourceId} value={resourceId}>{resourceId} · {state.adminHeldResourceIds.includes(resourceId) ? 'held by admin' : 'available'}</option>)}
          </select>
        </label>
        {!recoveryHeld
          ? <button className="button-secondary" disabled={resourceChoices.length === 0 || state.inventory.available < 1 || state.allResourcesBlocked} onClick={() => { const resourceId = resourceChoices.includes(recoveryResource) ? recoveryResource : resourceChoices[0]; if (resourceId) { setRecoveryResource(resourceId); props.onPlaceHold(resourceId); } }}><LockKeyhole className="h-4 w-4" aria-hidden="true" /> Hold selected ticket</button>
          : <button className="button-primary" onClick={() => props.onReleaseRetry(recoveryResource)}><ArrowDownToLine className="h-4 w-4" aria-hidden="true" /> Release &amp; retry this ticket</button>}
      </div>
      <p className="mt-2 text-xs text-slate-600">Live stock: {fmt(state.inventory.available)} available · {fmt(state.inventory.reserved)} held · {fmt(state.inventory.sold)} booked. The resource list updates when requests book or admin holds a ticket.</p>
      {state.adminFeedback && <p role="status" className={`mt-2 text-xs font-medium ${state.adminFeedback.tone === 'FAILURE' ? 'text-rose-700' : 'text-emerald-800'}`}>{state.adminFeedback.title}: {state.adminFeedback.detail}</p>}
    </section>}

    {state.scenarioStep === 1 && state.phase !== 'COMPLETE' && <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <div><p className="eyebrow text-amber-800">Step 3 · recovery</p><h2 className="mt-1 text-sm font-semibold text-slate-900">Can another buyer claim a released ticket?</h2><p className="mt-1 text-xs leading-5 text-slate-600">Release one hold, then retry with a fresh request ID. The activity below shows both actions and whether the retry succeeded.</p></div>
      <button className="button-secondary" onClick={props.onAdvance} disabled={state.inventory.reserved < 1}><ArrowDownToLine className="h-4 w-4" aria-hidden="true" /> Release &amp; retry same resource</button>
    </section>}

    <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-live="polite">
      <div className="flex items-start gap-3"><Activity className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" /><div className="min-w-0"><p className="eyebrow text-indigo-600">What just happened</p>
        <p className="mt-1 text-sm font-semibold text-slate-900">{showEvent || !latestTrace ? latestEvent.title : `${latestTrace.buyer} · ${latestTrace.resource} · ${latestTrace.status}`}</p>
        <p className="mt-1 text-xs leading-5 text-slate-600">{showEvent || !latestTrace ? latestEvent.detail : latestTrace.reason}</p>
        <p className="mt-2 text-xs font-medium text-slate-500">Stock now: {fmt(state.inventory.available)} free · {fmt(state.inventory.reserved)} held · {fmt(state.inventory.sold)} sold · {fmt(state.inventory.blocked)} blocked.</p>
      </div></div>
    </section>

    <section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[
      { label: 'Requests sent', value: fmt(state.metrics.requestsTotal), detail: 'Estimated from rate × run time', icon: <Activity />, tone: 'indigo' },
      { label: 'Admitted / rejected', value: `${fmt(state.metrics.admittedTotal)} / ${fmt(state.metrics.rejectedTotal)}`, detail: 'Passed / turned away at entry', icon: <Activity />, tone: 'amber' },
      { label: 'Duplicate rows sampled', value: fmt(state.metrics.duplicateTotal), detail: 'Same-ticket request examples', icon: <XCircle />, tone: 'rose' },
      { label: 'Ticket count check', value: state.invariant.inventoryBalanced ? 'Matches' : 'Mismatch', detail: 'Free + held + sold + escrow + blocked', icon: <ShieldCheck />, tone: state.invariant.driftDetected ? 'rose' : 'emerald' },
    ].map((metric) => <div className="metric-card" key={metric.label}><div className={`metric-icon ${metric.tone}`}>{metric.icon}</div><div className="min-w-0"><p className="text-xs text-slate-500">{metric.label}</p><p className="mt-1 truncate font-mono text-xl font-semibold">{metric.value}</p><p className="mt-1 truncate text-[10px] text-slate-400">{metric.detail}</p></div></div>)}</section>

    <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow text-indigo-600">Request path</p><h2 className="mt-1 text-lg font-semibold">Where a reservation goes</h2><p className="mt-1 text-sm text-slate-500">Both APIs are planned to share one contract and the same Redis and Postgres dependencies. This selection changes the diagram only.</p></div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1" aria-label="Reservation API profile"><button className={`rounded-lg px-3 py-2 text-xs font-semibold ${profile === 'go' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`} aria-pressed={profile === 'go'} onClick={() => setProfile('go')}>Go · primary</button><button className={`rounded-lg px-3 py-2 text-xs font-semibold ${profile === 'spring' ? 'bg-indigo-600 text-white' : 'text-slate-600'}`} aria-pressed={profile === 'spring'} onClick={() => setProfile('spring')}>Spring · comparison</button></div>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{[{ name: 'Load test', detail: 'Creates buyer requests' }, { name: profile === 'go' ? 'Go reservation API' : 'Spring reservation API', detail: 'Checks the request and asks for stock' }, { name: 'Redis stock', detail: 'Allows claims while stock is free' }, { name: 'Postgres', detail: 'Stores confirmed reservations' }].map((node, index) => <div key={node.name} className={`relative rounded-2xl border p-3 ${index === 1 ? 'border-indigo-200 bg-indigo-50' : 'border-slate-200 bg-slate-50'}`}><span className="font-mono text-[10px] text-slate-400">0{index + 1}</span><h3 className="mt-2 text-sm font-semibold">{node.name}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{node.detail}</p></div>)}</div>
      <p className="mt-3 text-xs text-amber-700">UI prototype · simulated outcomes · no live benchmark</p>
    </section>

    <RequestTable traces={state.requestTraces} />

    {state.phase === 'COMPLETE' && <RunReport state={state} recentDuplicateBuyers={recentDuplicateBuyers} gateRejectRate={gateRejectRate} />}
  </main>;
}

function ResourceBadge({ state }: { state: string }) {
  const held = state === 'HELD BY ADMIN' || state === 'ALL BLOCKED';
  const booked = state === 'ALREADY BOOKED';
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold ${held ? 'bg-amber-100 text-amber-800' : booked ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>{state === 'ALL BLOCKED' ? <CircleAlert className="h-3 w-3" aria-hidden="true" /> : held ? <LockKeyhole className="h-3 w-3" aria-hidden="true" /> : booked ? <XCircle className="h-3 w-3" aria-hidden="true" /> : <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}{state}</span>;
}

function StockCounter({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <div className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2"><span className="block text-[10px] text-slate-400">{label}</span><strong className="mt-0.5 block font-mono text-lg text-white">{fmt(value)}</strong><span className="block text-[9px] text-slate-500">{detail}</span></div>;
}

function RequestTable({ traces }: { traces: RequestTrace[] }) {
  const counts = traces.reduce((acc, row) => { acc[row.status] += 1; return acc; }, { WAITING: 0, RESERVED: 0, CONFIRMED: 0, REJECTED: 0, DUPLICATE: 0, RELEASED: 0, BLOCKED: 0 } as Record<RequestTrace['status'], number>);
  const recent = traces.slice(0, 5);
  return <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow text-indigo-600">Request activity · simulated sample</p><h2 className="mt-1 text-xl font-semibold">Which buyer got what?</h2><p className="mt-1 text-sm text-slate-500">Each entry has a request ID, buyer, resource ID, result, and reason. Expand for the newest 60 events.</p></div>
      <div className="flex flex-wrap gap-2 text-[10px]">{(['CONFIRMED', 'DUPLICATE', 'REJECTED', 'BLOCKED', 'RELEASED'] as const).map((status) => <span key={status} className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-slate-600">{status.toLowerCase()} {counts[status]}</span>)}</div>
    </div>
    {recent.length === 0 ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Start the run or place an admin hold to create activity.</p> : <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200"><div className="min-w-[620px]"><TraceHeader />{recent.map((trace) => <TraceRow key={trace.id} trace={trace} />)}</div></div>}
    <details className="mt-3 rounded-xl border border-slate-200">
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Open full activity · {fmt(traces.length)} latest rows</summary>
      <div className="max-h-[440px] overflow-auto border-t border-slate-200"><div className="min-w-[620px]"><TraceHeader />{traces.map((trace) => <TraceRow key={trace.id} trace={trace} />)}</div></div>
      <p className="px-4 py-2 text-[11px] text-slate-400">The UI keeps the latest 60 rows. A backend integration will page through actual request IDs and server responses.</p>
    </details>
  </section>;
}

function TraceHeader() { return <div className="grid grid-cols-[1fr_0.8fr_2fr] bg-slate-100 px-3 py-2 font-mono text-[10px] uppercase text-slate-500"><span>Request / buyer</span><span>Resource ID</span><span>Result / why</span></div>; }
function TraceRow({ trace }: { trace: RequestTrace }) {
  const style = trace.status === 'CONFIRMED' || trace.status === 'RESERVED' ? 'bg-emerald-100 text-emerald-800' : trace.status === 'DUPLICATE' ? 'bg-amber-100 text-amber-800' : trace.status === 'BLOCKED' || trace.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : trace.status === 'RELEASED' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700';
  return <div className="grid grid-cols-[1fr_0.8fr_2fr] items-center gap-2 border-t border-slate-100 px-3 py-3 text-xs"><div><b className="block font-mono text-slate-800">{trace.id}</b><span className="text-slate-400">{trace.buyer}</span></div><span className="truncate font-mono text-slate-600">{trace.resource}</span><div><span className={`rounded-full px-2 py-1 font-mono text-[9px] font-semibold ${style}`}>{trace.status}</span><p className="mt-1 text-slate-500">{trace.reason}</p></div></div>;
}

function RunReport({ state, recentDuplicateBuyers, gateRejectRate }: { state: SimulationState; recentDuplicateBuyers: number; gateRejectRate: number }) {
  const sampleByResource = state.requestTraces.reduce<Record<string, Record<string, number>>>((groups, trace) => {
    groups[trace.resource] ??= {};
    groups[trace.resource][trace.status] = (groups[trace.resource][trace.status] ?? 0) + 1;
    return groups;
  }, {});
  const sampleResources = Object.entries(sampleByResource).slice(0, 8);
  return <section className="mt-5 rounded-3xl border border-emerald-200 bg-emerald-50 p-6" aria-live="polite">
    <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-emerald-600"><CheckCircle2 className="h-6 w-6" aria-hidden="true" /></span><div><p className="eyebrow text-emerald-700">Run report · simulated</p><h2 className="mt-1 text-2xl font-bold">What happened in this run</h2><p className="mt-1 text-sm text-emerald-900">{fmt(Math.floor(state.clock / 1000))} seconds · resource {state.inventory.resourceId}</p></div></div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <ReportCard label="Requests sent" value={fmt(state.metrics.requestsTotal)} note="Estimated from rate × run time" />
      <ReportCard label="Admitted / rejected" value={`${fmt(state.metrics.admittedTotal)} / ${fmt(state.metrics.rejectedTotal)}`} note={`Rejected at entry gate · ${fmtRate(gateRejectRate)}`} />
      <ReportCard label="Simulated p95 response" value={`${fmt(state.metrics.p95LatencyMs)} ms`} note="UI model estimate · not measured" />
      <ReportCard label="Tickets booked" value={fmt(state.inventory.sold)} note={`${fmt(state.inventory.reserved)} still held · ${fmt(state.inventory.available)} free`} />
          <ReportCard label="Stock ran out" value={state.soldOutAt === null ? state.inventory.available === 0 ? 'No free tickets' : 'No' : `T+${(state.soldOutAt / 1000).toFixed(1)}s`} note={state.soldOutAt === null ? `${fmt(state.inventory.available)} tickets available at run end` : `${fmt(state.inventory.sold)} booked by the time stock ran out`} />
      <ReportCard label="Admin hold attempts" value={`${fmt(state.metrics.adminHoldSuccessTotal)} success · ${fmt(state.metrics.adminHoldFailureTotal)} failed`} note={`${fmt(state.metrics.releasedTotal)} holds released`} />
      <ReportCard label="Duplicate rows sampled" value={fmt(state.metrics.duplicateTotal)} note={`Recent sample includes ${recentDuplicateBuyers} distinct buyers`} />
      <ReportCard label="No-stock rows sampled" value={fmt(state.metrics.stockRejectedTotal)} note="Requests with no free ticket in the pool" />
      <ReportCard label="Blocked rows sampled" value={fmt(state.metrics.resourceBlockedTotal)} note="Requests stopped by an admin hold or pool block" />
      <ReportCard label="Inventory check" value={state.invariant.inventoryBalanced ? 'Balanced' : 'Mismatch'} note={state.invariant.driftDetected ? 'Inspect activity and stock events' : 'No stock drift detected'} />
    </div>
    <div className="mt-4 rounded-2xl border border-emerald-200 bg-white p-4"><p className="text-sm font-semibold text-slate-900">Where the tickets ended</p><p className="mt-2 break-words font-mono text-sm text-slate-700">{fmt(state.inventory.available)} free + {fmt(state.inventory.reserved)} held + {fmt(state.inventory.sold)} booked + {fmt(state.inventory.escrow)} escrow + {fmt(state.inventory.blocked)} blocked = {fmt(state.inventory.initialStock)} total</p><p className="mt-2 text-sm text-emerald-800">{state.invariant.inventoryBalanced && !state.invariant.duplicateOwnership ? 'Stock reconciles. No oversell or duplicate ownership was detected by this simulation.' : 'Stock mismatch detected. Inspect the request activity.'}</p></div>

    <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4"><p className="text-sm font-semibold text-slate-900">Resource and failure summary</p><p className="mt-1 text-xs text-slate-500">Booked quantity is tracked for the whole pool. Rows below are the latest request samples grouped by resource ID; earlier outcomes may have rolled out of the 60-row window.</p><div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4"><ReportCard label="Booked tickets" value={fmt(state.inventory.sold)} note="Completed reservations · pool total" /><ReportCard label="Requests rejected" value={fmt(state.metrics.rejectedTotal)} note={`Estimated at entry gate · ${fmtRate(gateRejectRate)}`} /><ReportCard label="Duplicate rows sampled" value={fmt(state.metrics.duplicateTotal)} note="Same-ticket contention examples" /><ReportCard label="Admin-blocked rows" value={fmt(state.metrics.resourceBlockedTotal)} note={`${fmt(state.inventory.blocked)} tickets blocked at run end`} /></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] border-collapse text-left text-xs"><thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-2 pr-3">Resource ID</th><th className="py-2 pr-3">Confirmed rows</th><th className="py-2 pr-3">Duplicate rows</th><th className="py-2">Failed / blocked rows</th></tr></thead><tbody>{sampleResources.map(([resourceId, outcomes]) => <tr key={resourceId} className="border-b border-slate-100"><th className="py-2 pr-3 font-mono font-medium text-slate-700">{resourceId}</th><td className="py-2 pr-3">{fmt(outcomes.CONFIRMED ?? 0)}</td><td className="py-2 pr-3">{fmt(outcomes.DUPLICATE ?? 0)}</td><td className="py-2">{fmt((outcomes.REJECTED ?? 0) + (outcomes.BLOCKED ?? 0))}</td></tr>)}</tbody></table></div>
    </section>

    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4"><div><p className="eyebrow text-indigo-600">Backend comparison</p><h3 className="mt-1 text-lg font-semibold text-slate-900">Go and Spring Boot</h3><p className="mt-1 text-sm text-slate-500">A fair comparison needs both APIs running the same traffic, stock, and failure settings. No backend is connected, so these measurements are not available yet.</p></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] border-collapse text-left text-xs"><thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-2 pr-3 font-semibold">Measure</th><th className="py-2 pr-3 font-semibold">Go · primary</th><th className="py-2 font-semibold">Spring · comparison</th></tr></thead><tbody>{['Requests / second', 'p95 response time', 'Failure rate', 'Stock mismatches'].map((name) => <tr key={name} className="border-b border-slate-100"><th className="py-3 pr-3 font-medium text-slate-700">{name}</th><td className="py-3 pr-3 text-slate-400">Not measured</td><td className="py-3 text-slate-400">Not measured</td></tr>)}</tbody></table></div>
      <p className="mt-3 text-[11px] text-amber-700">This run report contains UI simulation results only. Do not interpret them as Go or Spring Boot performance.</p>
    </section>
  </section>;
}

function ReportCard({ label, value, note }: { label: string; value: string; note: string }) { return <div className="rounded-2xl border border-emerald-200 bg-white p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 font-mono text-xl font-semibold text-slate-950">{value}</p><p className="mt-1 text-[11px] text-slate-500">{note}</p></div>; }
