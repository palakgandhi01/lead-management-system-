import { LayoutGrid, List, RotateCcw, Search } from 'lucide-react';
import { LEAD_SOURCES, LEAD_STATUSES } from '../constants/leads';

export default function LeadFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  source,
  onSourceChange,
  viewMode,
  onViewModeChange,
  onReset,
  totalCount,
}) {
  const hasFilters = Boolean(search.trim() || status !== 'All' || source !== 'All');

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, email, company, phone, or source..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        {/* Dropdown Filters & View Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by lead status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All Statuses</option>
            {LEAD_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by lead source"
            value={source}
            onChange={(e) => onSourceChange(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All Sources</option>
            {LEAD_SOURCES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}

          <div className="inline-flex rounded-lg border border-slate-300 p-0.5 bg-slate-50 ml-auto">
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              title="Table view"
              className={`p-1.5 rounded-md transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('cards')}
              title="Card view"
              className={`p-1.5 rounded-md transition cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick status pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...LEAD_STATUSES].map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => onStatusChange(pill)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                status === pill
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {pill}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-700">{totalCount}</span>{' '}
          {totalCount === 1 ? 'lead' : 'leads'}
        </span>
      </div>
    </section>
  );
}
