export type DeliveryStatus = 'DELIVER' | 'DELIVERED'

export interface Delivery {
  id: number
  reference_no: string | null
  project: string
  resi_no: string
  estimasi: string
  tujuan: string
  pic: string | null
  shipping_cost: number | null
  status: DeliveryStatus
  is_late: boolean
  keterangan: string | null
  delivered_at: string | null
}

export interface DeliveryFormPayload {
  reference_no?: string | null
  project: string
  resi_no: string
  estimasi: string
  tujuan: string
  pic?: string | null
  shipping_cost?: number | null
  status?: DeliveryStatus
  keterangan?: string | null
}

export interface PaginationMeta {
  current_page: number
  per_page: number
  total: number
  last_page: number
}

export interface DeliveryListResponse {
  data: Delivery[]
  meta: PaginationMeta
}

export interface DeliveryListParams {
  search?: string
  project?: string
  status?: string
  estimasi?: string
  page?: number
  per_page?: number
}

export interface SummaryChartPoint {
  date: string
  label: string
  [project: string]: string | number
}

export interface SummaryResponse {
  date: string
  counts: {
    total: number
    deliver: number
    delivered: number
    terlambat: number
  }
  series: string[]
  chart: SummaryChartPoint[]
  late_items: Delivery[]
  recent_items: Delivery[]
}

export interface TvDeliveryItem {
  reference_no: string | null
  project: string
  tujuan: string
  resi_no: string
  estimasi: string
  is_late: boolean
  keterangan: string | null
}

export interface TvDeliveriesResponse {
  generated_at: string
  interval_seconds: number
  deliver: {
    count: number
    late_count: number
    items: TvDeliveryItem[]
  }
  delivered: {
    count: number
    window_days: number
    items: TvDeliveryItem[]
  }
}

export interface ValidationErrorPayload {
  message: string
  errors?: Record<string, string[]>
}
