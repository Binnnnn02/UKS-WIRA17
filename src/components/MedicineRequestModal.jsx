import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getMedicineStatus, requestStatuses, requestTypes, schoolClasses } from '../lib/formatters.js';

const getInitialForm = (medicines) => {
  const available = medicines.find((m) => m.stock > 0 && getMedicineStatus(m).code !== 'EXPIRED') || medicines[0];
  return {
    studentName: '',
    className: '',
    medicineId: available?.id || '',
    medicineName: available?.name || '',
    quantity: 1,
    unit: available?.unit || 'Pcs',
    requestType: requestTypes[0],
    reason: '',
    datetime: new Date().toISOString().slice(0, 16),
    officer: 'PMR Wira 17',
    status: 'Diberikan',
    notes: '',
  };
};

export default function MedicineRequestModal({ request, medicines, onClose, onSave, busy }) {
  const [form, setForm] = useState(() => getInitialForm(medicines));

  useEffect(() => {
    if (request) {
      setForm({
        ...getInitialForm(medicines),
        ...request,
        datetime: request.datetime?.slice(0, 16) || new Date().toISOString().slice(0, 16),
        notes: request.notes || '',
      });
    } else {
      setForm(getInitialForm(medicines));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => {
      if (name === 'requestType' && !request?.id) {
        return {
          ...current,
          requestType: value,
          status: value === 'Peminjaman Alkes / Obat' ? 'Dipinjam' : 'Diberikan',
        };
      }
      return { ...current, [name]: value };
    });
  };

  const handleMedicineChange = (event) => {
    const selectedId = event.target.value;
    const med = medicines.find((item) => item.id === selectedId);
    setForm((current) => ({
      ...current,
      medicineId: selectedId,
      medicineName: med?.name || '',
      unit: med?.unit || 'Pcs',
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    onSave({
      ...form,
      quantity: Math.max(1, Number(form.quantity) || 1),
      ...(request?.id ? { id: request.id } : {}),
    });
  };

  const classOptions = form.className && !schoolClasses.includes(form.className)
    ? [form.className, ...schoolClasses]
    : schoolClasses;

  const selectedMed = medicines.find((item) => item.id === form.medicineId);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="request-modal-title" className="modal-card max-w-2xl">
        <header className="flex items-center justify-between bg-teal-700 px-6 py-4 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-100">Layanan obat & alkes siswa</p>
            <h2 id="request-modal-title" className="text-lg font-bold">
              {request ? 'Ubah permintaan / peminjaman' : 'Catat permintaan / peminjaman obat'}
            </h2>
          </div>
          <button aria-label="Tutup" className="rounded-lg p-2 hover:bg-white/15" onClick={onClose}>
            <X size={20} />
          </button>
        </header>

        <form onSubmit={submit} className="max-h-[78vh] space-y-4 overflow-y-auto p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="form-label">
              Jenis layanan
              <select className="form-input" name="requestType" value={form.requestType} onChange={update}>
                {requestTypes.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="form-label">
              Tanggal & waktu
              <input className="form-input" type="datetime-local" name="datetime" required value={form.datetime} onChange={update} />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="form-label">
              Nama siswa
              <input className="form-input" name="studentName" required value={form.studentName} onChange={update} placeholder="Nama lengkap siswa" />
            </label>
            <label className="form-label">
              Kelas
              <select className="form-input" name="className" required value={form.className} onChange={update}>
                <option value="" disabled>Pilih kelas</option>
                {classOptions.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="form-label sm:col-span-2">
              Obat / alat kesehatan
              <select className="form-input" name="medicineId" required value={form.medicineId} onChange={handleMedicineChange}>
                <option value="" disabled>Pilih dari inventaris</option>
                {medicines.map((med) => {
                  const status = getMedicineStatus(med);
                  const disabled = status.code === 'EXPIRED' && med.id !== request?.medicineId;
                  return (
                    <option key={med.id} value={med.id} disabled={disabled}>
                      {med.name} (Stok: {med.stock} {med.unit}{status.code === 'EXPIRED' ? ' · Kedaluwarsa' : ''})
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="form-label">
              Jumlah ({form.unit})
              <input
                className="form-input"
                type="number"
                name="quantity"
                min="1"
                max={!request?.id && selectedMed ? Math.max(1, selectedMed.stock) : undefined}
                required
                value={form.quantity}
                onChange={update}
              />
            </label>
          </div>

          <label className="form-label">
            Keluhan / keperluan
            <input
              className="form-input"
              name="reason"
              required
              value={form.reason}
              onChange={update}
              placeholder="Contoh: Pusing saat pelajaran, pinjam kotak P3K untuk lomba..."
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="form-label">
              Petugas PMR
              <input className="form-input" name="officer" required value={form.officer} onChange={update} placeholder="Nama petugas PMR" />
            </label>
            <label className="form-label">
              Status
              <select className="form-input" name="status" value={form.status} onChange={update}>
                {requestStatuses.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="form-label">
            Catatan tambahan (opsional)
            <textarea className="form-input" name="notes" rows="2" value={form.notes} onChange={update} placeholder="Misal: Dikembalikan setelah jam olahraga selesai" />
          </label>

          <p className="rounded-xl bg-teal-50 px-3.5 py-2.5 text-xs text-teal-800">
            Stok inventaris otomatis berkurang saat status <strong>Diberikan</strong> atau <strong>Dipinjam</strong>, dan otomatis bertambah kembali saat status diubah menjadi <strong>Dikembalikan</strong>.
          </p>

          <footer className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button type="button" className="button-secondary" onClick={onClose}>Batal</button>
            <button disabled={busy || medicines.length === 0} className="button-primary">
              {busy ? 'Menyimpan…' : 'Simpan data'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
