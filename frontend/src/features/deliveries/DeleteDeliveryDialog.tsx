import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useDeleteDelivery } from '@/features/deliveries/hooks'
import type { Delivery } from '@/lib/types'

interface DeleteDeliveryDialogProps {
  delivery: Delivery | null
  onOpenChange: (open: boolean) => void
}

export function DeleteDeliveryDialog({ delivery, onOpenChange }: DeleteDeliveryDialogProps) {
  const deleteMutation = useDeleteDelivery()

  async function handleConfirm() {
    if (!delivery || deleteMutation.isPending) return
    const label = delivery.reference_no || delivery.resi_no
    try {
      await deleteMutation.mutateAsync(delivery.id)
      toast.success(`Pengiriman ${label} berhasil dihapus.`)
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menghapus pengiriman.')
    }
  }

  return (
    <AlertDialog
      open={Boolean(delivery)}
      onOpenChange={(open) => {
        if (!open && deleteMutation.isPending) return
        onOpenChange(open)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus pengiriman?</AlertDialogTitle>
          <AlertDialogDescription>
            Hapus pengiriman{' '}
            <span className="font-semibold text-foreground">
              {delivery?.reference_no || delivery?.resi_no}
            </span>
            ? Data tidak akan tampil lagi di aplikasi dan TV.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteMutation.isPending}>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault()
              void handleConfirm()
            }}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? 'Menghapus...' : 'Hapus'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
