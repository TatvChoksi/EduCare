import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function AdminManagePage({ section = 'users' }) {
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [standards, setStandards] = useState([]);
  const [tutorId, setTutorId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [stdIdForSubj, setStdIdForSubj] = useState('');

  function loadData() {
    apiClient.get('/admin/users').then((res) => setUsers(res.data?.data || []));
    apiClient.get('/admin/reports').then((res) => setReports(res.data?.data || []));
    apiClient.get('/standards').then((res) => {
      const list = res.data?.data || [];
      setStandards(list);
      if (list[0]) setStdIdForSubj(list[0]._id);
    });
  }

  useEffect(() => {
    loadData();
  }, []);

  async function assignTutor(e) {
    e.preventDefault();
    if (!tutorId || !studentId) {
      toast.error('Select both a tutor and a student.');
      return;
    }
    try {
      await apiClient.post('/admin/assign-tutor', { tutorId, studentId });
      toast.success('Course Captain assigned!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not assign tutor');
    }
  }

  async function toggleActive(userId) {
    try {
      await apiClient.patch(`/admin/users/${userId}/toggle-status`);
      loadData();
      toast.success('User status updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update user status');
    }
  }

  async function createSubject(e) {
    e.preventDefault();
    if (!stdIdForSubj || !subjectName.trim()) {
      toast.error('Select a standard and enter a subject name.');
      return;
    }
    try {
      await apiClient.post('/admin/subjects', { standardId: stdIdForSubj, name: subjectName.trim() });
      setSubjectName('');
      toast.success('Subject created!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create subject');
    }
  }

  async function resolveReport(id, status) {
    try {
      await apiClient.put(`/admin/reports/${id}`, { status });
      loadData();
      toast.success('Report updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resolve report');
    }
  }

  const tutors = users.filter((u) => u.role === 'tutor');
  const students = users.filter((u) => u.role === 'student');

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold capitalize text-white">Admin — {section}</h1>

      {section === 'users' && (
        <>
          <form onSubmit={assignTutor} className="glass-card grid gap-3 rounded-2xl p-5 sm:grid-cols-3">
            <select value={tutorId} onChange={(e) => setTutorId(e.target.value)} className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2.5 text-sm text-white">
              <option value="">Select Tutor</option>
              {tutors.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.email})</option>)}
            </select>
            <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2.5 text-sm text-white">
              <option value="">Select Student</option>
              {students.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.email})</option>)}
            </select>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2 text-sm font-semibold text-white">
              Assign Course Captain
            </button>
          </form>

          <GlassCard hover={false} className="p-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-[#71758C]">
                <tr><th className="py-2">Name</th><th className="py-2">Email</th><th className="py-2">Role</th><th className="py-2">Status</th><th className="py-2">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-white/5">
                    <td className="py-2.5 font-semibold text-white">{u.name}</td>
                    <td className="py-2.5 text-[#A1A1B5]">{u.email}</td>
                    <td className="py-2.5 capitalize text-[#38BDF8]">{u.role}</td>
                    <td className="py-2.5 text-[#A1A1B5]">{u.isActive ? 'Active' : 'Suspended'}</td>
                    <td className="py-2.5">
                      <button onClick={() => toggleActive(u._id)} className="rounded-lg border border-white/10 bg-[#090B18] px-3 py-1 text-xs font-semibold text-white hover:border-[#8B5CF6]">
                        {u.isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </>
      )}

      {(section === 'academics' || section === 'questions') && (
        <form onSubmit={createSubject} className="glass-card grid gap-3 rounded-2xl p-5 sm:grid-cols-3">
          <select value={stdIdForSubj} onChange={(e) => setStdIdForSubj(e.target.value)} className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2.5 text-sm text-white">
            {standards.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <input value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="New subject name..." className="rounded-xl border border-white/10 bg-[#090B18]/80 px-3 py-2.5 text-sm text-white" />
          <button type="submit" className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2 text-sm font-semibold text-white">
            Add Subject
          </button>
        </form>
      )}

      {section === 'moderation' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <GlassCard hover={false} className="p-6 text-sm text-[#71758C]">No reports in moderation queue.</GlassCard>
          ) : (
            reports.map((r) => (
              <GlassCard key={r._id} hover={false} className="flex items-center justify-between p-4 text-sm">
                <div>
                  <div className="font-semibold text-white">{r.reason}</div>
                  <div className="text-xs text-[#A1A1B5]">Type: {r.targetType} · Status: {r.status}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => resolveReport(r._id, 'action_taken')} className="rounded-lg bg-[#FB7185] px-3 py-1 text-xs font-semibold text-white">Hide Content</button>
                  <button onClick={() => resolveReport(r._id, 'dismissed')} className="rounded-lg border border-white/10 px-3 py-1 text-xs font-semibold text-[#A1A1B5]">Dismiss</button>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      )}
    </div>
  );
}
