import { useMemo, useState } from 'react';
import { CheckCircle2, Download, Pencil, Plus, RotateCcw, Search, Trash2, XCircle } from 'lucide-react';
import { formatDate, requestStatuses, requestTypes } from '../lib/formatters.js';

const statusBadges = {
  Menunggu: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  Diberikan: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  Dipinjam: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  Dikembalikan: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  Ditolak: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
};

export default function MedicineRequestsPage({ requests, onAdd, onEdit, onDelete, onStatusChange }) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = useMemo(() => requests.filter((req) => {
    const text = `${req.studentName} ${req.className} ${req.medicineName} ${req.reason} ${req.officer}`.toLowerCase();
    return (
      text.includes(search.toLowerCase()) &&
      (typeFilter === 'ALL' || req.requestType === typeFilter) &&
      (statusFilter === 'ALL' || req.status === statusFilter)
    );
  }), [requests, search, typeFilter, statusFilter]);

  const exportCsv = () => {
    const columns = [
      { label: 'Waktu', value: (r) => formatDate(r.datetime, true) },
      { label: 'Jenis layanan', value: (r) => r.requestType },
      { label: 'Nama siswa', value: (r) => r.studentName },
      { label: 'Kelas', value: (r) => r.className },
      { label: 'Obat / Alkes', value: (r) => r.medicineName },
      { label: 'Jumlah', value: (r) => `${r.quantity} ${r.unit}` },
      { label: 'Keperluan', value: (r) => r.reason },
      { label: 'Petugas', value: (r) => r.officer },
      { label: 'Status', value: (r) => r.status },
      { label: 'Catatan', value: (r) => r.notes || '-' },
    ];
    const quote = (value) => {
      const text = String(value ?? '');
      const safeText = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
      return `"${safeText.replaceAll('"', '""')}"`;
    };
    const rows = [
      columns.map(({ label }) => quote(label)).join(','),
      ...filtered.map((req) => columns.map(({ value }) => quote(value(req))).join(',')),
    ];
    const url = URL.createObjectURL(new Blob(['\ufeff', rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `permintaan-peminjaman-obat-uks-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Permintaan & Peminjaman Obat</h2>
          <p className="mt-1 text-sm text-slate-500">Catat siswa yang meminta obat atau meminjam alkes UKS beserta pengembaliannya.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="button-secondary" disabled={!filtered.length} onClick={exportCsv}>
            <Download size={16} /> Spreadsheet (.csv)
          </button>
          <button className="button-primary" onClick={onAdd}>
            <Plus size={17} /> Catat permintaan
          </button>
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative sm:col-span-2">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
          <input
            aria-label="Cari permintaan obat"
            className="form-input pl-10"
            placeholder="Cari siswa, kelas, obat, keperluan, atau petugas…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <select aria-label="Filter jenis layanan" className="form-input" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
          <option value="ALL">Semua layanan</option>
          {requestTypes.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <select aria-label="Filter status permintaan" className="form-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="ALL">Semua status</option>
          {requestStatuses.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                {['Waktu & layanan', 'Siswa & kelas', 'Obat / alkes', 'Keperluan', 'Status', 'Aksi'].map((item) => (
                  <th className="px-4 py-3.5 font-bold" key={item}>{item}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((req) => (
                <tr className="align-top hover:bg-slate-50/70" key={req.id}>
                  <td className="px-4 py-4 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">{formatDate(req.datetime, true)}</p>
                    <span className={`mt-1.5 inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${req.requestType === 'Peminjaman Alkes / Obat' ? 'bg-sky-50 text-sky-700' : 'bg-teal-50 text-teal-700'}`}>
                      {req.requestType}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-bold text-slate-900">{req.studentName}</p>
                    <p className="mt-1 text-xs text-slate-500">{req.className} · {req.officer}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-bold text-slate-800">{req.medicineName}</p>
                    <p className="mt-1 text-xs font-semibold text-teal-700">{req.quantity} {req.unit}</p>
                  </td>
                  <td className="max-w-56 px-4 py-4 text-xs leading-relaxed text-slate-600">
                    <p>{req.reason}</p>
                    {req.notes && <p className="mt-1 text-slate-400">Catatan: {req.notes}</p>}
                  </td>
                  <td className="px-4 py-4">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${statusBadges[req.status] || 'bg-slate-100 text-slate-700'}`}>
                      {req.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <div className="flex items-center gap-1">
                      {req.status === 'Menunggu' && (
                        <>
                          <button
                            className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                            title={req.requestType === 'Peminjaman Alkes / Obat' ? 'Setujui & Pinjamkan' : 'Setujui & Berikan'}
                            aria-label={`Setujui ${req.studentName}`}
                            onClick={() => onStatusChange(req, req.requestType === 'Peminjaman Alkes / Obat' ? 'Dipinjam' : 'Diberikan')}
                          >
                            <CheckCircle2 size={16} />
                          </button>
                          <button
                            className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                            title="Tolak permintaan"
                            aria-label={`Tolak ${req.studentName}`}
                            onClick={() => onStatusChange(req, 'Ditolak')}
                          >
                            <XCircle size={16} />
                          </button>
                        </>
                      )}
                      {req.status === 'Dipinjam' && (
                        <button
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100"
                          title="Tandai sudah dikembalikan"
                          onClick={() => onStatusChange(req, 'Dikembalikan')}
                        >
                          <RotateCcw size={14} /> Kembalikan
                        </button>
                      )}
                      <button className="rounded-lg p-2 text-slate-500 hover:bg-teal-50 hover:text-teal-700" aria-label={`Ubah ${req.studentName}`} onClick={() => onEdit(req)}>
                        <Pencil size={16} />
                      </button>
                      <button className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700" aria-label={`Hapus ${req.studentName}`} onClick={() => onDelete(req)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="p-12 text-center text-sm text-slate-400">Belum ada catatan permintaan atau peminjaman obat yang cocok.</p>
        )}
      </section>
    </div>
  );
}
