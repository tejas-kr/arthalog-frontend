// Wire types mirroring arthalog/src/arthalog/schemas.py + models.py enums.
// Money is always integer `amount_paise`; enums are the backend string values.

export type Direction = 'DEBIT' | 'CREDIT';
export type Recurrence = 'ONE_TIME' | 'RECURRING';
export type TxSource = 'MANUAL' | 'BANK_STATEMENT';

export interface UserOut {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
}

export interface TokenOut {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: UserOut;
}

export interface TransactionOut {
  id: string;
  user_id: string;
  statement_file_id: string | null;
  date: string; // YYYY-MM-DD
  description: string;
  amount_paise: number;
  direction: Direction;
  category: string;
  recurrence: Recurrence;
  notes: string | null;
  source: TxSource;
  original_data: Record<string, unknown> | null;
  extraction_confidence: number | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionListOut {
  items: TransactionOut[];
  total_count: number;
  total_expense_paise: number;
  limit: number;
  offset: number;
}

export interface TransactionCreate {
  date: string;
  description: string;
  amount_paise: number;
  direction: Direction;
  category: string;
  recurrence: Recurrence;
  notes: string | null;
}

export type TransactionUpdate = Partial<TransactionCreate>;

export interface ListParams {
  from?: string;
  to?: string;
  category?: string;
  source?: TxSource;
  recurrence?: Recurrence;
  direction?: Direction;
  q?: string;
  limit?: number;
  offset?: number;
}

export interface BulkEditRequest {
  ids: string[];
  category?: string | null;
  recurrence?: Recurrence | null;
  confirmed: boolean;
}
