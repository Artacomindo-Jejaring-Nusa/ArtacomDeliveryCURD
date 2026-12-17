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
const ROTATE_INTERVAL_MS = 6_000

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
        'flex items-center justify-between rounded-t-[19px] px-5 py-4 2xl:px-7 2xl:py-5',
        tone === 'blue' ? 'bg-[#ebf2ff] text-[#19459c]' : 'bg-[#e7f8ee] text-[#166534]',
      )}
    >
      <div>
        <h2 className="text-2xl font-bold leading-tight 2xl:text-[32px]">{title}</h2>
        <p className="text-sm font-medium opacity-85 2xl:text-lg">{subtitle}</p>
      </div>
      <div className="text-4xl font-bold tracking-tight tabular-nums 2xl:text-5xl">{count}</div>
    </div>
  )
}

function TvColumnTableHeader() {
  return (
    <div className="grid grid-cols-3 gap-4 border-b border-border bg-muted/40 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground 2xl:px-7 2xl:py-3 2xl:text-sm">
      <div>Referensi / Project</div>
      <div>Tujuan / No. Resi</div>
      <div>Estimasi / Keterangan</div>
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
        'grid grid-cols-3 items-start gap-4 border-b border-border px-5 py-4 last:border-b-0 2xl:px-7 2xl:py-5',
        item.is_late && 'bg-[#fdf3f2]',
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <span className="break-words text-base font-bold leading-snug text-[#142033] xl:text-lg 2xl:text-[21px]">
          {item.reference_no || '-'}
        </span>
        <span className="break-words text-sm font-medium leading-snug text-[#46566b] xl:text-base 2xl:text-lg">
          {item.project}
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <span className="break-words text-xl font-bold leading-tight text-[#142033] xl:text-2xl 2xl:text-[30px]">
          {item.tujuan}
        </span>
        <span className="break-all text-sm font-semibold leading-snug text-[#46566b] xl:text-base 2xl:text-xl">
          {item.resi_no}
        </span>
      </div>

      <div className="flex min-w-0 flex-col items-start gap-1.5">
        <span
          className={cn(
            'text-base font-semibold leading-snug xl:text-lg 2xl:text-[21px]',
            item.is_late ? 'text-[#9e2d24]' : 'text-[#142033]',
          )}
        >
          {formatDateShort(item.estimasi)}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {item.is_late && (
            <span className="inline-flex items-center rounded-md bg-[#fbece9] px-2.5 py-0.5 text-xs font-semibold text-[#9e2d24] 2xl:text-sm">
              Terlambat
            </span>
          )}
          {isDelivered && (
            <span className="inline-flex items-center rounded-md bg-[#e7f8ee] px-2.5 py-0.5 text-xs font-semibold text-[#166534] 2xl:text-sm">
              Redy To Install
            </span>
          )}
        </div>
        <span className="break-words text-sm font-medium leading-snug text-[#46566b] 2xl:text-base">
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
  const pageCount = Math.max(1, Math.ceil(items.length / MAX_VISIBLE_ROWS))
  const [page, setPage] = useState(0)

  useEffect(() => {
    setPage(0)
  }, [items.length])

  useEffect(() => {
    if (pageCount <= 1) return
    const timer = window.setInterval(() => {
      setPage((prev) => (prev + 1) % pageCount)
    }, ROTATE_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [pageCount])

  const currentPage = page % pageCount
  const visibleItems = items.slice(
    currentPage * MAX_VISIBLE_ROWS,
    currentPage * MAX_VISIBLE_ROWS + MAX_VISIBLE_ROWS,
  )

  return (
    <section className="flex flex-col overflow-hidden rounded-[20px] border border-[#dee5ed] bg-card">
      <TvColumnHeader title={title} subtitle={subtitle} count={count} tone={tone} />
      <TvColumnTableHeader />

      <div className="flex flex-1 flex-col">
        {visibleItems.length === 0 ? (
          <div className="flex flex-1 items-center justify-center py-20 text-lg font-medium text-muted-foreground 2xl:text-xl">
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
            {pageCount > 1 && (
              <div className="mt-auto flex items-center justify-between border-t border-border bg-muted/30 px-5 py-3 text-sm font-semibold text-muted-foreground 2xl:px-7 2xl:text-base">
                <span>
                  Menampilkan {currentPage * MAX_VISIBLE_ROWS + 1}–
                  {Math.min((currentPage + 1) * MAX_VISIBLE_ROWS, items.length)} dari {items.length}
                </span>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: pageCount }, (_, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        'h-2 rounded-full transition-all',
                        idx === currentPage ? 'w-5 bg-[#19459c]' : 'w-2 bg-[#c3ccd8]',
                      )}
                    />
                  ))}
                </div>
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
    <div className="flex min-h-screen flex-col justify-between bg-[#f5f7fa] px-6 py-5 text-[#142033] 2xl:px-10 2xl:py-7">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-base font-bold text-[#19459c] 2xl:text-xl">Delivery Tracker</p>
          <h1 className="text-3xl font-bold tracking-tight text-[#142033] xl:text-4xl 2xl:text-5xl">
            Delivery Tracker
          </h1>
          <p className="mt-0.5 text-base font-medium text-[#46566b] 2xl:text-xl">
            Cuplikan · Tampilan TV · {totalSnapshot} pengiriman
          </p>
        </div>

        <div className="flex flex-col items-end">
          {isError && (
            <div className="mb-1.5 inline-flex items-center gap-2 rounded-lg bg-[#fbece9] px-3 py-1 text-sm font-semibold text-[#9e2d24]">
              <WifiOff className="size-4" />
              Koneksi terputus, mencoba lagi
            </div>
          )}
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-tight tabular-nums text-[#142033] 2xl:text-5xl">
              {formatClockWib(now)}
            </span>
            <span className="text-lg font-bold text-[#46566b] 2xl:text-xl">WIB</span>
          </div>
          <p className="mt-0.5 text-base font-medium capitalize text-[#46566b] 2xl:text-xl">
            {formatDateLongJakarta(now)}
          </p>
        </div>
      </header>

      {/* Two Kanban Columns */}
      <main className="my-5 grid flex-1 grid-cols-1 gap-5 lg:grid-cols-2 2xl:gap-7">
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
      <footer className="flex flex-wrap items-center justify-between gap-4 text-sm font-medium text-[#46566b] 2xl:text-base">
        <span>Cuplikan data per {generatedTime} WIB</span>
        <span>Interval penyegaran: {data?.interval_seconds ?? 15} detik</span>
      </footer>
    </div>
  )
}
