// Dashboard chart: one series of counts as a bar chart (Recharts).
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '@/components/QueryState'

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
