export interface ProfitabilityData {
  level: string;
  spend: number;
  revenue: number;
  profit: number;
  roas: number;
  profit_margin: number;
}

export interface StatePerformanceData {
  state: string;
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  ctr: number;
  roas: number;
  spend_share: number;
  revenue_share: number;
  cac_estimate: number | null;
}

export interface TrendData {
  date?: string;
  spend: number;
  total_revenue: number;
  attributed_revenue: number;
  roas: number;
  mer: number;
  cac: number;
  orders: number;
  new_customers: number;
}

export interface CampaignData {
  campaign: string;
  impressions: number;
  clicks: number;
  spend: number;
  revenue: number;
  cpc: number;
  roas: number;
  ctr: number;
}

export interface AnomalyData {
  key: string;
  date: string;
  value: number;
  mean: number;
  std: number;
  z: number;
}

export interface CACData {
  groupBy: string;
  totalSpend: string;
  newCustomers: string;
  cac: string;
}

export interface ChannelData {
  channel: string;
  impressions: number;
  clicks: number;
  spend: number;
  attributed_revenue: number;
  ctr: number;
  cpc: number;
  cpm: number;
  roas: number;
  spend_share: number;
  revenue_share: number;
}

export interface FunnelData {
  impressions: number;
  clicks: number;
  spend: number;
  attributed_revenue: number;
  orders: number;
  new_customers: number;
  ctr: number;
  clicks_to_orders: number;
  aov: number;
  roas: number;
}

export interface TimeSeriesData {
  date?: string;
  total_revenue: number;
  orders: number;
  new_customers: number;
  spend: number;
  impressions: number;
  clicks: number;
  attributed_revenue: number;
  ctr: number;
  roas: number;
}

export interface ComparisonData<T> {
  current: T;
  previous: T;
  change: {
    absolute: Partial<T>;
    percentage: Partial<T>;
  };
}
