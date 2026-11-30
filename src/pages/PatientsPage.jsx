import { useMemo, useState } from 'react';
import { Download, FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { formatDate, patientStatuses, activities } from '../lib/formatters.js';

export default function PatientsPage({ patients, onAdd, onEdit, onDelete, onStatusChange }) {
  const [search, setSearch] = useState('');
  const [activity, setActivity] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const filtered = useMemo(() => patients.filter((patient) => {
    const text = `${patient.name} ${patient.className} ${patient.complaint} ${patient.officer}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (activity === 'ALL' || patient.activity === activity) && (status === 'ALL' || patient.status === status);
  }), [patients, search, activity, status]);
  const exportColumns = [
    { label: 'Waktu masuk', value: (patient) => formatDate(patient.datetime, true) },
    { label: 'Kegiatan', value: (patient) => patient.activity },
    { label: 'Nama siswa', value: (patient) => patient.name },
    { label: 'Kelas', value: (patient) => patient.className },
    { label: 'Keluhan', value: (patient) => patient.complaint },
    { label: 'Penanganan', value: (patient) => patient.treatment },
    { label: 'Obat', value: (patient) => patient.medUsed || 'Tanpa obat' },
    { label: 'Petugas', value: (patient) => patient.officer },
    { label: 'Status', value: (patient) => patient.status },
  ];
  const exportCsv = () => {
    const quote = (value) => {
      const text = String(value ?? '');
      const safeText = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
      return `"${safeText.replaceAll('"', '""')}"`;
    };
    const rows = [exportColumns.map(({ label }) => quote(label)).join(','), ...filtered.map((patient) => exportColumns.map(({ value }) => quote(value(patient))).join(','))];
    const url = URL.createObjectURL(new Blob(['\ufeff', rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `laporan-pasien-uks-${new Date().toISOString().slice(0, 10)}.csv`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const exportPdf = async () => {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(14); pdf.text('Laporan Penanganan Pasien UKS', 12, 15);
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9);
    pdf.text(`PMR Wira 17 · ${filtered.length} pasien · dibuat ${formatDate(new Date())}`, 12, 22);
    autoTable(pdf, {
      startY: 27,
      head: [exportColumns.map(({ label }) => label)],
      body: filtered.map((patient) => exportColumns.map(({ value }) => String(value(patient) ?? ''))),
      margin: { left: 12, right: 12, bottom: 12 },
      styles: { font: 'helvetica', fontSize: 7, cellPadding: 1.8, overflow: 'linebreak', valign: 'top' },
      headStyles: { fillColor: [15, 118, 110], textColor: 255, fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 23 }, 1: { cellWidth: 24 }, 2: { cellWidth: 29 }, 3: { cellWidth: 14 }, 4: { cellWidth: 36 }, 5: { cellWidth: 55 }, 6: { cellWidth: 32 }, 7: { cellWidth: 28 }, 8: { cellWidth: 31 } },
    });
    const pageCount = pdf.getNumberOfPages();
    for (let page = 1; page <= pageCount; page += 1) {
      pdf.setPage(page); pdf.setFontSize(8); pdf.setTextColor(100);
      pdf.text(`Halaman ${page} dari ${pageCount}`, pdf.internal.pageSize.getWidth() - 12, pdf.internal.pageSize.getHeight() - 5, { align: 'right' });
    }
    pdf.save(`laporan-pasien-uks-${new Date().toISOString().slice(0, 10)}.pdf`);
  };
  return <div className="space-y-5"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-2xl font-extrabold text-slate-900">Pencatatan pasien</h2><p className="mt-1 text-sm text-slate-500">Catatan penanganan siswa oleh PMR Wira 17.</p></div><div className="flex flex-wrap gap-2"><button className="button-secondary" disabled={!filtered.length} onClick={exportCsv}><Download size={16} /> Spreadsheet (.csv)</button><button className="button-secondary" disabled={!filtered.length} onClick={exportPdf}><FileText size={16} /> PDF</button><button className="button-primary" onClick={onAdd}><Plus size={17} /> Tambah pasien</button></div></div>
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4"><label className="relative sm:col-span-2"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} /><input aria-label="Cari pasien" className="form-input pl-10" placeholder="Cari nama, kelas, keluhan, atau petugas…" value={search} onChange={(event) => setSearch(event.target.value)} /></label><select aria-label="Filter kegiatan" className="form-input" value={activity} onChange={(event) => setActivity(event.target.value)}><option value="ALL">Semua kegiatan</option>{activities.map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Filter status" className="form-input" value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">Semua status</option>{patientStatuses.map((item) => <option key={item}>{item}</option>)}</select></div>
    <section id="print-area" className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-sm"><thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr>{['Waktu & kegiatan', 'Siswa & kelas', 'Keluhan', 'Penanganan & obat', 'Status', 'Aksi'].map((item) => <th className="px-4 py-3.5 font-bold" key={item}>{item}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((patient) => <tr className="align-top hover:bg-slate-50/70" key={patient.id}><td className="px-4 py-4 text-xs text-slate-600"><p className="font-semibold text-slate-800">{formatDate(patient.datetime, true)}</p><p className="mt-1">{patient.activity}</p></td><td className="px-4 py-4"><p className="font-bold text-slate-900">{patient.name}</p><p className="mt-1 text-xs text-slate-500">{patient.className} · {patient.officer}</p></td><td className="max-w-48 px-4 py-4 text-xs leading-relaxed text-slate-600">{patient.complaint}</td><td className="max-w-56 px-4 py-4 text-xs leading-relaxed text-slate-600">{patient.treatment}<p className="mt-1 font-semibold text-teal-700">{patient.medUsed || 'Tanpa obat'}</p></td><td className="px-4 py-4"><select aria-label={`Status ${patient.name}`} className="max-w-48 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold" value={patient.status} onChange={(event) => onStatusChange(patient, event.target.value)}>{patientStatuses.map((item) => <option key={item}>{item}</option>)}</select></td><td className="whitespace-nowrap px-4 py-4"><button className="rounded-lg p-2 text-slate-500 hover:bg-teal-50 hover:text-teal-700" aria-label={`Ubah ${patient.name}`} onClick={() => onEdit(patient)}><Pencil size={16} /></button><button className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700" aria-label={`Hapus ${patient.name}`} onClick={() => onDelete(patient)}><Trash2 size={16} /></button></td></tr>)}</tbody></table></div>{filtered.length === 0 && <p className="p-12 text-center text-sm text-slate-400">Tidak ada data pasien yang cocok dengan pencarian.</p>}</section></div>;
}
