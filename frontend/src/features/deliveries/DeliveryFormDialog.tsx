import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { format, parseISO } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { CalendarIcon, Loader2 } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useCreateDelivery, useUpdateDelivery } from '@/features/deliveries/hooks'
import type { Delivery } from '@/lib/types'
import { cn } from '@/lib/utils'

const deliverySchema = z.object({
  reference_no: z.string().trim().max(50, 'Maksimal 50 karakter.').optional(),
  project: z.string().trim().min(1, 'Project wajib diisi.').max(100, 'Maksimal 100 karakter.'),
  resi_no: z.string().trim().min(1, 'No. Resi wajib diisi.').max(100, 'Maksimal 100 karakter.'),
  estimasi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Estimasi wajib dipilih.'),
  tujuan: z.string().trim().min(1, 'Tujuan/Kota wajib diisi.').max(150, 'Maksimal 150 karakter.'),
  pic: z.string().trim().max(100, 'Maksimal 100 karakter.').optional(),
  shipping_cost: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || (!Number.isNaN(Number(val)) && Number(val) >= 0),
      'Biaya pengiriman harus angka >= 0.',
    )
    .optional(),
  status: z.enum(['DELIVER', 'DELIVERED']),
  keterangan: z.string().max(500, 'Maksimal 500 karakter.').optional(),
})

type FormValues = z.infer<typeof deliverySchema>

interface DeliveryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  delivery?: Delivery | null
}

const emptyValues: FormValues = {
  reference_no: '',
  project: '',
  resi_no: '',
  estimasi: '',
  tujuan: '',
  pic: '',
  shipping_cost: '',
  status: 'DELIVER',
  keterangan: '',
}

export function DeliveryFormDialog({ open, onOpenChange, delivery }: DeliveryFormDialogProps) {
  const isEdit = Boolean(delivery)
  const createMutation = useCreateDelivery()
  const updateMutation = useUpdateDelivery()
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const form = useForm<FormValues>({
    resolver: zodResolver(deliverySchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    if (delivery) {
      form.reset({
        reference_no: delivery.reference_no ?? '',
        project: delivery.project,
        resi_no: delivery.resi_no,
        estimasi: delivery.estimasi,
        tujuan: delivery.tujuan,
        pic: delivery.pic ?? '',
        shipping_cost: delivery.shipping_cost !== null ? String(delivery.shipping_cost) : '',
        status: delivery.status,
        keterangan: delivery.keterangan ?? '',
      })
    } else {
      form.reset(emptyValues)
    }
  }, [open, delivery, form])

  async function onSubmit(values: FormValues) {
    try {
      const parsedCost =
        values.shipping_cost && values.shipping_cost.trim() !== ''
          ? Number(values.shipping_cost.trim())
          : null

      const payload = {
        ...values,
        reference_no: values.reference_no?.trim() ? values.reference_no.trim() : null,
        pic: values.pic?.trim() ? values.pic.trim() : null,
        shipping_cost: parsedCost,
        keterangan: values.keterangan?.trim() ? values.keterangan.trim() : null,
      }

      const displayLabel = payload.reference_no || payload.resi_no

      if (delivery) {
        await updateMutation.mutateAsync({ id: delivery.id, payload })
        toast.success(`Pengiriman ${displayLabel} berhasil diperbarui.`)
      } else {
        await createMutation.mutateAsync(payload)
        toast.success(`Pengiriman ${displayLabel} berhasil ditambahkan.`)
      }
      onOpenChange(false)
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.errors) {
        for (const [field, messages] of Object.entries(error.errors)) {
          if (messages?.[0]) {
            form.setError(field as keyof FormValues, { message: messages[0] })
          }
        }
        return
      }
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan pengiriman.')
    }
  }

  const { errors } = form.formState

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah pengiriman' : 'Tambah pengiriman'}</DialogTitle>
          <DialogDescription>
            Catat pengiriman baru dari gudang ke ekspedisi.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="reference_no">No. Referensi</Label>
              <Input
                id="reference_no"
                placeholder="Contoh: SPK-261215-013 (opsional)"
                aria-invalid={Boolean(errors.reference_no)}
                {...form.register('reference_no')}
              />
              {errors.reference_no && (
                <p className="text-xs text-destructive">{errors.reference_no.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="project">
                Project <span className="text-destructive">*</span>
              </Label>
              <Input
                id="project"
                placeholder="Contoh: Alfa"
                aria-invalid={Boolean(errors.project)}
                {...form.register('project')}
              />
              {errors.project && (
                <p className="text-xs text-destructive">{errors.project.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="resi_no">
                No. Resi <span className="text-destructive">*</span>
              </Label>
              <Input
                id="resi_no"
                placeholder="Masukkan nomor resi"
                aria-invalid={Boolean(errors.resi_no)}
                {...form.register('resi_no')}
              />
              {errors.resi_no && (
                <p className="text-xs text-destructive">{errors.resi_no.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>
                Estimasi <span className="text-destructive">*</span>
              </Label>
              <Controller
                control={form.control}
                name="estimasi"
                render={({ field }) => {
                  const selectedDate = field.value ? parseISO(`${field.value}T00:00:00`) : undefined
                  return (
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          aria-invalid={Boolean(errors.estimasi)}
                          className={cn(
                            'justify-start text-left font-normal',
                            !field.value && 'text-muted-foreground',
                            errors.estimasi && 'border-destructive',
                          )}
                        >
                          <CalendarIcon />
                          {selectedDate && !Number.isNaN(selectedDate.getTime())
                            ? format(selectedDate, 'd MMM yyyy', { locale: idLocale })
                            : 'Pilih tanggal'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-2" align="start">
                        <Calendar
                          mode="single"
                          selected={selectedDate}
                          onSelect={(date) => {
                            if (date) {
                              field.onChange(format(date, 'yyyy-MM-dd'))
                            }
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  )
                }}
              />
              {errors.estimasi && (
                <p className="text-xs text-destructive">{errors.estimasi.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tujuan">
                Tujuan/Kota <span className="text-destructive">*</span>
              </Label>
              <Input
                id="tujuan"
                placeholder="Contoh: Bekasi"
                aria-invalid={Boolean(errors.tujuan)}
                {...form.register('tujuan')}
              />
              {errors.tujuan && (
                <p className="text-xs text-destructive">{errors.tujuan.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pic">PIC</Label>
              <Input
                id="pic"
                placeholder="Contoh: Budi (opsional)"
                aria-invalid={Boolean(errors.pic)}
                {...form.register('pic')}
              />
              {errors.pic && (
                <p className="text-xs text-destructive">{errors.pic.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="shipping_cost">Biaya Pengiriman (Rp)</Label>
              <Input
                id="shipping_cost"
                type="number"
                min={0}
                step="1"
                placeholder="Contoh: 150000"
                aria-invalid={Boolean(errors.shipping_cost)}
                {...form.register('shipping_cost')}
              />
              {errors.shipping_cost && (
                <p className="text-xs text-destructive">{errors.shipping_cost.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>
                Status <span className="text-destructive">*</span>
              </Label>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-invalid={Boolean(errors.status)}>
                      <SelectValue placeholder="Pilih status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="DELIVER">Open (Delivery)</SelectItem>
                        <SelectItem value="DELIVERED">Closed (Delivered)</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.status && (
                <p className="text-xs text-destructive">{errors.status.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="keterangan">Keterangan</Label>
              <Textarea
                id="keterangan"
                placeholder="Tambahkan catatan pengiriman (opsional)"
                aria-invalid={Boolean(errors.keterangan)}
                {...form.register('keterangan')}
              />
              {errors.keterangan && (
                <p className="text-xs text-destructive">{errors.keterangan.message}</p>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            * Wajib diisi. Status awal pengiriman adalah Open (Delivery).
          </p>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
