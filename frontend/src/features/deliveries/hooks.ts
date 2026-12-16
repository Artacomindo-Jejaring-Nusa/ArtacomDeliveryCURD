import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createDelivery,
  deleteDelivery,
  getDeliveries,
  getSummary,
  getTvDeliveries,
  markDeliveryDelivered,
  updateDelivery,
} from '@/api/deliveries'
import type { DeliveryFormPayload, DeliveryListParams } from '@/lib/types'

export const deliveryKeys = {
  all: ['deliveries'] as const,
  list: (params: DeliveryListParams) => ['deliveries', params] as const,
  summary: ['summary'] as const,
  tv: ['tv-deliveries'] as const,
}

export function useDeliveries(params: DeliveryListParams) {
  return useQuery({
    queryKey: deliveryKeys.list(params),
    queryFn: () => getDeliveries(params),
    placeholderData: (prev) => prev,
  })
}

export function useSummary() {
  return useQuery({
    queryKey: deliveryKeys.summary,
    queryFn: getSummary,
    refetchInterval: 60_000,
  })
}

export function useTvDeliveries() {
  return useQuery({
    queryKey: deliveryKeys.tv,
    queryFn: getTvDeliveries,
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
    retry: 1,
  })
}

export function useInvalidateDeliveryQueries() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: deliveryKeys.all })
    void queryClient.invalidateQueries({ queryKey: deliveryKeys.summary })
    void queryClient.invalidateQueries({ queryKey: deliveryKeys.tv })
  }
}

export function useCreateDelivery() {
  const invalidate = useInvalidateDeliveryQueries()
  return useMutation({
    mutationFn: (payload: DeliveryFormPayload) => createDelivery(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateDelivery() {
  const invalidate = useInvalidateDeliveryQueries()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: DeliveryFormPayload }) =>
      updateDelivery(id, payload),
    onSuccess: invalidate,
  })
}

export function useMarkDelivered() {
  const invalidate = useInvalidateDeliveryQueries()
  return useMutation({
    mutationFn: (id: number) => markDeliveryDelivered(id),
    onSuccess: invalidate,
  })
}

export function useDeleteDelivery() {
  const invalidate = useInvalidateDeliveryQueries()
  return useMutation({
    mutationFn: (id: number) => deleteDelivery(id),
    onSuccess: invalidate,
  })
}
