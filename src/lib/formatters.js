export const patientStatuses = ['Dalam Perawatan di UKS', 'Kembali ke Kelas', 'Dijemput Orang Tua', 'Dirujuk ke Puskesmas/RS'];
export const activities = ['Upacara Bendera', 'Lomba/Classmeeting', 'HUT Sekolah', 'Ekstrakurikuler', 'KBM Harian', 'Kegiatan Besar Lainnya'];
export const medicineCategories = ['Obat Oral', 'Obat Luar', 'P3K / Alat Medis'];
export const medicineUnits = ['Tablet', 'Sachet', 'Botol', 'Tube', 'Roll', 'Kotak', 'Pcs'];
export const requestTypes = ['Pemberian / Minta Obat', 'Peminjaman Alkes / Obat'];
export const requestStatuses = ['Menunggu', 'Diberikan', 'Dipinjam', 'Dikembalikan', 'Ditolak'];
export const schoolClasses = [
  'X-RPL', 'X-BR 1', 'X-BR 2', 'X-AK 1', 'X-AK 2', 'X-MP',
  'XI-RPL 1', 'XI-RPL 2', 'XI-AK 1', 'XI-AK 2', 'XI-MP', 'XI-BR',
  'XII-RPL 1', 'XII-RPL 2', 'XII-AK 1', 'XII-AK 2', 'XII-MP', 'XII-BR',
];

export function formatDate(value, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  return new Intl.DateTimeFormat('id-ID', withTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

export function getMedicineStatus(medicine) {
  const days = Math.ceil((new Date(`${medicine.expiry}T23:59:59`) - new Date()) / 86400000);
  if (days < 0) return { code: 'EXPIRED', label: 'Kedaluwarsa', className: 'bg-rose-50 text-rose-700 ring-rose-200' };
  if (days <= 90) return { code: 'NEAR_EXP', label: `${days} hari menuju kedaluwarsa`, className: 'bg-orange-50 text-orange-700 ring-orange-200' };
  if (medicine.stock <= 10) return { code: 'LOW_STOCK', label: 'Stok menipis', className: 'bg-amber-50 text-amber-700 ring-amber-200' };
  return { code: 'SAFE', label: 'Aman', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
}
