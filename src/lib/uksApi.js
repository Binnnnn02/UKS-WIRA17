import { supabase, isSupabaseConfigured } from './supabase.js';

const patientFields = 'id,name,class_name,activity,datetime,complaint,treatment,med_used,officer,status';
const medFields = 'id,name,category,stock,unit,expiry';
const requestFields = 'id,student_name,class_name,medicine_id,medicine_name,quantity,unit,request_type,reason,datetime,officer,status,notes';
const fromPatient = ({ class_name, med_used, ...row }) => ({ ...row, className: class_name, medUsed: med_used });
const toPatient = ({ className, medUsed, ...row }) => ({ ...row, class_name: className, med_used: medUsed || null });
const fromRequest = ({ student_name, class_name, medicine_id, medicine_name, request_type, ...row }) => ({
  ...row,
  studentName: student_name,
  className: class_name,
  medicineId: medicine_id,
  medicineName: medicine_name,
  requestType: request_type,
});
const toRequest = ({ studentName, className, medicineId, medicineName, requestType, notes, ...row }) => ({
  ...row,
  student_name: studentName,
  class_name: className,
  medicine_id: medicineId || null,
  medicine_name: medicineName,
  request_type: requestType,
  notes: notes || null,
});

function requireBackend() {
  if (!isSupabaseConfigured) throw new Error('Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY pada file .env.');
}

export const uksApi = {
  async getPatients() {
    requireBackend();
    const { data, error } = await supabase.from('patients').select(patientFields).order('datetime', { ascending: false });
    if (error) throw error;
    return data.map(fromPatient);
  },
  async savePatient(patient) {
    requireBackend();
    const { id, ...payload } = toPatient(patient);
    const query = id ? supabase.from('patients').update(payload).eq('id', id) : supabase.from('patients').insert(payload);
    const { error } = await query;
    if (error) throw error;
  },
  async deletePatient(id) {
    requireBackend();
    const { error } = await supabase.from('patients').delete().eq('id', id);
    if (error) throw error;
  },
  async getMedicines() {
    requireBackend();
    const { data, error } = await supabase.from('medicines').select(medFields).order('name');
    if (error) throw error;
    return data;
  },
  async saveMedicine(medicine) {
    requireBackend();
    const { id, ...payload } = medicine;
    const query = id ? supabase.from('medicines').update(payload).eq('id', id) : supabase.from('medicines').insert(payload);
    const { error } = await query;
    if (error) throw error;
  },
  async updateStock(id, stock) {
    requireBackend();
    const { error } = await supabase.from('medicines').update({ stock }).eq('id', id);
    if (error) throw error;
  },
  async deleteMedicine(id) {
    requireBackend();
    const { error } = await supabase.from('medicines').delete().eq('id', id);
    if (error) throw error;
  },
  async getMedicineRequests() {
    requireBackend();
    const { data, error } = await supabase.from('medicine_requests').select(requestFields).order('datetime', { ascending: false });
    if (error) throw error;
    return data.map(fromRequest);
  },
  async saveMedicineRequest(request) {
    requireBackend();
    const { id, ...payload } = toRequest(request);
    const query = id
      ? supabase.from('medicine_requests').update(payload).eq('id', id)
      : supabase.from('medicine_requests').insert(payload);
    const { error } = await query;
    if (error) throw error;
  },
  async deleteMedicineRequest(id) {
    requireBackend();
    const { error } = await supabase.from('medicine_requests').delete().eq('id', id);
    if (error) throw error;
  },
};
