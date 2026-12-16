import { Badge } from '@/components/ui/badge'
import type { DeliveryStatus } from '@/lib/types'

interface StatusBadgeProps {
  status: DeliveryStatus
  isLate?: boolean
}

export function StatusBadge({ status, isLate = false }: StatusBadgeProps) {
  if (status === 'DELIVER' && isLate) {
    return <Badge variant="terlambat">Terlambat</Badge>
  }
  if (status === 'DELIVERED') {
    return <Badge variant="delivered">Delivered</Badge>
  }
  return <Badge variant="deliver">Deliver</Badge>
}

export function ProjectBadge({ project }: { project: string }) {
  const normalized = project.trim().toLowerCase()
  if (normalized === 'alfa') {
    return <Badge variant="alfa">{project}</Badge>
  }
  if (normalized === 'ftth') {
    return <Badge variant="ftth">{project}</Badge>
  }
  return <Badge variant="secondary">{project}</Badge>
}
