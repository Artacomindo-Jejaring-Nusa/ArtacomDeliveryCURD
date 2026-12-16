import { apiRequest } from '@/api/client'
import type {
  Delivery,
  DeliveryFormPayload,
  DeliveryListParams,
  DeliveryListResponse,
  SummaryResponse,
  TvDeliveriesResponse,
} from '@/lib/types'

export function getDeliveries(params: DeliveryListParams = {}): Promise<DeliveryListResponse> {
  const query = new URLSearchParams()
  if (params.search) query.set('search', params.search)
  if (params.project) query.set('project', params.project)
  if (params.status && params.status !== 'all') query.set('status', params.status)
  if (params.estimasi) query.set('estimasi', params.estimasi)
  if (params.page && params.page > 1) query.set('page', String(params.page))
  if (params.per_page) query.set('per_page', String(params.per_page))

  const qs = query.toString()
  return apiRequest<DeliveryListResponse>(`/deliveries${qs ? `?${qs}` : ''}`)
}

export function createDelivery(payload: DeliveryFormPayload): Promise<Delivery> {
  return apiRequest<Delivery>('/deliveries', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateDelivery(id: number, payload: DeliveryFormPayload): Promise<Delivery> {
  return apiRequest<Delivery>(`/deliveries/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function markDeliveryDelivered(id: number): Promise<Delivery> {
  return apiRequest<Delivery>(`/deliveries/${id}/delivered`, {
    method: 'PATCH',
  })
}

export function deleteDelivery(id: number): Promise<void> {
  return apiRequest<void>(`/deliveries/${id}`, {
    method: 'DELETE',
  })
}

export function getSummary(): Promise<SummaryResponse> {
  return apiRequest<SummaryResponse>('/summary')
}

export function getTvDeliveries(): Promise<TvDeliveriesResponse> {
  return apiRequest<TvDeliveriesResponse>('/tv/deliveries')
}
