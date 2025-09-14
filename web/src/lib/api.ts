import { AnomalyData, CACData, CampaignData, ChannelData, ComparisonData, FunnelData, ProfitabilityData, StatePerformanceData, TimeSeriesData, TrendData } from "./types";

const API_BASE = '/api';

export const formatDateRange = (start: Date, end: Date) => {
  const formatDate = (date: Date) => date.toISOString().split('T')[0];
  return {
    start: formatDate(start),
    end: formatDate(end)
  };
};

export const getDefaultDateRange = () => {
  const end = new Date('2025-09-13');
  const start = new Date('2025-05-16');
  return { start, end };
};

export const getPreviousPeriod = (start: Date, end: Date) => {
  const daysDifference = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const previousEnd = new Date(start.getTime() - 24 * 60 * 60 * 1000); // Day before start
  const previousStart = new Date(previousEnd.getTime() - daysDifference * 24 * 60 * 60 * 1000);
  
  return {
    start: previousStart,
    end: previousEnd
  };
};


// API functions with date range support
export const fetchProfitability = async (
  level: 'channel' | 'campaign' | 'state', 
  startDate: Date, 
  endDate: Date,
  limit?: number
): Promise<ProfitabilityData[]> => {
  const { start, end } = formatDateRange(startDate, endDate);
  const limitParam = limit ? `&limit=${limit}` : '';
  const response = await fetch(`${API_BASE}/profitability?start=${start}&end=${end}&level=${level}${limitParam}`);
  return response.json();
};

export const fetchProfitabilityComparison = async (
  level: 'channel' | 'campaign' | 'state',
  startDate: Date,
  endDate: Date,
  limit?: number
): Promise<ComparisonData<ProfitabilityData[]>> => {
  const current = await fetchProfitability(level, startDate, endDate, limit);
  const previousPeriod = getPreviousPeriod(startDate, endDate);
  const previous = await fetchProfitability(level, previousPeriod.start, previousPeriod.end, limit);
  
  return {
    current,
    previous,
    change: {
      absolute: [],
      percentage: []
    }
  };
};

export const fetchStatePerformance = async (startDate: Date, endDate: Date): Promise<StatePerformanceData[]> => {
  const { start, end } = formatDateRange(startDate, endDate);
  const response = await fetch(`${API_BASE}/state-performance?start=${start}&end=${end}`);
  return response.json();
};

export const fetchTrends = async (startDate: Date, endDate: Date): Promise<TrendData[]> => {
  const { start, end } = formatDateRange(startDate, endDate);
  const response = await fetch(`${API_BASE}/trends?start=${start}&end=${end}`);
  return response.json();
};

export const fetchTopCampaigns = async (
  metric: string = 'roas', 
  limit: number = 25,
  startDate: Date,
  endDate: Date
): Promise<CampaignData[]> => {
  const { start, end } = formatDateRange(startDate, endDate);
  const response = await fetch(`${API_BASE}/top-campaigns?start=${start}&end=${end}&metric=${metric}&limit=${limit}`);
  return response.json();
};

export const fetchAnomalies = async (
  startDate: Date,
  endDate: Date,
  window: number = 7, 
  threshold: number = 2
): Promise<{ anomalies: AnomalyData[] }> => {
  const { start, end } = formatDateRange(startDate, endDate);
  const response = await fetch(`${API_BASE}/anomalies?start=${start}&end=${end}&window=${window}&threshold=${threshold}`);
  return response.json();
};

export const fetchCAC = async (
  startDate: Date,
  endDate: Date,
  groupBy: 'channel' | 'state' = 'channel'
): Promise<CACData[]> => {
  const { start, end } = formatDateRange(startDate, endDate);
  const response = await fetch(`${API_BASE}/cac?start=${start}&end=${end}&groupBy=${groupBy}`);
  return response.json();
};

export const fetchChannels = async (startDate: Date, endDate: Date): Promise<ChannelData[]> => {
  const { start, end } = formatDateRange(startDate, endDate);
  const response = await fetch(`${API_BASE}/channels?start=${start}&end=${end}`);
  return response.json();
};

export const fetchFunnel = async (startDate: Date, endDate: Date, channel?: string): Promise<FunnelData> => {
  const { start, end } = formatDateRange(startDate, endDate);
  const channelParam = channel ? `&channel=${channel}` : '';
  const response = await fetch(`${API_BASE}/funnel?start=${start}&end=${end}${channelParam}`);
  return response.json();
};

export const fetchTimeSeries = async (startDate: Date, endDate: Date, channel?: string): Promise<TimeSeriesData[]> => {
  const { start, end } = formatDateRange(startDate, endDate);
  const channelParam = channel ? `&channel=${channel}` : '';
  const response = await fetch(`${API_BASE}/time-series?start=${start}&end=${end}${channelParam}`);
  return response.json();
};

export const fetchLTVvsCAC = async (startDate: Date, endDate: Date) => {
  const { start, end } = formatDateRange(startDate, endDate);
  const response = await fetch(`${API_BASE}/ltv-vs-cac?start=${start}&end=${end}`);
  return response.json();
};