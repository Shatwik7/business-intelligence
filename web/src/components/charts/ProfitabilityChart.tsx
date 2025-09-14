import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
} from "recharts";
import { fetchProfitability } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";

interface ProfitabilityChartProps {
  level: 'channel' | 'campaign' | 'state';
  title?: string;
  limit?: number;
  startDate: Date;
  endDate: Date;
}

export const ProfitabilityChart = ({ 
  level, 
  title,
  limit = level === 'campaign' ? 10 : undefined,
  startDate,
  endDate
}: ProfitabilityChartProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['profitability', level, limit, startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchProfitability(level, startDate, endDate, limit)
  });

  const chartTitle = title || `${level.charAt(0).toUpperCase() + level.slice(1)} Profitability`;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{chartTitle}</CardTitle>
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
          <CardTitle>{chartTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Error loading data</p>
        </CardContent>
      </Card>
    );
  }

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  const formatROAS = (value: number) => `${value.toFixed(2)}x`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-foreground">{label}</p>
          <div className="space-y-1 text-sm">
            <p className="text-chart-2">
              Revenue: {formatCurrency(data.revenue)}
            </p>
            <p className="text-chart-3">
              Spend: {formatCurrency(data.spend)}
            </p>
            <p className="text-chart-1">
              Profit: {formatCurrency(data.profit)}
            </p>
            <p className="text-muted-foreground">
              ROAS: {formatROAS(data.roas)}
            </p>
            <p className="text-muted-foreground">
              Margin: {(data.profit_margin * 100).toFixed(1)}%
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          {chartTitle}
          <span className="text-sm font-normal text-muted-foreground">
            Revenue vs Spend vs Profit
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="level" 
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              angle={level === 'campaign' ? -45 : 0}
              textAnchor={level === 'campaign' ? 'end' : 'middle'}
              height={level === 'campaign' ? 80 : 60}
            />
            <YAxis 
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickFormatter={formatCurrency}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar 
              dataKey="revenue" 
              fill="hsl(var(--chart-2))" 
              name="Revenue"
              radius={[0, 0, 0, 0]}
            />
            <Bar 
              dataKey="spend" 
              fill="hsl(var(--chart-3))" 
              name="Spend"
              radius={[0, 0, 0, 0]}
            />
            <Bar 
              dataKey="profit" 
              fill="hsl(var(--chart-1))" 
              name="Profit"
              radius={[2, 2, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};