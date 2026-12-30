// Transaction endpoints — mirrors arthalog/src/arthalog/routers/transactions.py.
import { api, apiPatch, apiPost } from './client';
import type {
  BulkEditRequest,
  ListParams,
  TransactionCreate,
  TransactionListOut,
  TransactionOut,
  TransactionUpdate,
} from './types';

function toQuery(params: ListParams): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const transactionsApi = {
  list: (params: ListParams = {}) =>
    api<TransactionListOut>(`/transactions${toQuery(params)}`),
  get: (id: string) => api<TransactionOut>(`/transactions/${id}`),
  create: (data: TransactionCreate) => apiPost<TransactionOut>('/transactions', data),
  update: (id: string, data: TransactionUpdate) =>
    apiPatch<TransactionOut>(`/transactions/${id}`, data),
  remove: (id: string) =>
    api<void>(`/transactions/${id}`, { method: 'DELETE' }),
  bulkEdit: (data: BulkEditRequest) =>
    apiPost<{ updated_count: number }>('/transactions/bulk-edit', data),
};
