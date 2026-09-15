import { useMemo } from 'react'
import {
  BarChart3,
  CalendarCheck,
  Database,
  Hash,
  ListOrdered,
  PieChart as PieIcon,
  PlugZap,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { analyzeAssistantData, formatCellValue } from './voltyData'

const ICON_MAP = {
  bookings: CalendarCheck,
  stations: PlugZap,
  chargers: PlugZap,
  users: Users,
  admins: Users,
  list: ListOrdered,
  total: Hash,
  top: TrendingUp,
  default: Database,
}

const chartConfig = {
  value: {
    label: 'Value',
    color: 'var(--chart-1)',
  },
}

const StatTiles = ({ stats }) => {
  if (!stats?.length) return null

  return (
    <div className={`grid gap-3 ${stats.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'}`}>
      {stats.map((stat) => {
        const Icon = ICON_MAP[stat.icon] || ICON_MAP.default
        return (
          <div
            key={`${stat.label}-${stat.value}`}
            className="rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-white p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="mono text-[11px] uppercase tracking-widest text-gray-500">{stat.label}</p>
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-700">
                <Icon className="size-4" />
              </span>
            </div>
            <p className={`font-semibold text-gray-900 ${stat.isText ? 'truncate text-base' : 'text-2xl tracking-tight'}`}>
              {stat.isText ? formatCellValue(stat.value) : Number(stat.value).toLocaleString()}
            </p>
          </div>
        )
      })}
    </div>
  )
}

const DataTable = ({ rows, columns }) => {
  if (!rows?.length) return null

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200">
      <div className="admin-table-scroll max-h-72">
        <table className="admin-table w-full min-w-[480px] text-sm">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                {columns.map((column) => (
                  <td key={column} className="mono text-xs text-gray-700">
                    {formatCellValue(row[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const shorten = (value, max = 12) => {
  const text = String(value || '')
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

const ResultChart = ({ chart }) => {
  if (!chart?.data?.length) return null

  const title =
    chart.kind === 'pie' ? 'Distribution' : chart.kind === 'line' ? 'Trend' : 'Comparison'

  const ChartIcon = chart.kind === 'pie' ? PieIcon : chart.kind === 'line' ? TrendingUp : BarChart3

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <ChartIcon className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <p className="text-xs text-gray-500">
            {chart.valueKey} by {chart.labelKey}
          </p>
        </div>
      </div>

      {chart.kind === 'pie' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_140px]">
          <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[240px]">
            <PieChart>
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="name" />} />
              <Pie data={chart.data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={88} paddingAngle={2}>
                {chart.data.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <ul className="space-y-2 self-center">
            {chart.data.map((entry) => (
              <li key={entry.name} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex min-w-0 items-center gap-2 text-gray-600">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: entry.fill }} />
                  <span className="truncate">{entry.name}</span>
                </span>
                <span className="mono shrink-0 font-medium text-gray-900">{entry.value}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : chart.kind === 'line' ? (
        <ChartContainer config={chartConfig} className="aspect-auto h-[240px] w-full">
          <LineChart data={chart.data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => shorten(value)}
            />
            <YAxis tickLine={false} axisLine={false} width={36} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <Line
              type="monotone"
              dataKey="value"
              stroke="var(--color-value)"
              strokeWidth={2.5}
              dot={{ r: 3, fill: 'var(--color-value)' }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ChartContainer>
      ) : (
        <ChartContainer config={chartConfig} className="aspect-auto h-[240px] w-full">
          <BarChart data={chart.data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              interval={0}
              angle={chart.data.length > 4 ? -20 : 0}
              textAnchor={chart.data.length > 4 ? 'end' : 'middle'}
              height={chart.data.length > 4 ? 52 : 28}
              tickFormatter={(value) => shorten(value)}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Bar dataKey="value" radius={8}>
              {chart.data.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      )}
    </div>
  )
}

const VoltyAnswer = ({ answer, data, meta, question }) => {
  const analysis = useMemo(
    () => analyzeAssistantData(data, meta, question),
    [data, meta, question],
  )

  return (
    <div className="w-full max-w-4xl space-y-4">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Sparkles className="size-4" />
          </span>
          <p className="text-sm font-semibold text-gray-900">Volty</p>
        </div>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">{answer}</p>
      </div>

      {analysis.stats?.length > 0 && <StatTiles stats={analysis.stats} />}

      {analysis.chart && <ResultChart chart={analysis.chart} />}

      {analysis.rows?.length > 0 && analysis.kind !== 'stat' && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-gray-900">Detailed results</p>
            <span className="admin-badge admin-badge-green">{analysis.rows.length} rows</span>
          </div>
          <DataTable rows={analysis.rows} columns={analysis.columns} />
        </div>
      )}

      {analysis.kind === 'empty' && !analysis.stats?.length && (
        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-400">
          No structured rows returned for this query.
        </div>
      )}
    </div>
  )
}

export default VoltyAnswer
