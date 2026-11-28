import { useEffect, useState } from 'react';
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Circle,
  Mail,
  Pencil,
  Phone,
  Plus,
  X,
} from 'lucide-react';
import { leadsApi } from '../services/api';
import { formatDate, LEAD_STATUSES, STATUS_STYLES } from '../constants/leads';

export default function LeadDetailDrawer({ leadId, onClose, onEdit, onLeadUpdated }) {
  const [lead, setLead] = useState(null);
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [savingFollowUp, setSavingFollowUp] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!leadId) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    leadsApi
      .getById(leadId)
      .then((res) => {
        if (!cancelled) {
          setLead(res.data.lead);
          setFollowUps(res.data.followUps);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load lead details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [leadId]);

  if (!leadId) return null;

  const handleStatusChange = async (newStatus) => {
    if (!lead) return;
    try {
      const res = await leadsApi.updateStatus(lead.id, newStatus);
      setLead(res.data.lead);
      onLeadUpdated();
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    }
  };

  const handleAddFollowUp = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    setSavingFollowUp(true);
    setError('');
    try {
      const res = await leadsApi.addFollowUp(lead.id, {
        note: note.trim(),
        dueDate: dueDate || null,
      });
      setFollowUps((prev) => [res.data.followUp, ...prev]);
      if (dueDate) {
        setLead((prev) => (prev ? { ...prev, followUpDate: dueDate } : prev));
        onLeadUpdated();
      }
      setNote('');
      setDueDate('');
    } catch (err) {
      setError(err.message || 'Failed to add follow-up.');
    } finally {
      setSavingFollowUp(false);
    }
  };

  const handleToggleFollowUp = async (item) => {
    try {
      const res = await leadsApi.toggleFollowUp(lead.id, item.id, !item.completed);
      setFollowUps((prev) =>
        prev.map((f) => (f.id === item.id ? res.data.followUp : f))
      );
    } catch (err) {
      setError(err.message || 'Failed to update follow-up.');
    }
  };

  const badgeStyle = lead ? STATUS_STYLES[lead.status] || STATUS_STYLES.New : STATUS_STYLES.New;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Lead Profile &amp; Follow-Ups</h2>
          <div className="flex items-center gap-2">
            {lead && (
              <button
                type="button"
                onClick={() => onEdit(lead)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && <p className="text-sm text-slate-500">Loading profile...</p>}
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {lead && !loading && (
            <>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{lead.fullName}</h3>
                    <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-0.5">
                      <Building2 className="w-4 h-4 text-slate-400" />
                      {lead.companyName}
                    </p>
                  </div>
                  <select
                    value={lead.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className={`text-xs font-semibold rounded-full px-3 py-1 cursor-pointer ${badgeStyle.badge}`}
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s} className="bg-white text-slate-800">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-600 pt-2 border-t border-slate-200">
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{lead.email}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{lead.phone}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Next Follow-up: {formatDate(lead.followUpDate)}</span>
                  </p>
                  <p className="text-slate-500">
                    Source: <span className="font-medium text-slate-700">{lead.leadSource}</span>
                  </p>
                </div>

                {lead.notes && (
                  <p className="text-xs text-slate-600 bg-white rounded-lg p-3 border border-slate-200">
                    {lead.notes}
                  </p>
                )}
              </div>

              {/* Add Follow-up Form */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">Schedule Follow-Up</h4>
                <form onSubmit={handleAddFollowUp} className="space-y-3">
                  <textarea
                    rows={2}
                    required
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add a call summary or next follow-up action..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="flex items-center gap-2.5">
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="submit"
                      disabled={savingFollowUp}
                      className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {savingFollowUp ? 'Adding...' : 'Add Follow-Up'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Follow-up History */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-3">
                  Follow-Up Timeline ({followUps.length})
                </h4>
                {followUps.length === 0 ? (
                  <p className="text-xs text-slate-500">No follow-ups logged yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {followUps.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleFollowUp(item)}
                          title={item.completed ? 'Mark pending' : 'Mark completed'}
                          className="mt-0.5 text-slate-400 hover:text-emerald-600 cursor-pointer"
                        >
                          {item.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm ${
                              item.completed ? 'line-through text-slate-400' : 'text-slate-800'
                            }`}
                          >
                            {item.note}
                          </p>
                          <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                            {item.dueDate && <span>Due: {formatDate(item.dueDate)}</span>}
                            <span>Logged: {formatDate(item.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
