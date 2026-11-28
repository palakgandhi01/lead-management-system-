import { Building2, CalendarClock, Eye, Mail, Pencil, Phone, Trash2 } from 'lucide-react';
import { formatDate, isOverdue, LEAD_STATUSES, STATUS_STYLES } from '../constants/leads';

function StatusDropdown({ lead, onStatusChange, updatingId }) {
  const style = STATUS_STYLES[lead.status] || STATUS_STYLES.New;
  return (
    <select
      aria-label={`Change status for ${lead.fullName}`}
      value={lead.status}
      disabled={updatingId === lead.id}
      onChange={(e) => onStatusChange(lead.id, e.target.value)}
      className={`text-xs font-semibold rounded-full px-2.5 py-1 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${style.badge}`}
    >
      {LEAD_STATUSES.map((status) => (
        <option key={status} value={status} className="bg-white text-slate-800">
          {status}
        </option>
      ))}
    </select>
  );
}

export default function LeadTable({
  leads,
  viewMode,
  loading,
  updatingId,
  onStatusChange,
  onView,
  onEdit,
  onDelete,
  onAddLead,
}) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
        Loading leads...
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
        <p className="text-base font-semibold text-slate-800">No leads match your current filters</p>
        <p className="text-sm text-slate-500 mt-1">
          Try clearing your search or add a new lead to grow your pipeline.
        </p>
        <button
          type="button"
          onClick={onAddLead}
          className="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition cursor-pointer"
        >
          + Add New Lead
        </button>
      </div>
    );
  }

  if (viewMode === 'cards') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {leads.map((lead) => {
          const overdue = isOverdue(lead.followUpDate, lead.status);
          return (
            <div
              key={lead.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{lead.fullName}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3.5 h-3.5" />
                      {lead.companyName}
                    </p>
                  </div>
                  <StatusDropdown
                    lead={lead}
                    onStatusChange={onStatusChange}
                    updatingId={updatingId}
                  />
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{lead.email}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{lead.phone}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <CalendarClock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className={overdue ? 'text-rose-600 font-medium' : ''}>
                      Follow-up: {formatDate(lead.followUpDate)}
                      {overdue ? ' (Overdue)' : ''}
                    </span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                  {lead.leadSource}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onView(lead)}
                    title="View details & follow-ups"
                    className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(lead)}
                    title="Edit lead"
                    className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(lead)}
                    title="Delete lead"
                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Lead</th>
              <th className="px-4 py-3 text-left font-semibold">Contact</th>
              <th className="px-4 py-3 text-left font-semibold">Company</th>
              <th className="px-4 py-3 text-left font-semibold">Source</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-left font-semibold">Follow-Up</th>
              <th className="px-4 py-3 text-left font-semibold">Created</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {leads.map((lead) => {
              const overdue = isOverdue(lead.followUpDate, lead.status);
              return (
                <tr key={lead.id} className="hover:bg-slate-50/80 transition">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onView(lead)}
                      className="font-semibold text-slate-900 hover:text-indigo-600 text-left cursor-pointer"
                    >
                      {lead.fullName}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-slate-700 truncate max-w-[200px]">{lead.email}</div>
                    <div className="text-xs text-slate-500 whitespace-nowrap">{lead.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {lead.companyName}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                      {lead.leadSource}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusDropdown
                      lead={lead}
                      onStatusChange={onStatusChange}
                      updatingId={updatingId}
                    />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs">
                    <span className={overdue ? 'text-rose-600 font-semibold' : 'text-slate-600'}>
                      {formatDate(lead.followUpDate)}
                      {overdue ? ' • Overdue' : ''}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
                    {formatDate(lead.createdAt)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onView(lead)}
                        title="View follow-ups & details"
                        className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(lead)}
                        title="Edit lead"
                        className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(lead)}
                        title="Delete lead"
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
