import type { ReactNode } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Empty, Panel } from './ui'

export const NAVY = '#003087'
export const GOLD = '#c9a227'
export const SLATE = '#94a3b8'
export const CHART_COLORS = [NAVY, GOLD, '#0f766e', '#b45309', '#64748b', '#7c3aed']

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #e2e8f0',
  fontSize: 12,
}

export function ChartCard({
  title,
  children,
  empty,
}: {
  title: string
  children: ReactNode
  empty?: boolean
}) {
  return (
    <Panel>
      <h2 className="text-sm font-bold text-naall-navy">{title}</h2>
      {empty ? <Empty>Nothing to chart yet.</Empty> : <div className="mt-4 h-56">{children}</div>}
    </Panel>
  )
}

export function ActivityArea({
  data,
  title = 'Booking activity · 7 days',
}: {
  data: { label: string; count: number }[]
  title?: string
}) {
  const empty = data.every((item) => item.count === 0)
  return (
    <ChartCard title={title} empty={empty}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="naallActivity" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={NAVY} stopOpacity={0.35} />
              <stop offset="95%" stopColor={NAVY} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={28} />
          <Tooltip contentStyle={tooltipStyle} />
          <Area type="monotone" dataKey="count" stroke={NAVY} fill="url(#naallActivity)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function RoutesBar({
  data,
  title = 'Routes that sell',
}: {
  data: { route: string; count: number }[]
  title?: string
}) {
  return (
    <ChartCard title={title} empty={data.length === 0}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
          <YAxis type="category" dataKey="route" width={88} tick={{ fontSize: 11 }} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="count" fill={GOLD} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function SlicePie({
  title,
  data,
  nameKey = 'key',
}: {
  title: string
  data: { key?: string; name?: string; count: number }[]
  nameKey?: 'key' | 'name'
}) {
  const filtered = data.filter((item) => item.count > 0)
  return (
    <ChartCard title={title} empty={filtered.length === 0}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={filtered}
            dataKey="count"
            nameKey={nameKey}
            innerRadius={42}
            outerRadius={72}
            paddingAngle={2}
          >
            {filtered.map((item, index) => (
              <Cell key={item.key || item.name || index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
