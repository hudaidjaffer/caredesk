import { useEffect, useRef, useState } from 'react';
import { Bot, Check, Lock, Plus, Receipt, Send, ShieldCheck, Sparkles, Trash2, User, X } from 'lucide-react';
import { api } from '../../../shared/api';
import { fmtDate, usd } from '../../../shared/format';
import Markdown from '../../../shared/Markdown';
import { Empty, PageHead, useToast } from '../../../shared/ui';
import { useApp } from '../context';
import Contact from '../components/Contact';

// Kept in memory only (not saved anywhere): cleared when the page is reloaded.
let memory = [];

const SUGGESTIONS = [
  'Give me a profit and loss for last month: income, expenses by category and profit.',
  'Who owes us money? Show unpaid invoices with how many days overdue.',
  'How much did we receive this month by payment method (cash, card, bank)?',
  'Compare income and expenses for each of the last 6 months.',
  'Which services earned the most this year?',
  'Add these expenses: rent 50000 paid by bank transfer on the 1st, and gloves 3200 cash today.',
];

// An expense the bookkeeper prepared. Nothing is saved until the staff press "Add".
function DraftCard({ d, onAdded }) {
  const { money, refresh, canWrite } = useApp();
  const toast = useToast();
  const [state, setState] = useState(d.state || 'new');   // new | saving | added | skipped
  const add = async () => {
    setState('saving');
    try {
      await api('/api/expenses', { method: 'POST', body: { date: d.date, amount: d.amount, category: d.category, description: d.description, method: d.method } });
      setState('added'); onAdded('added'); toast('Expense added'); refresh();
    } catch (err) { setState('new'); toast(err.message, true); }
  };
  return (
    <div className={`draft ${state}`}>
      <Receipt size={18} />
      <div className="draft-body">
        <b>{money(d.amount)}</b> · {d.category}{d.description ? ` · ${d.description}` : ''}
        <div className="small muted">{fmtDate(d.date)} · {d.method}</div>
      </div>
      {state === 'added' ? <span className="pill"><Check size={14} /> Added</span>
        : state === 'skipped' ? <span className="small muted">Skipped</span>
          : <span className="row" style={{ gap: 6 }}>
            <button className="btn sm primary" disabled={state === 'saving' || !canWrite} onClick={add}><Plus /><span>{state === 'saving' ? 'Adding…' : 'Add'}</span></button>
            <button className="btn sm ghost" disabled={state === 'saving'} onClick={() => { setState('skipped'); onAdded('skipped'); }} aria-label="Skip"><X /></button>
          </span>}
    </div>
  );
}

export default function Assistant() {
  const { me, aiOn, canWrite } = useApp();
  const [msgs, setMsgs] = useState(memory);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState(me.ai);
  const log = useRef(null);
  useEffect(() => { memory = msgs; if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [msgs, busy]);

  if (!me.ai.enabled) {
    return (
      <>
        <PageHead title="AI bookkeeper" />
        <div className="card card-pad"><Empty icon={Lock} title="The AI bookkeeper isn't switched on for your account" text="Please contact support to enable it."><div style={{ marginTop: 14 }}><Contact product={me.product} center /></div></Empty></div>
      </>
    );
  }

  const ask = async (q) => {
    const question = (q ?? text).trim();
    if (!question || busy) return;
    const history = [...msgs.filter((m) => !m.error), { role: 'user', content: question }];
    setMsgs([...msgs, { role: 'user', content: question }]);
    setText('');
    setBusy(true);
    try {
      const r = await api('/api/ai/chat', { method: 'POST', body: { messages: history.map(({ role, content }) => ({ role, content })) } });
      setMsgs((m) => [...m, { role: 'assistant', content: r.answer, queries: r.queries, drafts: r.drafts || [] }]);
      if (r.usage) setUsage(r.usage);
    } catch (err) {
      setMsgs((m) => [...m, { role: 'assistant', content: err.message, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="AI bookkeeper" sub={<>Ask about your income, expenses and unpaid bills, or give it expenses to record · <span className="small">{usd(usage.used_usd)} of {usd(usage.limit_usd)} used this month</span></>}>
        {msgs.length > 0 && <button className="btn" onClick={() => setMsgs([])}><Trash2 /><span>New chat</span></button>}
      </PageHead>
      <div className="card chat">
        <div className="chat-log" ref={log}>
          {msgs.length === 0 && (
            <div className="chat-empty">
              <span className="big"><Sparkles /></span>
              <h2 style={{ color: 'var(--text)' }}>Your bookkeeper for {me.clinic.name}</h2>
              <div>I can work out income, profit, unpaid invoices, cash by payment method and expenses by category, and prepare expense entries from bills or bank statements you paste in. You check each one before it's saved.</div>
              <div className="suggestions">{SUGGESTIONS.map((s) => <button key={s} onClick={() => ask(s)} disabled={!aiOn}>{s}</button>)}</div>
              <div className="small faint" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><ShieldCheck size={15} />
                Money data only: clinical notes, medical details and documents are never sent. {usage.hide_names ? 'Patient names are replaced by codes and contact' : 'Contact'} details are never sent either.</div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>
              <span className="who-ico">{m.role === 'user' ? <User /> : <Bot />}</span>
              <div className={`bubble${m.error ? ' error' : ''}`}>
                {m.role === 'user' || m.error ? m.content : <Markdown text={m.content} />}
                {m.drafts && m.drafts.length > 0 && (
                  <div className="drafts">
                    <div className="small muted">Draft expense{m.drafts.length === 1 ? '' : 's'}: check and press Add to save{canWrite ? '' : ' (not available while your account is read-only)'}</div>
                    {m.drafts.map((d, j) => <DraftCard key={j} d={d} onAdded={(st) => { d.state = st; }} />)}
                  </div>
                )}
                {m.queries && m.queries.length > 0 && (
                  <details className="query-list"><summary>How I found this ({m.queries.length} lookup{m.queries.length === 1 ? '' : 's'})</summary>
                    {m.queries.map((qq, j) => <pre key={j}>{qq.query}{qq.error ? `\n→ ${qq.error}` : `\n→ ${qq.rows} row${qq.rows === 1 ? '' : 's'}`}</pre>)}
                  </details>
                )}
              </div>
            </div>
          ))}
          {busy && <div className="msg assistant"><span className="who-ico"><Bot /></span><div className="bubble"><span className="typing"><i /><i /><i /></span></div></div>}
        </div>
        <form className="chat-input" onSubmit={(e) => { e.preventDefault(); ask(); }}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={aiOn ? 'Ask about your books, or paste bills to record… (Enter to send, Shift+Enter for a new line)' : 'AI is available during your trial or subscription'}
            disabled={!aiOn} rows={1} maxLength={4000}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } }} />
          <button className="btn primary" disabled={!aiOn || busy || !text.trim()} style={{ height: 46 }}><Send /><span>Send</span></button>
        </form>
      </div>
      <p className="small faint">AI answers can be wrong. Check important figures in Reports before relying on them, and ask your accountant about tax.</p>
    </>
  );
}
