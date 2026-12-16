import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'
import { useTvDeliveries } from '@/features/deliveries/hooks'
import {
  formatClockWib,
  formatDateLongJakarta,
  formatDateShort,
  formatTimeShortWib,
} from '@/lib/date'
import type { TvDeliveryItem } from '@/lib/types'
import { cn } from '@/lib/utils'

const MAX_VISIBLE_ROWS = 4

function TvColumnHeader({
  title,
  subtitle,
  count,
  tone,
}: {
  title: string
  subtitle: string
  count: number
  tone: 'blue' | 'green'
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between rounded-t-[19px] px-7 py-5',
        tone === 'blue' ? 'bg-[#ebf2ff] text-[#19459c]' : 'bg-[#e7f8ee] text-[#166534]',
      )}
    >
      <div>
        <h2 className="text-[32px] font-bold leading-tight">{title}</h2>
        <p className="text-lg font-medium opacity-85">{subtitle}</p>
      </div>
      <div className="text-5xl font-bold tracking-tight tabular-nums">{count}</div>
    </div>
  )
}

function TvColumnTableHeader() {
  return (
    <div className="grid grid-cols-12 border-b border-border bg-muted/40 px-7 py-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
      <div className="col-span-4">Referensi / Project</div>
      <div className="col-span-5">Tujuan / No. Resi</div>
      <div className="col-span-3">Estimasi</div>
    </div>
  )
}

function TvDeliveryRow({
  item,
  isDelivered,
}: {
  item: TvDeliveryItem
  isDelivered: boolean
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-12 items-center border-b border-border px-7 py-5 last:border-b-0',
        item.is_late && 'bg-[#fdf3f2]',
      )}
    >
      <div className="col-span-4 flex flex-col gap-1 pr-3">
        <span className="truncate text-[22px] font-bold leading-snug text-[#46566b]">
          {item.reference_no || '-'}
        </span>
        <span className="truncate text-lg font-medium text-muted-foreground">{item.project}</span>
      </div>

      <div className="col-span-5 flex flex-col gap-1 pr-3">
        <span className="truncate text-[32px] font-bold leading-tight text-[#142033]">
          {item.tujuan}
        </span>
        <span className="truncate text-xl font-semibold text-[#46566b]">{item.resi_no}</span>
      </div>

      <div className="col-span-3 flex flex-col items-start gap-1">
        <span
          className={cn(
            'text-[22px] font-semibold leading-snug',
            item.is_late ? 'text-[#9e2d24]' : 'text-[#142033]',
          )}
        >
          {formatDateShort(item.estimasi)}
        </span>
        {item.is_late && (
          <span className="inline-flex items-center rounded-md bg-[#fbece9] px-2.5 py-0.5 text-base font-semibold text-[#9e2d24]">
            Terlambat
          </span>
        )}
        {isDelivered && (
          <span className="inline-flex items-center rounded-md bg-[#e7f8ee] px-2.5 py-0.5 text-base font-semibold text-[#166534]">
            Redy To Install
          </span>
        )}
        <span className="line-clamp-2 text-base font-medium text-[#46566b]">
          {item.keterangan?.trim() || '-'}
        </span>
      </div>
    </div>
  )
}

function TvKanbanColumn({
  title,
  subtitle,
  count,
  tone,
  items,
}: {
  title: string
  subtitle: string
  count: number
  tone: 'blue' | 'green'
  items: TvDeliveryItem[]
}) {
  const visibleItems = items.slice(0, MAX_VISIBLE_ROWS)
  const hiddenCount = Math.max(0, items.length - visibleItems.length)

  return (
    <section className="flex flex-col overflow-hidden rounded-[20px] border border-[#dee5ed] bg-card">
      <TvColumnHeader title={title} subtitle={subtitle} count={count} tone={tone} />
      <TvColumnTableHeader />

      <div className="flex flex-1 flex-col">
        {visibleItems.length === 0 ? (
          <div className="flex flex-1 items-center justify-center py-20 text-xl font-medium text-muted-foreground">
            Tidak ada pengiriman
          </div>
        ) : (
          <>
            {visibleItems.map((item, idx) => (
              <TvDeliveryRow
                key={`${item.reference_no ?? ''}-${item.resi_no}-${idx}`}
                item={item}
                isDelivered={tone === 'green'}
              />
            ))}
            {hiddenCount > 0 && (
              <div className="mt-auto border-t border-border bg-muted/30 px-7 py-3 text-base font-semibold text-muted-foreground">
                +{hiddenCount} lainnya
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export function TvPage() {
  const { data, isError } = useTvDeliveries()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const totalSnapshot = (data?.deliver.count ?? 0) + (data?.delivered.count ?? 0)
  const generatedTime = data?.generated_at ? formatTimeShortWib(data.generated_at) : '--:--'

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f5f7fa] px-10 py-8 text-[#142033]">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xl font-bold text-[#19459c]">Delivery Tracker</p>
          <h1 className="text-5xl font-bold tracking-tight text-[#142033]">Delivery Tracker</h1>
          <p className="mt-1 text-xl font-medium text-[#46566b]">
            Cuplikan · {totalSnapshot} pengiriman
          </p>
        </div>

        <div className="flex flex-col items-end">
          {isError && (
            <div className="mb-2 inline-flex items-center gap-2 rounded-lg bg-[#fbece9] px-3 py-1 text-sm font-semibold text-[#9e2d24]">
              <WifiOff className="size-4" />
              Koneksi terputus, mencoba lagi
            </div>
          )}
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-semibold tracking-tight tabular-nums text-[#142033]">
              {formatClockWib(now)}
            </span>
            <span className="text-xl font-bold text-[#46566b]">WIB</span>
          </div>
          <p className="mt-1 text-xl font-medium capitalize text-[#46566b]">
            {formatDateLongJakarta(now)}
          </p>
        </div>
      </header>

      {/* Two Kanban Columns */}
      <main className="my-6 grid flex-1 grid-cols-1 gap-7 xl:grid-cols-2">
        <TvKanbanColumn
          title="Dalam perjalanan"
          subtitle={`${data?.deliver.late_count ?? 0} pengiriman terlambat`}
          count={data?.deliver.count ?? 0}
          tone="blue"
          items={data?.deliver.items ?? []}
        />
        <TvKanbanColumn
          title="Sudah tiba"
          subtitle={`Tiba dalam ${data?.delivered.window_days ?? 3} hari terakhir`}
          count={data?.delivered.count ?? 0}
          tone="green"
          items={data?.delivered.items ?? []}
        />
      </main>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-4 text-base font-medium text-[#46566b]">
        <span>Cuplikan data per {generatedTime} WIB</span>
        <span>Interval penyegaran: {data?.interval_seconds ?? 15} detik</span>
      </footer>
    </div>
  )
}
