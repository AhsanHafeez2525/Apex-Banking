export interface CategoryItem {
  key: string;
  label: string;
  iconKey?: string;
  color?: string;
  amount: {
    amount: string;
    currency: string;
  };
  share: string; // percentage string e.g. "42.0"
  count: number;
}

export interface MonthlyInsightsSummary {
  month: string; // YYYY-MM
  currency: string;
  totalSpent: {
    amount: string;
    currency: string;
  };
  totalIn: {
    amount: string;
    currency: string;
  };
  net: {
    amount: string;
    currency: string;
  };
  previousMonthSpent: {
    amount: string;
    currency: string;
  };
  changePct: string;
  categories: CategoryItem[];
  generatedAt: string;
}

export interface InsightCategoryMeta {
  key: string;
  label: string;
  iconKey: string;
  color: string;
}
