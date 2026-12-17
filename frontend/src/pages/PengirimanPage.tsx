import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import {
  CalendarIcon,
  Check,
  MoreHorizontal,
  PackageOpen,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ProjectBadge, StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DeleteDeliveryDialog } from '@/features/deliveries/DeleteDeliveryDialog'
import { DeliveryFormDialog } from '@/features/deliveries/DeliveryFormDialog'
import { useDeliveries, useMarkDelivered } from '@/features/deliveries/hooks'
import { formatDateShort } from '@/lib/date'
import type { Delivery } from '@/lib/types'
import { cn, formatRupiah } from '@/lib/utils'

export function PengirimanPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const urlSearch = searchParams.get('search') ?? ''
  const urlProject = searchParams.get('project') ?? ''
  const urlStatus = searchParams.get('status') ?? 'all'
  const urlEstimasi = searchParams.get('estimasi') ?? ''
  const urlPage = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [searchInput, setSearchInput] = useState(urlSearch)
  const [projectInput, setProjectInput] = useState(urlProject)
  const [formOpen, setFormOpen] = useState(false)
  const [editingDelivery, setEditingDelivery] = useState<Delivery | null>(null)
  const [deletingDelivery, setDeletingDelivery] = useState<Delivery | null>(null)

  const markDeliveredMutation = useMarkDelivered()

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput === urlSearch && projectInput === urlProject) return
      const next = new URLSearchParams(searchParams)
      if (searchInput.trim()) next.set('search', searchInput.trim())
      else next.delete('search')

      if (projectInput.trim()) next.set('project', projectInput.trim())
      else next.delete('project')

      next.delete('page')
      setSearchParams(next, { replace: true })
    }, 400)

    return () => window.clearTimeout(timer)
  }, [searchInput, projectInput, urlSearch, urlProject, searchParams, setSearchParams])

  function updateQueryParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value && value !== 'all') {
      next.set(key, value)
    } else {
      next.delete(key)
    }
    if (key !== 'page') {
      next.delete('page')
    }
    setSearchParams(next, { replace: true })
  }

  const { data, isLoading, isError, refetch } = useDeliveries({
    search: urlSearch || undefined,
    project: urlProject || undefined,
    status: urlStatus !== 'all' ? urlStatus : undefined,
    estimasi: urlEstimasi || undefined,
    page: urlPage,
    per_page: 8,
  })

  async function handleMarkDelivered(delivery: Delivery) {
    const label = delivery.reference_no || delivery.resi_no
    try {
      await markDeliveredMutation.mutateAsync(delivery.id)
      toast.success(`Pengiriman ${label} ditandai Closed (Delivered).`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memperbarui status.')
    }
  }

  const items = data?.data ?? []
  const meta = data?.meta ?? { current_page: 1, per_page: 8, total: 0, last_page: 1 }
  const startRow = meta.total === 0 ? 0 : (meta.current_page - 1) * meta.per_page + 1
  const endRow = Math.min(meta.current_page * meta.per_page, meta.total)

  const selectedEstimasiDate = urlEstimasi ? parseISO(`${urlEstimasi}T00:00:00`) : undefined

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Data Pengiriman</h1>
          <p className="text-sm text-muted-foreground">
            Kelola catatan pengiriman dari gudang ke ekspedisi.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingDelivery(null)
            setFormOpen(true)
          }}
        >
          <Plus />
          Tambah pengiriman
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 p-4">
          {/* Toolbar */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari Referensi, Resi, Kota, PIC..."
                className="pl-9"
              />
            </div>

            <Input
              value={projectInput}
              onChange={(e) => setProjectInput(e.target.value)}
              placeholder="Filter Project (mis. Alfa)"
            />

            <Select value={urlStatus} onValueChange={(val) => updateQueryParam('status', val)}>
              <SelectTrigger>
                <SelectValue placeholder="Filter Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="deliver">Open (Delivery)</SelectItem>
                  <SelectItem value="delivered">Closed (Delivered)</SelectItem>
                  <SelectItem value="terlambat">Terlambat</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !urlEstimasi && 'text-muted-foreground',
                    )}
                  >
                    <CalendarIcon />
                    {selectedEstimasiDate && !Number.isNaN(selectedEstimasiDate.getTime())
                      ? format(selectedEstimasiDate, 'd MMM yyyy', { locale: idLocale })
                      : 'Filter Estimasi'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-2" align="end">
                  <Calendar
                    mode="single"
                    selected={selectedEstimasiDate}
                    onSelect={(date) => {
                      updateQueryParam('estimasi', date ? format(date, 'yyyy-MM-dd') : '')
                    }}
                  />
                </PopoverContent>
              </Popover>
              {urlEstimasi && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => updateQueryParam('estimasi', '')}
                  aria-label="Hapus filter estimasi"
                >
                  <X className="size-4" />
                </Button>
              )}
            </div>
          </div>

          {/* Table / States */}
          {isLoading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12">
              <p className="text-sm text-muted-foreground">Gagal memuat data pengiriman.</p>
              <Button variant="outline" onClick={() => void refetch()}>
                <RefreshCw />
                Coba lagi
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <PackageOpen className="size-6" />
              </div>
              <div>
                <p className="text-base font-semibold text-foreground">Belum ada pengiriman</p>
                <p className="text-sm text-muted-foreground">
                  Tambahkan data pengiriman baru atau ubah filter pencarian Anda.
                </p>
              </div>
              <Button
                onClick={() => {
                  setEditingDelivery(null)
                  setFormOpen(true)
                }}
              >
                <Plus />
                Tambah pengiriman
              </Button>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No. Referensi</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>No. Resi</TableHead>
                    <TableHead>Estimasi</TableHead>
                    <TableHead>Tujuan/Kota</TableHead>
                    <TableHead>PIC</TableHead>
                    <TableHead>Biaya Pengiriman</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => {
                    const isLateRow = item.status === 'DELIVER' && item.is_late
                    const itemLabel = item.reference_no || item.resi_no
                    return (
                      <TableRow key={item.id} className={cn(isLateRow && 'bg-[#fdf3f2] hover:bg-[#fbece9]/70')}>
                        <TableCell
                          className={cn(
                            'font-semibold whitespace-nowrap',
                            isLateRow && 'text-[#9e2d24]',
                          )}
                        >
                          {item.reference_no || '-'}
                        </TableCell>
                        <TableCell>
                          <ProjectBadge project={item.project} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{item.resi_no}</TableCell>
                        <TableCell
                          className={cn(
                            'whitespace-nowrap',
                            isLateRow && 'font-semibold text-[#9e2d24]',
                          )}
                        >
                          {formatDateShort(item.estimasi)}
                        </TableCell>
                        <TableCell>{item.tujuan}</TableCell>
                        <TableCell className="whitespace-nowrap">{item.pic || '-'}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {formatRupiah(item.shipping_cost)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={item.status} isLate={item.is_late} />
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-muted-foreground">
                          {item.keterangan || '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Aksi ${itemLabel}`}
                                title="Aksi"
                              >
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuGroup>
                                {item.status !== 'DELIVERED' && (
                                  <DropdownMenuItem
                                    onSelect={() => void handleMarkDelivered(item)}
                                    disabled={markDeliveredMutation.isPending}
                                  >
                                    <Check />
                                    Tandai Closed
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onSelect={() => {
                                    setEditingDelivery(item)
                                    setFormOpen(true)
                                  }}
                                >
                                  <Pencil />
                                  Ubah
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                              <DropdownMenuSeparator />
                              <DropdownMenuGroup>
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => setDeletingDelivery(item)}
                                >
                                  <Trash2 />
                                  Hapus
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>

              {/* Pagination */}
              <div className="flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
                <p className="text-xs text-muted-foreground">
                  Menampilkan {startRow}-{endRow} dari {meta.total} pengiriman
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={meta.current_page <= 1}
                    onClick={() => updateQueryParam('page', String(meta.current_page - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <span className="text-xs font-medium text-muted-foreground">
                    Hal {meta.current_page} / {meta.last_page}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={meta.current_page >= meta.last_page}
                    onClick={() => updateQueryParam('page', String(meta.current_page + 1))}
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <DeliveryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        delivery={editingDelivery}
      />

      <DeleteDeliveryDialog
        delivery={deletingDelivery}
        onOpenChange={(open) => {
          if (!open) setDeletingDelivery(null)
        }}
      />
    </div>
  )
}
