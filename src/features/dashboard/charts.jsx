// Dashboard charts:
//   SegmentBar     one divided bar with a legend of numbers (attendance today, my month)
//   CountBarChart  one series of counts as horizontal bars (Recharts)
//   TodayRing      a ring (donut) with one big number in the middle (Recharts)
import { Bar, BarChart, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '@/components/QueryState'

// One bar split into coloured parts, with every number listed under it.
// parts: [{ label, hint, value, color }], color is a Tailwind class such as 'bg-chart-1'.
// Parts with 0 are left out of the bar but still listed, so nothing is hidden.
export function SegmentBar({ parts }) {
  const shownParts = parts.filter((part) => part.value > 0)
  return (
    <>
      {/* The bar repeats the numbers below, so screen readers skip it. */}
      <div className="flex h-3 w-full gap-0.5" aria-hidden="true">
        {shownParts.length === 0 ? <div className="w-full rounded-full bg-muted" /> : null}
        {shownParts.map((part) => (
          <div
            key={part.label}
            title={part.label + ': ' + part.value}
            className={part.color + ' min-w-1.5 first:rounded-l-full last:rounded-r-full'}
            style={{ flexGrow: part.value, flexBasis: 0 }}
          />
        ))}
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {parts.map((part) => (
          <div key={part.label} className="min-w-0">
            <dt className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <span className={part.color + ' size-2.5 shrink-0 rounded-sm'} aria-hidden="true" />
              {part.label}
            </dt>
            <dd className="mt-0.5 text-xl font-semibold tabular-nums">{part.value}</dd>
            <dd className="text-xs text-muted-foreground">{part.hint}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function ChartTooltip({ active, payload, label, unit }) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground">{label}</p>
      <p className="mt-0.5 text-muted-foreground">
        <span className="font-semibold text-foreground tabular-nums">{payload[0].value}</span> {unit}
      </p>
    </div>
  )
}

// One series of counts (e.g. enabled employees per employment status).
// rows: [{ label, value }]. A screen-reader table carries the same numbers.
export function CountBarChart({ rows, unit = 'employees', caption }) {
  const total = rows.reduce((sum, row) => sum + row.value, 0)
  if (total === 0) {
    return <EmptyState title="No data yet" text="The chart appears once there are active employee records." className="py-8" />
  }
  // Horizontal bars (largest first, as the backend sends them): long names
  // stay readable and the chart fits phones. One row = 40px of height.
  const height = rows.length * 40 + 8
  return (
    <figure>
      <div className="w-full" style={{ height: height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }} barCategoryGap="28%">
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis type="category" dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} width={120} />
            <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.6 }} content={<ChartTooltip unit={unit} />} />
            <Bar dataKey="value" fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={24}>
              <LabelList dataKey="value" position="right" fill="var(--foreground)" fontSize={12} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td>{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

// True when the computer asks for less movement. Recharts animates with
// JavaScript, so the CSS rule in src/index.css cannot switch it off: we ask here.
function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// A ring split into coloured parts, with one big number in the middle,
// e.g. "42" and "clocked in". Parts with 0 are left out of the ring.
//   parts        [{ label, value, fill }], fill is a theme colour such as 'var(--chart-1)'
//   centerValue  the big number in the middle
//   centerLabel  the small text under it
// The ring only repeats numbers that the page lists as text next to it, so
// screen readers skip it (the page must always show those numbers as text).
export function TodayRing({ parts, centerValue, centerLabel, size = 148 }) {
  let shownParts = parts.filter((part) => part.value > 0)
  // Nothing to show yet: one grey ring.
  if (shownParts.length === 0) {
    shownParts = [{ label: 'None', value: 1, fill: 'var(--muted)' }]
  }

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-hidden="true">
      <PieChart width={size} height={size}>
        <Pie
          data={shownParts}
          dataKey="value"
          nameKey="label"
          innerRadius="74%"
          outerRadius="100%"
          startAngle={90}
          endAngle={-270}
          paddingAngle={shownParts.length > 1 ? 2 : 0}
          stroke="none"
          isAnimationActive={!prefersReducedMotion()}
          animationDuration={600}
        >
          {shownParts.map((part) => (
            <Cell key={part.label} fill={part.fill} />
          ))}
        </Pie>
      </PieChart>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tracking-tight tabular-nums">{centerValue}</span>
        <span className="mt-0.5 text-xs text-muted-foreground">{centerLabel}</span>
      </div>
    </div>
  )
}
