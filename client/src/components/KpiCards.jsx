import { CheckCircle2, PhoneCall, Sparkles, Users } from 'lucide-react';

export default function KpiCards({ stats, activeStatus, onSelectStatus }) {
  const cards = [
    {
      id: 'All',
      label: 'Total Leads',
      value: stats?.total ?? 0,
      subtitle: `${stats?.upcomingFollowUps ?? 0} upcoming follow-ups`,
      icon: Users,
      iconBg: 'bg-indigo-50 text-indigo-600',
      ring: 'ring-indigo-500',
    },
    {
      id: 'New',
      label: 'New Leads',
      value: stats?.new ?? 0,
      subtitle: 'Awaiting initial outreach',
      icon: Sparkles,
      iconBg: 'bg-sky-50 text-sky-600',
      ring: 'ring-sky-500',
    },
    {
      id: 'Contacted',
      label: 'Contacted Leads',
      value: stats?.contacted ?? 0,
      subtitle: `${stats?.interested ?? 0} marked interested`,
      icon: PhoneCall,
      iconBg: 'bg-amber-50 text-amber-600',
      ring: 'ring-amber-500',
    },
    {
      id: 'Converted',
      label: 'Converted Leads',
      value: stats?.converted ?? 0,
      subtitle: `${stats?.conversionRate ?? 0}% conversion rate`,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600',
      ring: 'ring-emerald-500',
    },
  ];

  return (
    <section aria-label="Lead summary metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const isSelected = activeStatus === card.id;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectStatus(card.id)}
            className={`text-left bg-white rounded-xl p-5 border transition shadow-xs hover:shadow-md cursor-pointer ${
              isSelected ? `border-transparent ring-2 ${card.ring}` : 'border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">{card.label}</span>
              <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${card.iconBg}`}>
                <Icon className="w-5 h-5" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{card.value}</p>
            <p className="mt-1 text-xs text-slate-500">{card.subtitle}</p>
          </button>
        );
      })}
    </section>
  );
}
