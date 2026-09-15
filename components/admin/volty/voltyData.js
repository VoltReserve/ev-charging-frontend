const HIDDEN_KEYS = new Set(['_id', '__v', 'password', 'id'])
const DATE_KEY_RE = /(date|time|day|month|created|updated|at)$/i
const LABEL_KEY_RE = /(name|station|charger|status|type|code|user|email|mobile|label|category)/i
const VALUE_KEY_RE = /(count|total|bookings|usage|value|sum|avg|amount|sessions|qty|quantity)/i

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

export const formatCellValue = (value) => {
  if (value == null || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'number') return Number.isInteger(value) ? String(value) : value.toLocaleString()
  if (value instanceof Date || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value))) {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) {
      const hasTime = value instanceof Date || String(value).includes('T')
      return date.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        ...(hasTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      })
    }
  }
  if (typeof value === 'object') {
    if (value.$oid) return String(value.$oid).slice(-8)
    if (value._id || value.id) return String(value._id || value.id).slice(-8)
    if (value.stationName) return value.stationName
    if (value.chargerCode) return value.chargerCode
    if (value.fullName) return value.fullName
    try {
      return JSON.stringify(value)
    } catch {
      return '—'
    }
  }
  return String(value)
}

const flattenRow = (row) => {
  if (row == null || typeof row !== 'object' || Array.isArray(row)) {
    return { value: formatCellValue(row) }
  }

  const flat = {}
  for (const [key, value] of Object.entries(row)) {
    if (HIDDEN_KEYS.has(key) && key !== '_id') continue

    if (key === '_id') {
      if (typeof value === 'object' && value !== null) {
        flat.label =
          value.stationName ||
          value.chargerCode ||
          value.fullName ||
          value.name ||
          formatCellValue(value)
      } else {
        flat.id = formatCellValue(value)
      }
      continue
    }

    if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
      if (value.stationName) flat[key] = value.stationName
      else if (value.chargerCode) flat[key] = value.chargerCode
      else if (value.fullName) flat[key] = value.fullName
      else if (value.name) flat[key] = value.name
      else flat[key] = formatCellValue(value)
      continue
    }

    flat[key] = value
  }
  return flat
}

const pickLabelKey = (keys, sample) => {
  if (keys.includes('label')) return 'label'
  const preferred = keys.find((key) => LABEL_KEY_RE.test(key) && typeof sample[key] !== 'number')
  if (preferred) return preferred
  const dateKey = keys.find((key) => DATE_KEY_RE.test(key))
  if (dateKey) return dateKey
  return keys.find((key) => typeof sample[key] !== 'number') || keys[0]
}

const pickValueKey = (keys, sample) => {
  const preferred = keys.find((key) => VALUE_KEY_RE.test(key) && typeof sample[key] === 'number')
  if (preferred) return preferred
  return keys.find((key) => typeof sample[key] === 'number')
}

const detectChartKind = (question, labelKey, rows) => {
  const q = String(question || '').toLowerCase()
  if (/(pie|share|distribution|breakdown|proportion|percentage|%|split)/.test(q)) return 'pie'
  if (/(trend|over time|timeline|daily|weekly|monthly|line|growth)/.test(q)) return 'line'
  if (DATE_KEY_RE.test(labelKey || '')) return 'line'
  if (rows.length <= 8 && /(which|most|by station|by charger|status|compare)/.test(q)) return 'bar'
  if (rows.length <= 6) return 'pie'
  return 'bar'
}

export const analyzeAssistantData = (rawData, meta = {}, question = '') => {
  if (rawData == null) {
    return { kind: 'empty', rows: [], columns: [], chart: null, stats: [] }
  }

  if (typeof rawData === 'object' && !Array.isArray(rawData) && 'count' in rawData) {
    return {
      kind: 'stat',
      rows: [],
      columns: [],
      chart: null,
      stats: [
        {
          label: meta.collection ? `${meta.collection} count` : 'Total',
          value: Number(rawData.count) || 0,
          icon: meta.collection || 'default',
        },
      ],
    }
  }

  const list = Array.isArray(rawData) ? rawData : [rawData]
  if (list.length === 0) {
    return { kind: 'empty', rows: [], columns: [], chart: null, stats: [] }
  }

  const rows = list.map(flattenRow)
  const columns = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((key) => set.add(key))
      return set
    }, new Set()),
  )

  const sample = rows[0] || {}
  const valueKey = pickValueKey(columns, sample)
  const labelKey = pickLabelKey(
    columns.filter((key) => key !== valueKey),
    sample,
  )

  const canChart =
    Boolean(valueKey) &&
    Boolean(labelKey) &&
    rows.length >= 2 &&
    rows.length <= 24 &&
    rows.every((row) => typeof row[valueKey] === 'number')

  let chart = null
  if (canChart) {
    const chartKind = detectChartKind(question, labelKey, rows)
    chart = {
      kind: chartKind,
      labelKey,
      valueKey,
      data: rows.map((row, index) => ({
        name: formatCellValue(row[labelKey]),
        value: Number(row[valueKey]) || 0,
        fill: CHART_COLORS[index % CHART_COLORS.length],
      })),
    }
  }

  const numericColumns = columns.filter((key) => typeof sample[key] === 'number')
  const stats = []
  if (rows.length === 1 && numericColumns.length === 1 && columns.length <= 3) {
    stats.push({
      label: numericColumns[0],
      value: rows[0][numericColumns[0]],
      icon: meta.collection || 'default',
    })
  } else if (chart) {
    const total = chart.data.reduce((sum, row) => sum + row.value, 0)
    const top = [...chart.data].sort((a, b) => b.value - a.value)[0]
    stats.push(
      { label: 'Entries', value: chart.data.length, icon: 'list' },
      { label: 'Total', value: total, icon: 'total' },
      { label: 'Top', value: top?.name || '—', icon: 'top', isText: true },
    )
  }

  let kind = 'table'
  if (stats.length && !chart && rows.length <= 1) kind = 'stat'
  else if (chart) kind = 'mixed'

  return { kind, rows, columns, chart, stats }
}

export { CHART_COLORS }
