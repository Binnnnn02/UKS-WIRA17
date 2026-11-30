import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { activities, patientStatuses, schoolClasses } from '../lib/formatters.js';

const emptyPatient = { name: '', className: '', activity: activities[0], datetime: '', complaint: '', treatment: '', medUsed: '', officer: 'PMR Wira 17', status: patientStatuses[0] };
const inputClass = 'form-input';

export default function PatientModal({ patient, onClose, onSave, busy }) {
  const [form, setForm] = useState(emptyPatient);
  useEffect(() => {
    setForm(patient ? { ...emptyPatient, ...patient, datetime: patient.datetime?.slice(0, 16) || '' } : { ...emptyPatient, datetime: new Date().toISOString().slice(0, 16) });
  }, [patient]);
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = (event) => { event.preventDefault(); onSave({ ...form, ...(patient?.id ? { id: patient.id } : {}) }); };
  const classOptions = patient?.className && !schoolClasses.includes(patient.className)
    ? [patient.className, ...schoolClasses]
    : schoolClasses;

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section role="dialog" aria-modal="true" aria-labelledby="patient-modal-title" className="modal-card max-w-2xl">
      <header className="flex items-center justify-between bg-teal-700 px-6 py-4 text-white"><div><p className="text-xs font-semibold uppercase tracking-widest text-teal-100">Catatan kesehatan siswa</p><h2 id="patient-modal-title" className="text-lg font-bold">{patient ? 'Ubah data pasien' : 'Catat pasien baru'}</h2></div><button aria-label="Tutup" className="rounded-lg p-2 hover:bg-white/15" onClick={onClose}><X size={20} /></button></header>
      <form onSubmit={submit} className="max-h-[78vh] space-y-4 overflow-y-auto p-6">
        <div className="grid gap-4 sm:grid-cols-2"><label className="form-label">Nama siswa<input className={inputClass} name="name" required value={form.name} onChange={update} placeholder="Nama lengkap" /></label><label className="form-label">Kelas<select className={inputClass} name="className" required value={form.className} onChange={update}><option value="" disabled>Pilih kelas</option>{classOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select></label></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="form-label">Kegiatan<select className={inputClass} name="activity" value={form.activity} onChange={update}>{activities.map((item) => <option key={item}>{item}</option>)}</select></label><label className="form-label">Tanggal dan waktu<input className={inputClass} type="datetime-local" name="datetime" required value={form.datetime} onChange={update} /></label></div>
        <label className="form-label">Keluhan<input className={inputClass} name="complaint" required value={form.complaint} onChange={update} placeholder="Keluhan atau kondisi awal" /></label>
        <label className="form-label">Penanganan<textarea className={inputClass} name="treatment" required rows="3" value={form.treatment} onChange={update} placeholder="Tindakan yang diberikan petugas" /></label>
        <label className="form-label">Obat yang diberikan (opsional)<input className={inputClass} name="medUsed" value={form.medUsed} onChange={update} placeholder="Nama obat dan jumlah" /></label>
        <footer className="flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" className="button-secondary" onClick={onClose}>Batal</button><button disabled={busy} className="button-primary">{busy ? 'Menyimpan…' : 'Simpan catatan'}</button></footer>
      </form>
    </section>
  </div>;
}
