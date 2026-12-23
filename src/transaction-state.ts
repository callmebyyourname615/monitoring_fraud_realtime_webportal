export type TransactionFilters = {
  quick: string;
  mode: string;
  core: string;
  label: string;
  would: string;
  sort: "newest" | "oldest" | "amount-desc" | "amount-asc";
  page: number;
  pageSize: number;
  advanced: boolean;
  chart: boolean;
};

export const initialTransactionFilters: TransactionFilters = {
  quick: "All requests",
  mode: "All modes",
  core: "All outcomes",
  label: "All labels",
  would: "All shadow actions",
  sort: "newest",
  page: 0,
  pageSize: 10,
  advanced: false,
  chart: false,
};
