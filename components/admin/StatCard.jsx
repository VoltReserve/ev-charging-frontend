const StatCard = ({ label, value, sub, accent, icon: Icon, onClick, className = '' }) => {
  const Tag = onClick ? 'button' : 'div'

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`admin-stat-card group relative w-full overflow-hidden rounded-xl p-5 text-left ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-50 via-white to-teal-50/70" />
      <div className="pointer-events-none absolute -top-10 -right-8 size-28 rounded-full bg-emerald-400/10 blur-2xl transition group-hover:bg-emerald-400/20" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="mono text-[11px] uppercase tracking-widest text-emerald-800/60">{label}</p>
          <p
            className={`mt-2 text-2xl font-bold tracking-tight ${
              accent ? 'text-emerald-700' : 'text-gray-900'
            }`}
          >
            {value}
          </p>
          {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
        </div>

        {Icon && (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 text-white shadow-md shadow-emerald-600/20">
            <Icon className="size-5" strokeWidth={2} />
          </span>
        )}
      </div>
    </Tag>
  )
}

export default StatCard
