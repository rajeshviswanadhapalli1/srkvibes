import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import StoreLayout from '../components/StoreLayout';
import Icon from '../components/Icons';
import { useStore } from '../context/StoreContext';

export function AboutPage() {
  const { settings, branches } = useStore();
  const { branchSlug } = useParams();
  const branch = (branches || []).find((item) => item.id === branchSlug);
  return (
    <StoreLayout>
      <div className="page-wrap">
        <section className="card grid overflow-hidden lg:grid-cols-2">
          <div className="p-6 sm:p-10">
            <h1 className="font-display text-4xl">About {branch?.name || 'SRK Vibes'}</h1>
            <p className="mt-4 leading-7 text-rose-900/70">We design photo frames, soft toys, hampers and festive collections. Every order keeps the size and colour you choose, whether it is packed for a doorstep or a counter sale.</p>
          </div>
          {settings.aboutImage ? <img className="h-64 w-full object-cover lg:h-full" alt="Gift hamper" src={settings.aboutImage} /> : <div className="h-64 bg-rose-50 lg:h-full" />}
        </section>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {['Premium quality', 'Customer first', 'Always with you'].map((title) => (
            <article className="card p-5" key={title}><h2 className="font-display text-2xl">{title}</h2><p className="mt-2 text-sm text-rose-900/60">Packed with the same care online and in the shop.</p></article>
          ))}
        </div>
      </div>
    </StoreLayout>
  );
}

export function ContactPage() {
  const { settings } = useStore();
  const [sent, setSent] = useState(false);
  return (
    <StoreLayout>
      <div className="page-wrap grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h1 className="font-display text-4xl">Get in Touch</h1>
          <p className="mt-4 flex items-center gap-2"><Icon name="phone" /> {settings.phone}</p>
          <p className="mt-2 flex items-center gap-2"><Icon name="mail" /> {settings.email}</p>
          <p className="mt-2 flex items-center gap-2"><Icon name="pin" /> {settings.address}</p>
        </div>
        <form className="card p-6" onSubmit={(event) => { event.preventDefault(); setSent(true); }}>
          <label className="field">Name<input className="input" required /></label>
          <label className="field mt-3">Email<input className="input" type="email" required /></label>
          <label className="field mt-3">Message<textarea className="input" rows={5} required /></label>
          <button className="btn mt-4" type="submit">Send message</button>
          {sent && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Message received. We will reply shortly.</p>}
        </form>
      </div>
    </StoreLayout>
  );
}

export function FaqPage() {
  const { faqs } = useStore();
  const [open, setOpen] = useState(0);
  return (
    <StoreLayout>
      <div className="page-wrap">
        <h1 className="font-display text-4xl">Frequently Asked Questions</h1>
        <p className="mb-6 text-rose-900/60">Find answers to common questions</p>
        {faqs.map((item, index) => (
          <div className="card mb-3 overflow-hidden" key={item.q}>
            <button className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold" type="button" onClick={() => setOpen(open === index ? -1 : index)}>
              {item.q} <span>{open === index ? '−' : '+'}</span>
            </button>
            {open === index && <p className="px-5 pb-4 text-sm leading-6 text-rose-900/70">{item.a}</p>}
          </div>
        ))}
      </div>
    </StoreLayout>
  );
}

export function PrivacyPage() {
  return (
    <StoreLayout>
      <div className="page-wrap card p-6 sm:p-8">
        <h1 className="font-display text-4xl">Privacy Policy</h1>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-7 text-rose-900/70">
          <li>We collect your name, phone, email, delivery address and the size and colour of each gift you order.</li>
          <li>We use those details to prepare, pack and deliver the order.</li>
          <li>Payment and courier partners receive only what they need to complete the order.</li>
          <li>Your account, cart and orders are stored securely on the SRK Vibes server.</li>
        </ol>
      </div>
    </StoreLayout>
  );
}

export function TermsPage() {
  return (
    <StoreLayout>
      <div className="page-wrap card p-6 sm:p-8">
        <h1 className="font-display text-4xl">Terms & Conditions</h1>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-7 text-rose-900/70">
          <li>Using the shop means you agree to these terms.</li>
          <li>An order is confirmed after you log in and payment succeeds, or after an offline bill is saved.</li>
          <li>Please check the size and colour before you pay. We pack the combination saved on the order.</li>
          <li>Unused standard items can be returned within 7 days.</li>
        </ol>
      </div>
    </StoreLayout>
  );
}
