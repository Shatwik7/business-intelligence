import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip 
} from "recharts";
import { fetchChannels } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";

interface ChannelBreakdownProps {
  startDate: Date;
  endDate: Date;
}

export const ChannelBreakdown = ({ startDate, endDate }: ChannelBreakdownProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['channels', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchChannels(startDate, endDate)
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Channel Performance Breakdown</CardTitle>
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
          <CardTitle>Channel Performance Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Error loading channel data</p>
        </CardContent>
      </Card>
    );
  }

  const COLORS = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))'
  ];

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-foreground">{data.channel}</p>
          <div className="space-y-1 text-sm">
            <p className="text-chart-1">
              Revenue: {formatCurrency(data.attributed_revenue)}
            </p>
            <p className="text-chart-2">
              Spend: {formatCurrency(data.spend)}
            </p>
            <p className="text-chart-3">
              ROAS (Return on Ad Spend): {data.roas.toFixed(2)}x
            </p>
            <p className="text-muted-foreground">
              Click-Through Rate (CTR): {(data.ctr * 100).toFixed(2)}%
            </p>
            <p className="text-muted-foreground">
              CPC: ${data.cpc}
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
        <CardTitle>Channel Performance Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              outerRadius={120}
              fill="#8884d8"
              dataKey="spend"
              stroke="hsl(var(--background))"
              strokeWidth={2}
            >
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[index % COLORS.length]} 
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        
        {/* Performance Summary */}
        <div className="mt-4 grid grid-cols-3 gap-4 pt-4 border-t border-border">
          {data.map((channel, index) => (
            <div key={channel.channel} className="text-center">
              <div 
                className="inline-block w-3 h-3 rounded-full mb-2"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <div className="text-sm font-medium">{channel.channel}</div>
              <div className="text-xs text-muted-foreground">
                ROAS: {channel.roas.toFixed(2)}x
              </div>
              <div className="text-xs text-muted-foreground">
                {(channel.spend_share * 100).toFixed(1)}% spend share
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};