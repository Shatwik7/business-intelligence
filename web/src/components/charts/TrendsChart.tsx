import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from "recharts";
import { fetchTrends } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

interface TrendsChartProps {
  startDate: Date;
  endDate: Date;
}

export const TrendsChart = ({ startDate, endDate }: TrendsChartProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['trends', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchTrends(startDate, endDate)
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Performance Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Performance Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Error loading trends data</p>
        </CardContent>
      </Card>
    );
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'Latest';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-foreground mb-2">
            {formatDate(label)}
          </p>
          <div className="space-y-1 text-sm">
            <p className="text-chart-1">
              Revenue: {formatCurrency(data.total_revenue || 0)}
            </p>
            <p className="text-chart-2">
              Spend: {formatCurrency(data.spend || 0)}
            </p>
            <p className="text-chart-3">
              ROAS: {(data.roas || 0).toFixed(2)}x
            </p>
            <p className="text-muted-foreground">
              Orders: {(data.orders || 0).toLocaleString()}
            </p>
            <p className="text-muted-foreground">
              New Customers: {(data.new_customers || 0).toLocaleString()}
            </p>
            <p className="text-muted-foreground">
              CAC: {formatCurrency(data.cac || 0)}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  // Calculate some key insights
  const latestData = data[0];
  const oldestData = data[data.length - 1];
  const revenueGrowth = oldestData && latestData ? 
    ((latestData.total_revenue - oldestData.total_revenue) / oldestData.total_revenue * 100) : 0;
  const roasImprovement = oldestData && latestData ? 
    ((latestData.roas - oldestData.roas) / oldestData.roas * 100) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Performance Trends Over Time
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={data.slice().reverse()} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="date" 
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickFormatter={formatDate}
            />
            <YAxis 
              yAxisId="currency"
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickFormatter={formatCurrency}
            />
            <YAxis 
              yAxisId="roas"
              orientation="right"
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickFormatter={(value) => `${value.toFixed(1)}x`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Line 
              yAxisId="currency"
              type="monotone" 
              dataKey="total_revenue" 
              stroke="hsl(var(--chart-1))" 
              strokeWidth={3}
              dot={{ fill: "hsl(var(--chart-1))", strokeWidth: 2, r: 4 }}
              name="Revenue"
            />
            <Line 
              yAxisId="currency"
              type="monotone" 
              dataKey="spend" 
              stroke="hsl(var(--chart-2))" 
              strokeWidth={2}
              dot={{ fill: "hsl(var(--chart-2))", strokeWidth: 2, r: 3 }}
              name="Spend"
            />
            <Line 
              yAxisId="roas"
              type="monotone" 
              dataKey="roas" 
              stroke="hsl(var(--chart-3))" 
              strokeWidth={2}
              dot={{ fill: "hsl(var(--chart-3))", strokeWidth: 2, r: 3 }}
              strokeDasharray="5 5"
              name="ROAS"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};