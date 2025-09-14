import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MetricCard } from "./MetricCard";
import { DateRangePicker } from "./DateRangePicker";
import { ProfitabilityChart } from "./charts/ProfitabilityChart";
import { TrendsChart } from "./charts/TrendsChart";
import { AnomaliesDetection } from "./charts/AnomaliesDetection";
import { TopCampaignsTable } from "./tables/TopCampaignsTable";
import { ChannelBreakdown } from "./charts/ChannelBreakdown";
import { FunnelAnalysis } from "./charts/FunnelAnalysis";
import { CACAnalysis } from "./charts/CACAnalysis";
import { 
  fetchProfitability, 
  fetchTrends, 
  fetchChannels, 
  fetchCAC,
  fetchLTVvsCAC,
  getDefaultDateRange,
  getPreviousPeriod
} from "@/lib/api";
import { 
  DollarSign, 
  TrendingUp, 
  Target, 
  Users,
  BarChart3,
  PieChart,
  Map,
  Activity
} from "lucide-react";

export const Dashboard = () => {
  // Date range state
  const defaultRange = getDefaultDateRange();
  const [startDate, setStartDate] = useState<Date>(defaultRange.start);
  const [endDate, setEndDate] = useState<Date>(defaultRange.end);

  const handleDateChange = (start: Date, end: Date) => {
    setStartDate(start);
    setEndDate(end);
  };

  // Fetch key metrics with date range
  const { data: channelData } = useQuery({
    queryKey: ['profitability', 'channel', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchProfitability('channel', startDate, endDate)
  });

  const { data: trendsData } = useQuery({
    queryKey: ['trends', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchTrends(startDate, endDate)
  });

  const { data: channelsData } = useQuery({
    queryKey: ['channels', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchChannels(startDate, endDate)
  });

  const { data: cacData } = useQuery({
    queryKey: ['cac', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchCAC(startDate, endDate, 'channel')
  });

  const { data: ltvCacData } = useQuery({
    queryKey: ['ltv-cac', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchLTVvsCAC(startDate, endDate)
  });

  // Calculate previous period for comparison
  const previousPeriod = getPreviousPeriod(startDate, endDate);
  const { data: previousTrendsData } = useQuery({
    queryKey: ['trends', 'previous', previousPeriod.start.toISOString(), previousPeriod.end.toISOString()],
    queryFn: () => fetchTrends(previousPeriod.start, previousPeriod.end)
  });

  // Calculate overview metrics
  const totalSpend = channelData?.reduce((sum, item) => sum + item.spend, 0) || 0;
  const totalRevenue = channelData?.reduce((sum, item) => sum + item.revenue, 0) || 0;
  const totalProfit = channelData?.reduce((sum, item) => sum + item.profit, 0) || 0;
  const overallROAS = totalSpend > 0 ? totalRevenue / totalSpend : 0;
  const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  // Latest trends for change calculations
  const latestTrend = trendsData?.[0];
  const previousTrend = trendsData?.[1];
  const previousPeriodTrend = previousTrendsData?.[0]; // Compare to same period in previous timeframe
  
  const revenueChange = latestTrend && previousPeriodTrend 
    ? ((latestTrend.total_revenue - previousPeriodTrend.total_revenue) / previousPeriodTrend.total_revenue) * 100 
    : 0;

  const roasChange = latestTrend && previousPeriodTrend 
    ? ((latestTrend.roas - previousPeriodTrend.roas) / previousPeriodTrend.roas) * 100 
    : 0;

  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              Business Intelligence Dashboard
            </h1>
            <p className="text-muted-foreground">
              Performance insights across all marketing channels
            </p>
          </div>
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <span>Last updated: {new Date().toLocaleDateString()}</span>
          </div>
        </div>
        
        {/* Date Range Picker */}
        <DateRangePicker 
          startDate={startDate}
          endDate={endDate}
          onDateChange={handleDateChange}
        />
      </div>

      {/* Key Metrics Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Revenue"
          value={totalRevenue}
          change={revenueChange}
          changeType={revenueChange > 0 ? 'positive' : 'negative'}
          subtitle="Across all channels"
          icon={<DollarSign />}
          gradient="success"
        />
        <MetricCard
          title="Total Spend"
          value={totalSpend}
          subtitle="Marketing investment"
          icon={<Target />}
          gradient="warning"
        />
        <MetricCard
          title="Overall ROAS"
          value={overallROAS.toFixed(2)}
          change={roasChange}
          changeType={roasChange > 0 ? 'positive' : 'negative'}
          subtitle="Return on ad spend"
          icon={<TrendingUp />}
          gradient="primary"
        />
        <MetricCard
          title="Profit Margin"
          value={`${profitMargin.toFixed(1)}%`}
          subtitle="Overall profitability"
          icon={<BarChart3 />}
        />
      </div>

      {/* Main Dashboard Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="performance" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="channels" className="flex items-center gap-2">
            <PieChart className="h-4 w-4" />
            Channels
          </TabsTrigger>
          <TabsTrigger value="geography" className="flex items-center gap-2">
            <Map className="h-4 w-4" />
            Geography
          </TabsTrigger>
          <TabsTrigger value="campaigns" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Campaigns
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <TrendsChart startDate={startDate} endDate={endDate} />
            <ProfitabilityChart level="channel" startDate={startDate} endDate={endDate} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <AnomaliesDetection startDate={startDate} endDate={endDate} />
            <CACAnalysis startDate={startDate} endDate={endDate} />
          </div>
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance" className="space-y-6">
          <div className="grid gap-6">
            <ProfitabilityChart level="campaign" title="Campaign Performance" startDate={startDate} endDate={endDate} />
            <TopCampaignsTable startDate={startDate} endDate={endDate} />
          </div>
        </TabsContent>

        {/* Channels Tab */}
        <TabsContent value="channels" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <ChannelBreakdown startDate={startDate} endDate={endDate} />
            <FunnelAnalysis startDate={startDate} endDate={endDate} />
          </div>
        </TabsContent>

        {/* Geography Tab */}
        <TabsContent value="geography" className="space-y-6">
          <div className="grid gap-6">
            <ProfitabilityChart level="state" title="State Performance" startDate={startDate} endDate={endDate} />
          </div>
        </TabsContent>

        {/* Campaigns Tab */}
        <TabsContent value="campaigns" className="space-y-6">
          <TopCampaignsTable showDetails startDate={startDate} endDate={endDate} />
        </TabsContent>
      </Tabs>
    </div>
  );
};