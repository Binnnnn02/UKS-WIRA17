import { AlertCircle, LoaderCircle } from 'lucide-react';

export function LoadingNotice() {
  return <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={18} /> Memuat data UKS…</div>;
}

export function ErrorNotice({ message, onRetry }) {
  return <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-800"><AlertCircle size={22} /><p>{message}</p>{onRetry && <button className="button-secondary" onClick={onRetry}>Coba lagi</button>}</div>;
}
