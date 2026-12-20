import React, { useState } from 'react';
import { useToast } from './Toast';

export function Spinner({ className = 'h-4 w-4' }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} aria-hidden="true" />;
}

export function BusyButton({ busy, children, className = 'btn', disabled, ...props }) {
  return (
    <button className={className} disabled={busy || disabled} {...props}>
      {busy ? <Spinner /> : null}
      {children}
    </button>
  );
}

export function useBusyAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function run(task, success) {
    if (busy) return undefined;
    setBusy(true);
    try {
      const result = await task();
      if (success) toast.success(typeof success === 'function' ? success(result) : success);
      return result;
    } catch (error) {
      toast.error(error.message || 'Something went wrong.');
      throw error;
    } finally {
      setBusy(false);
    }
  }

  return { busy, run, toast };
}
