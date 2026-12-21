import React, { useEffect, useMemo, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import { BusyButton } from '../components/Busy';
import { useToast } from '../components/Toast';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { api, downloadApi } from '../store/api';

function todayValue() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function monthValue() {
  return todayValue().slice(0, 7);
}

function queryString(period, day, month, extra = {}) {
  const params = new URLSearchParams({ period, ...extra });
  if (period === 'month') params.set('month', month);
  else params.set('date', day);
  return params.toString();
}

function PeriodBar({ period, setPeriod, day, setDay, month, setMonth, branch, setBranch, branches, wide }) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex rounded-2xl border border-rose-100 bg-white p-1">
        <button className={`rounded-xl px-3 py-1.5 text-sm ${period === 'day' ? 'bg-maroon text-white' : ''}`} type="button" onClick={() => setPeriod('day')}>Day wise</button>
        <button className={`rounded-xl px-3 py-1.5 text-sm ${period === 'month' ? 'bg-maroon text-white' : ''}`} type="button" onClick={() => setPeriod('month')}>Month wise</button>
      </div>
      {period === 'day' ? (
        <label className="field">Date<input className="input" type="date" value={day} onChange={(event) => setDay(event.target.value)} /></label>
      ) : (
        <label className="field">Month<input className="input" type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></label>
      )}
      {wide && (
        <label className="field">Branch
          <select className="input" value={branch} onChange={(event) => setBranch(event.target.value)}>
            <option value="all">All branches</option>
            {(branches || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}

export function SalesBillsPage() {
  const { admin, branches } = useStore();
  const toast = useToast();
  const wide = admin?.role === 'superadmin' || admin?.role === 'assistant';
  const [period, setPeriod] = useState('day');
  const [day, setDay] = useState(todayValue);
  const [month, setMonth] = useState(monthValue);
  const [channel, setChannel] = useState('all');
  const [branch, setBranch] = useState('all');
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const query = useMemo(() => queryString(period, day, month, { channel, branch: wide ? branch : '' }), [period, day, month, channel, branch, wide]);

  useEffect(() => {
    let active = true;
    setReport(null);
    api(`/admin/sales-bills?${query}`, { role: 'admin' }).then((data) => {
      if (active) setReport(data);
    }).catch((error) => {
      if (active) {
        setReport({ summary: { count: 0, total: 0, online: 0, offline: 0, upi: 0, cash: 0 }, bills: [] });
        toast.error(error.message);
      }
    });
    return () => { active = false; };
  }, [query, toast]);

  async function download() {
    setBusy(true);
    try {
      await downloadApi(`/admin/sales-bills/export?${query}`, `srk-bills-${period === 'month' ? month : day}.xlsx`);
      toast.success('Excel file downloaded.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  const summary = report?.summary;
  const cards = [
    ['Total amount', summary ? formatINR(summary.total) : '—'],
    ['Online', summary ? formatINR(summary.online) : '—'],
    ['Offline', summary ? formatINR(summary.offline) : '—'],
    ['UPI', summary ? formatINR(summary.upi) : '—'],
    ['Cash', summary ? formatINR(summary.cash) : '—'],
    ['Bills', summary?.count ?? '—'],
  ];

  return (
    <AdminLayout title="Sales bills">
      <section className="card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Online and offline bills</h2>
            <p className="mt-1 text-sm text-rose-900/60">See day-wise or month-wise sales, with UPI and cash totals.</p>
          </div>
          <BusyButton busy={busy} className="btn" type="button" onClick={download}>{busy ? 'Preparing…' : 'Download Excel'}</BusyButton>
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <PeriodBar period={period} setPeriod={setPeriod} day={day} setDay={setDay} month={month} setMonth={setMonth} branch={branch} setBranch={setBranch} branches={branches} wide={wide} />
          <div className="flex rounded-2xl border border-rose-100 bg-white p-1">
            {[['all', 'All'], ['online', 'Online'], ['offline', 'Offline']].map(([value, label]) => (
              <button key={value} className={`rounded-xl px-3 py-1.5 text-sm ${channel === value ? 'bg-maroon text-white' : ''}`} type="button" onClick={() => setChannel(value)}>{label}</button>
            ))}
          </div>
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {cards.map(([label, value]) => (
          <article className="card p-4" key={label}><p className="text-sm text-rose-900/50">{label}</p><strong className="text-xl">{value}</strong></article>
        ))}
      </div>
      <section className="card p-4">
        <h2 className="mb-3 font-semibold">Bills</h2>
        {!report && <p className="text-sm text-rose-900/60">Loading bills…</p>}
        {report && report.bills.length === 0 && <p className="text-sm text-rose-900/60">No paid bills for this {period === 'month' ? 'month' : 'day'}.</p>}
        {report?.bills.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1280px] text-left text-sm">
              <thead className="text-rose-900/50">
                <tr>
                  <th className="py-2 pr-3">Bill</th>
                  <th className="pr-3">Channel</th>
                  <th className="pr-3">Customer</th>
                  <th className="pr-3">Items</th>
                  <th className="pr-3">Payment</th>
                  <th className="pr-3">Actual</th>
                  <th className="pr-3">Given</th>
                  <th className="pr-3">Reduced</th>
                  <th className="pr-3">Amount</th>
                  <th>Branch</th>
                </tr>
              </thead>
              <tbody>
                {report.bills.map((bill) => (
                  <tr className="border-t border-rose-50 align-top" key={`${bill.channel}-${bill.id}`}>
                    <td className="py-2 pr-3">
                      {bill.id}
                      <div className="text-xs text-rose-900/40">{bill.date}</div>
                      {bill.kind && bill.kind !== 'Sale' && <div className="text-xs text-rose-900/40">{bill.kind}{bill.customOrder ? ` · ${bill.customOrder}` : ''}</div>}
                    </td>
                    <td className="pr-3">{bill.channel}</td>
                    <td className="pr-3">
                      {bill.customer}
                      <div className="text-xs text-rose-900/40">{bill.phone || 'No phone'}</div>
                      {bill.email && <div className="text-xs text-rose-900/40">{bill.email}</div>}
                      {bill.address && <div className="text-xs text-rose-900/40">{bill.address}</div>}
                      {bill.note && <div className="text-xs text-rose-900/40">{bill.note}</div>}
                    </td>
                    <td className="pr-3">
                      {(bill.itemLines || []).length > 0
                        ? bill.itemLines.map((item) => (
                          <div key={`${bill.id}-${item.barcode || item.name}-${item.size}-${item.color}`}>
                            {item.name} · {item.size || '-'} · {item.color || '-'} × {item.qty}
                            <div className="text-xs text-rose-900/40">{item.barcode || 'No barcode'} · {formatINR(item.price)} · {formatINR(item.lineTotal)}</div>
                          </div>
                        ))
                        : bill.items}
                    </td>
                    <td className="pr-3">
                      {bill.paymentMethod}
                      {bill.utr && <div className="text-xs text-rose-900/40">UTR {bill.utr}</div>}
                      {bill.status && <div className="text-xs text-rose-900/40">{bill.status}</div>}
                    </td>
                    <td className="pr-3">{formatINR(bill.subtotal ?? bill.amount)}</td>
                    <td className="pr-3">{formatINR(bill.givenPrice ?? bill.amount)}</td>
                    <td className="pr-3">{formatINR(bill.discount || 0)}</td>
                    <td className="pr-3">
                      {formatINR(bill.amount)}
                      {bill.shipping ? <div className="text-xs text-rose-900/40">Shipping {formatINR(bill.shipping)}</div> : null}
                    </td>
                    <td>{bill.branch}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminLayout>
  );
}

const TYPE_LABEL = { received: 'Cash received', given: 'Cash given', taken: 'Cash taken' };

export function ExpensesPage() {
  const { admin, branches } = useStore();
  const toast = useToast();
  const wide = admin?.role === 'superadmin' || admin?.role === 'assistant';
  const [period, setPeriod] = useState('day');
  const [day, setDay] = useState(todayValue);
  const [month, setMonth] = useState(monthValue);
  const [branch, setBranch] = useState(wide ? 'all' : (admin?.branch || ''));
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState('');
  const [form, setForm] = useState({ type: 'given', amount: '', note: '', branch: admin?.branch || 'srkvibes' });
  const query = useMemo(() => queryString(period, day, month, { branch: wide ? branch : '' }), [period, day, month, branch, wide]);

  function load() {
    return api(`/admin/expenses?${query}`, { role: 'admin' }).then(setReport).catch((error) => {
      setReport({ expenses: [], totals: { received: 0, given: 0, taken: 0, cashSales: 0, counterCash: 0 } });
      toast.error(error.message);
    });
  }

  useEffect(() => {
    setReport(null);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function save(event) {
    event.preventDefault();
    setBusy('save');
    try {
      await api('/admin/expenses', { method: 'POST', role: 'admin', body: { ...form, amount: Number(form.amount), branch: wide ? form.branch : admin?.branch } });
      setForm({ ...form, amount: '', note: '' });
      await load();
      toast.success('Cash entry saved.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy('');
    }
  }

  async function remove(id) {
    setBusy(id);
    try {
      await api(`/admin/expenses/${encodeURIComponent(id)}`, { method: 'DELETE', role: 'admin' });
      await load();
      toast.success('Cash entry removed.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy('');
    }
  }

  async function download() {
    setBusy('download');
    try {
      await downloadApi(`/admin/expenses/export?${query}`, `srk-expenses-${period === 'month' ? month : day}.xlsx`);
      toast.success('Excel file downloaded.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy('');
    }
  }

  const totals = report?.totals;
  const cards = [
    ['Cash sales', totals ? formatINR(totals.cashSales) : '—'],
    ['Cash received', totals ? formatINR(totals.received) : '—'],
    ['Cash given', totals ? formatINR(totals.given) : '—'],
    ['Cash taken', totals ? formatINR(totals.taken) : '—'],
    ['Counter cash', totals ? formatINR(totals.counterCash) : '—'],
  ];

  return (
    <AdminLayout title="Expenses">
      <section className="card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Counter cash</h2>
            <p className="mt-1 text-sm text-rose-900/60">Record cash received, cash given, and cash taken when the owner is away and the counter is with the assistant.</p>
          </div>
          <BusyButton busy={busy === 'download'} className="btn" type="button" onClick={download}>{busy === 'download' ? 'Preparing…' : 'Download Excel'}</BusyButton>
        </div>
        <div className="mt-4">
          <PeriodBar period={period} setPeriod={setPeriod} day={day} setDay={setDay} month={month} setMonth={setMonth} branch={branch} setBranch={setBranch} branches={branches} wide={wide} />
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, value]) => (
          <article className="card p-4" key={label}><p className="text-sm text-rose-900/50">{label}</p><strong className="text-xl">{value}</strong></article>
        ))}
      </div>
      <div className="grid items-start gap-3 lg:grid-cols-[0.9fr_1.1fr]">
        <form className="card p-4" onSubmit={save}>
          <h2 className="font-semibold">Add cash entry</h2>
          <label className="field mt-3">Type
            <select className="input" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
              <option value="received">Cash received</option>
              <option value="given">Cash given</option>
              <option value="taken">Cash taken</option>
            </select>
          </label>
          <label className="field mt-3">Amount<input className="input" type="number" min="1" required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
          {wide && (
            <label className="field mt-3">Branch
              <select className="input" value={form.branch} onChange={(event) => setForm({ ...form, branch: event.target.value })}>
                {(branches || []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
          )}
          <label className="field mt-3">Note<input className="input" placeholder="Owner took cash, paid for packing, received cash from owner" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></label>
          <BusyButton busy={busy === 'save'} className="btn mt-3" type="submit">{busy === 'save' ? 'Saving…' : 'Save entry'}</BusyButton>
        </form>
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">Entries</h2>
          {!report && <p className="text-sm text-rose-900/60">Loading cash entries…</p>}
          {report && report.expenses.length === 0 && <p className="text-sm text-rose-900/60">No cash entries for this {period === 'month' ? 'month' : 'day'}.</p>}
          <div className="grid gap-2">
            {(report?.expenses || []).map((entry) => (
              <article className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-rose-100 p-3" key={entry.id}>
                <div>
                  <strong>{TYPE_LABEL[entry.type]} · {formatINR(entry.amount)}</strong>
                  <p className="text-sm text-rose-900/60">{entry.note || 'No note'}</p>
                  <p className="text-xs text-rose-900/40">{entry.date} · {entry.createdByName || 'Staff'} · {entry.branch}</p>
                </div>
                <BusyButton busy={busy === entry.id} className="btn-ghost btn-sm" type="button" onClick={() => remove(entry.id)}>{busy === entry.id ? 'Removing…' : 'Remove'}</BusyButton>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
