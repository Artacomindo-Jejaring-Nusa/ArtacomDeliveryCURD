import { AlertTriangle, Box, Calendar, CheckCircle2, RefreshCw, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ProjectBadge, StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useSummary } from '@/features/deliveries/hooks'
import { formatDateLongJakarta, formatDateShort } from '@/lib/date'

const CHART_COLORS = ['#19459c', '#7c3aed', '#0284c7', '#d97706', '#059669', '#64748b']

export function DashboardPage() {
  const { data, isLoading, isError, refetch } = useSummary()

  const summaryCards = [
    {
      label: 'Total',
      value: data?.counts.total ?? 0,
      hint: 'Semua pengiriman',
      icon: Box,
      iconBg: 'bg-[#eff6ff] text-[#1d4ed8]',
    },
    {
      label: 'Open',
      value: data?.counts.deliver ?? 0,
      hint: 'Dalam pengiriman',
      icon: Truck,
      iconBg: 'bg-[#fff1e3] text-[#9a3412]',
    },
    {
      label: 'Closed',
      value: data?.counts.delivered ?? 0,
      hint: 'Sudah tiba (Delivered)',
      icon: CheckCircle2,
      iconBg: 'bg-[#e7f8ee] text-[#166534]',
    },
    {
      label: 'Terlambat',
      value: data?.counts.terlambat ?? 0,
      hint: 'Melewati estimasi',
      icon: AlertTriangle,
      iconBg: 'bg-[#fbece9] text-[#9e2d24]',
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Pantau pengiriman dari gudang ke ekspedisi.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground">
          <Calendar className="size-4 text-muted-foreground" />
          <span className="capitalize">{formatDateLongJakarta()}</span>
        </div>
      </div>

      {isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-10">
            <p className="text-sm text-muted-foreground">Gagal memuat ringkasan dashboard.</p>
            <Button variant="outline" onClick={() => void refetch()}>
              <RefreshCw />
              Coba lagi
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map((item) => {
              const Icon = item.icon
              return (
                <Card key={item.label}>
                  <CardContent className="flex flex-col gap-2 p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-muted-foreground">
                        {item.label}
                      </span>
                      <span
                        className={`flex size-8 items-center justify-center rounded-lg ${item.iconBg}`}
                      >
                        <Icon className="size-4" />
                      </span>
                    </div>
                    {isLoading ? (
                      <Skeleton className="h-9 w-16" />
                    ) : (
                      <div className="text-3xl font-bold tracking-tight text-foreground">
                        {item.value}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">{item.hint}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Pengiriman per Project</CardTitle>
              <CardDescription>
                Jumlah pengiriman yang dicatat dalam 7 hari terakhir.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-[260px] w-full" />
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.chart ?? []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dee5ed" />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#46566b' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#46566b' }} />
                      <Tooltip />
                      <Legend />
                      {(data?.series ?? []).length === 0 ? (
                        <Bar dataKey="total" name="Pengiriman" fill="#19459c" radius={[4, 4, 0, 0]} />
                      ) : (
                        (data?.series ?? []).map((seriesName, idx) => (
                          <Bar
                            key={seriesName}
                            dataKey={seriesName}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                            radius={[4, 4, 0, 0]}
                            maxBarSize={26}
                          />
                        ))
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Terlambat</CardTitle>
                  <CardDescription>Maksimal 5 pengiriman melewati estimasi.</CardDescription>
                </div>
                <Link
                  to="/pengiriman?status=terlambat"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Lihat semua
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="flex flex-col gap-2 p-5 pt-0">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : (data?.late_items ?? []).length === 0 ? (
                  <p className="px-5 pb-5 text-sm text-muted-foreground">
                    Tidak ada pengiriman terlambat.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>No. Referensi</TableHead>
                        <TableHead>Project</TableHead>
                        <TableHead>Tujuan/Kota</TableHead>
                        <TableHead>Estimasi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data?.late_items.map((item) => (
                        <TableRow key={item.id} className="bg-[#fdf3f2]">
                          <TableCell className="font-semibold text-[#9e2d24]">
                            {item.reference_no || '-'}
                          </TableCell>
                          <TableCell>
                            <ProjectBadge project={item.project} />
                          </TableCell>
                          <TableCell>{item.tujuan}</TableCell>
                          <TableCell className="font-semibold text-[#9e2d24]">
                            {formatDateShort(item.estimasi)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Terbaru</CardTitle>
                  <CardDescription>5 pengiriman terakhir yang dicatat.</CardDescription>
                </div>
                <Link
                  to="/pengiriman"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Lihat semua
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="flex flex-col gap-2 p-5 pt-0">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : (data?.recent_items ?? []).length === 0 ? (
                  <p className="px-5 pb-5 text-sm text-muted-foreground">
                    Belum ada pengiriman tercatat.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>No. Referensi</TableHead>
                        <TableHead>Project</TableHead>
                        <TableHead>Tujuan/Kota</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data?.recent_items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-semibold">{item.reference_no || '-'}</TableCell>
                          <TableCell>
                            <ProjectBadge project={item.project} />
                          </TableCell>
                          <TableCell>{item.tujuan}</TableCell>
                          <TableCell>
                            <StatusBadge status={item.status} isLate={item.is_late} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
