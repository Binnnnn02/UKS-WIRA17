import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Boxes, HandHelping, HeartPulse, LayoutDashboard, Menu, Plus, UsersRound, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from './lib/supabase.js';
import { uksApi } from './lib/uksApi.js';
import DashboardPage from './pages/DashboardPage.jsx';
import PatientsPage from './pages/PatientsPage.jsx';
import InventoryPage from './pages/InventoryPage.jsx';
import MedicineRequestsPage from './pages/MedicineRequestsPage.jsx';
import PatientModal from './components/PatientModal.jsx';
import MedicineModal from './components/MedicineModal.jsx';
import MedicineRequestModal from './components/MedicineRequestModal.jsx';
import { ErrorNotice, LoadingNotice } from './components/Notice.jsx';

const navigation = [
  { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'patients', label: 'Data pasien', icon: UsersRound },
  { id: 'requests', label: 'Permintaan obat', icon: HandHelping },
  { id: 'inventory', label: 'Inventaris', icon: Boxes },
];

const stockOutStatuses = new Set(['Diberikan', 'Dipinjam']);

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [patients, setPatients] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [patientModal, setPatientModal] = useState(null);
  const [medicineModal, setMedicineModal] = useState(null);
  const [requestModal, setRequestModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(''), 3200); };
  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!isSupabaseConfigured) { if (!silent) setLoading(false); return; }
    if (!silent) setLoading(true);
    setError('');
    try {
      const [patientRows, medicineRows, requestRows] = await Promise.all([
        uksApi.getPatients(),
        uksApi.getMedicines(),
        uksApi.getMedicineRequests(),
      ]);
      setPatients(patientRows); setMedicines(medicineRows); setRequests(requestRows);
    } catch (cause) { setError(cause.message || 'Data gagal dimuat dari Supabase.'); }
    finally { if (!silent) setLoading(false); }
  }, []);
  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    const channel = supabase
      .channel('uks-live-data')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'patients' }, () => {
        void loadData({ silent: true });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'medicines' }, () => {
        void loadData({ silent: true });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'medicine_requests' }, () => {
        void loadData({ silent: true });
      })
      .subscribe();

    return () => { void supabase.removeChannel(channel); };
  }, [loadData]);

  useEffect(() => {
    if (!isSupabaseConfigured || patientModal || medicineModal || requestModal || error) return undefined;

    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void loadData({ silent: true });
    };
    const timer = window.setInterval(refreshIfVisible, 8000);
    document.addEventListener('visibilitychange', refreshIfVisible);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [loadData, patientModal, medicineModal, requestModal, error]);

  const savePatient = async (patient) => {
    setSaving(true);
    try { await uksApi.savePatient(patient); setPatientModal(null); await loadData(); notify(patient.id ? 'Catatan pasien diperbarui.' : 'Pasien berhasil dicatat.'); }
    catch (cause) { notify(cause.message || 'Catatan pasien gagal disimpan.'); }
    finally { setSaving(false); }
  };
  const deletePatient = async (patient) => {
    if (!window.confirm(`Hapus catatan pasien ${patient.name}?`)) return;
    try { await uksApi.deletePatient(patient.id); await loadData(); notify('Catatan pasien dihapus.'); }
    catch (cause) { notify(cause.message || 'Catatan pasien gagal dihapus.'); }
  };
  const changePatientStatus = async (patient, status) => {
    try { await uksApi.savePatient({ ...patient, status }); await loadData(); }
    catch (cause) { notify(cause.message || 'Status pasien gagal diperbarui.'); }
  };
  const saveMedicine = async (medicine) => {
    setSaving(true);
    try { await uksApi.saveMedicine(medicine); setMedicineModal(null); await loadData(); notify(medicine.id ? 'Inventaris diperbarui.' : 'Item ditambahkan ke inventaris.'); }
    catch (cause) { notify(cause.message || 'Inventaris gagal disimpan.'); }
    finally { setSaving(false); }
  };
  const deleteMedicine = async (medicine) => {
    if (!window.confirm(`Hapus ${medicine.name} dari inventaris?`)) return;
    try { await uksApi.deleteMedicine(medicine.id); await loadData(); notify('Item inventaris dihapus.'); }
    catch (cause) { notify(cause.message || 'Item gagal dihapus.'); }
  };
  const changeStock = async (medicine, delta) => {
    try { await uksApi.updateStock(medicine.id, Math.max(0, medicine.stock + delta)); await loadData(); }
    catch (cause) { notify(cause.message || 'Stok gagal diperbarui.'); }
  };

  const syncStockForRequest = async (previous, next) => {
    const wasOut = previous ? stockOutStatuses.has(previous.status) : false;
    const isOut = stockOutStatuses.has(next.status);
    const sameMedicine = previous && previous.medicineId === next.medicineId && previous.quantity === next.quantity;

    if (wasOut && isOut && sameMedicine) return;

    // Hitung perubahan stok per medicineId agar aman & akurat
    const adjustments = new Map();
    if (wasOut && previous?.medicineId) {
      adjustments.set(previous.medicineId, (adjustments.get(previous.medicineId) || 0) + previous.quantity);
    }
    if (isOut && next.medicineId) {
      adjustments.set(next.medicineId, (adjustments.get(next.medicineId) || 0) - next.quantity);
    }

    for (const [medId, delta] of adjustments.entries()) {
      if (delta === 0) continue;
      const med = medicines.find((item) => item.id === medId);
      if (!med) continue;
      const targetStock = med.stock + delta;
      if (targetStock < 0) {
        throw new Error(`Stok ${med.name} tidak mencukupi (tersisa ${med.stock} ${med.unit}).`);
      }
      await uksApi.updateStock(medId, targetStock);
    }
  };

  const saveMedicineRequest = async (request) => {
    setSaving(true);
    try {
      const previous = request.id ? requests.find((item) => item.id === request.id) : null;
      await syncStockForRequest(previous, request);
      await uksApi.saveMedicineRequest(request);
      setRequestModal(null);
      await loadData();
      notify(request.id ? 'Data permintaan/peminjaman diperbarui.' : 'Permintaan/peminjaman obat dicatat.');
    } catch (cause) {
      notify(cause.message || 'Permintaan obat gagal disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const changeRequestStatus = async (request, status) => {
    try {
      const next = { ...request, status };
      await syncStockForRequest(request, next);
      await uksApi.saveMedicineRequest(next);
      await loadData();
      notify(status === 'Dikembalikan' ? `${request.medicineName} dikembalikan ke stok.` : `Status diubah menjadi "${status}".`);
    } catch (cause) {
      notify(cause.message || 'Status permintaan gagal diperbarui.');
    }
  };

  const deleteMedicineRequest = async (request) => {
    if (!window.confirm(`Hapus catatan ${request.medicineName} untuk ${request.studentName}?`)) return;
    try {
      await uksApi.deleteMedicineRequest(request.id);
      await loadData();
      notify('Catatan permintaan obat dihapus.');
    } catch (cause) {
      notify(cause.message || 'Catatan gagal dihapus.');
    }
  };

  if (!isSupabaseConfigured) return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4"><section className="max-w-xl rounded-3xl border border-amber-200 bg-white p-8 shadow-lg"><span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700"><AlertTriangle /></span><h1 className="text-2xl font-extrabold text-slate-900">UKS - WIRA 17 siap disambungkan</h1><p className="mt-2 text-sm leading-relaxed text-slate-600">Isi <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_URL</code> dan <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_ANON_KEY</code> pada file <code className="rounded bg-slate-100 px-1">.env</code>, lalu jalankan kembali aplikasi. Langkah database tersedia di <code>supabase/schema.sql</code>.</p></section></main>;
  return <div className="min-h-screen bg-slate-50 lg:flex">
    {mobileMenu && <button aria-label="Tutup menu" className="fixed inset-0 z-30 bg-slate-950/35 lg:hidden" onClick={() => setMobileMenu(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileMenu ? 'translate-x-0' : '-translate-x-full'}`}><div className="flex items-center justify-between border-b border-slate-100 p-6"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-md"><HeartPulse size={22} /></span><div><span className="text-[10px] font-bold uppercase tracking-widest text-teal-700">PMR Wira 17</span><h1 className="font-extrabold leading-tight text-slate-900">UKS 17 - WIRA 17</h1></div></div><button aria-label="Tutup menu" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden" onClick={() => setMobileMenu(false)}><X size={19} /></button></div><nav className="flex-1 space-y-1 px-4 py-6"><p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Menu utama</p>{navigation.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setPage(id); setMobileMenu(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${page === id ? 'bg-teal-700 text-white shadow-md shadow-teal-700/15' : 'text-slate-600 hover:bg-slate-100'}`}><Icon size={18} />{label}</button>)}<p className="mb-3 mt-8 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Aksi cepat</p><div className="space-y-2"><button className="flex w-full items-center gap-3 rounded-xl border border-teal-100 bg-teal-50 px-3.5 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-100" onClick={() => setPatientModal({})}><Plus size={18} />Catat pasien</button><button className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100" onClick={() => setRequestModal({})}><HandHelping size={18} />Permintaan / pinjam obat</button></div></nav></aside>
    <div className="min-w-0 flex-1"><header className="app-topbar sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6 lg:hidden"><button aria-label="Buka menu" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" onClick={() => setMobileMenu(true)}><Menu size={21} /></button><div className="font-bold text-slate-900">UKS - WIRA 17</div><span className="w-9" /></header><main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8"><div className="hidden items-center justify-between lg:flex"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">PMR Wira 17 · Sistem Informasi UKS</p><h1 className="mt-1 text-xl font-extrabold text-slate-900">{navigation.find((item) => item.id === page)?.label}</h1></div><p className="text-sm text-slate-500">{new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date())}</p></div>
      {error ? <ErrorNotice message={error} onRetry={loadData} /> : loading ? <LoadingNotice /> : page === 'dashboard' ? <DashboardPage patients={patients} medicines={medicines} requests={requests} onNavigate={setPage} onAddPatient={() => setPatientModal({})} onAddMedicine={() => setMedicineModal({})} onAddRequest={() => setRequestModal({})} /> : page === 'patients' ? <PatientsPage patients={patients} onAdd={() => setPatientModal({})} onEdit={setPatientModal} onDelete={deletePatient} onStatusChange={changePatientStatus} /> : page === 'requests' ? <MedicineRequestsPage requests={requests} onAdd={() => setRequestModal({})} onEdit={setRequestModal} onDelete={deleteMedicineRequest} onStatusChange={changeRequestStatus} /> : <InventoryPage medicines={medicines} onAdd={() => setMedicineModal({})} onEdit={setMedicineModal} onDelete={deleteMedicine} onStockChange={changeStock} />}
    </main></div>
    {patientModal && <PatientModal patient={patientModal.id ? patientModal : null} onClose={() => setPatientModal(null)} onSave={savePatient} busy={saving} />}
    {medicineModal && <MedicineModal medicine={medicineModal.id ? medicineModal : null} onClose={() => setMedicineModal(null)} onSave={saveMedicine} busy={saving} />}
    {requestModal && <MedicineRequestModal request={requestModal.id ? requestModal : null} medicines={medicines} onClose={() => setRequestModal(null)} onSave={saveMedicineRequest} busy={saving} />}
    {toast && <div role="status" className="fixed bottom-5 right-5 z-[60] max-w-md rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl">{toast}</div>}
  </div>;
}
