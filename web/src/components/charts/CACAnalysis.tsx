import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { fetchCAC, fetchLTVvsCAC } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, DollarSign, TrendingUp } from "lucide-react";

interface CACAnalysisProps {
  startDate: Date;
  endDate: Date;
}

export const CACAnalysis = ({ startDate, endDate }: CACAnalysisProps) => {
  const { data: cacData, isLoading: cacLoading } = useQuery({
    queryKey: ['cac', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchCAC(startDate, endDate, 'channel')
  });

  const { data: ltvCacData, isLoading: ltvLoading } = useQuery({
    queryKey: ['ltv-cac', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchLTVvsCAC(startDate, endDate)
  });

  const isLoading = cacLoading || ltvLoading;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Customer Acquisition Cost Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!cacData || !ltvCacData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Customer Acquisition Cost Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Error loading CAC data</p>
        </CardContent>
      </Card>
    );
  }

  const formatCurrency = (value: number | string) => {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (numValue >= 1000) {
      return `$${(numValue / 1000).toFixed(1)}K`;
    }
    return `$${numValue.toFixed(2)}`;
  };

  const ltvToCacRatio = parseFloat(ltvCacData.ltv) / parseFloat(ltvCacData.cac);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-foreground">{label}</p>
          <div className="space-y-1 text-sm">
            <p className="text-chart-1">
              CAC: {formatCurrency(data.cac)}
            </p>
            <p className="text-muted-foreground">
              Total Spend: {formatCurrency(data.totalSpend)}
            </p>
            <p className="text-muted-foreground">
              New Customers: {parseInt(data.newCustomers).toLocaleString()}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  const getRatioColor = (ratio: number) => {
    if (ratio >= 3) return 'success';
    if (ratio >= 2) return 'warning';
    return 'destructive';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Customer Acquisition Cost Analysis
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* LTV vs CAC Summary */}
        <div className="mb-6 p-4 rounded-lg bg-gradient-card">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-1">
                <DollarSign className="h-4 w-4" />
                Customer LTV
              </div>
              <div className="text-2xl font-bold text-success">
                {formatCurrency(ltvCacData.ltv)}
              </div>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-1">
                <Users className="h-4 w-4" />
                Average CAC
              </div>
              <div className="text-2xl font-bold text-warning">
                {formatCurrency(ltvCacData.cac)}
              </div>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-1">
                <TrendingUp className="h-4 w-4" />
                LTV:CAC Ratio
              </div>
              <div className="text-2xl font-bold">
                <Badge 
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  variant={getRatioColor(ltvToCacRatio) as any}
                  className="text-lg px-3 py-1"
                >
                  {ltvToCacRatio.toFixed(1)}:1
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="mt-4 text-center text-sm text-muted-foreground">
            {ltvToCacRatio >= 3 
              ? "Excellent! Strong unit economics with healthy customer lifetime value." 
              : ltvToCacRatio >= 2 
              ? "Good ratio, but there's room for improvement in customer retention." 
              : "Consider optimizing acquisition costs or improving customer lifetime value."
            }
          </div>
        </div>

        {/* CAC by Channel Chart */}
        <div className="mb-4">
          <h4 className="text-sm font-medium mb-4">Customer Acquisition Cost by Channel</h4>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={cacData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="groupBy" 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickFormatter={(value) => `$${value.toFixed(2)}`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="cac" 
                fill="hsl(var(--chart-1))" 
                name="CAC"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Channel Performance Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {cacData.map((channel, index) => {
            const channelRatio = parseFloat(ltvCacData.ltv) / parseFloat(channel.cac);
            return (
              <div key={channel.groupBy} className="p-3 rounded-lg border border-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{channel.groupBy}</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">CAC:</span>
                    <span className="font-medium">{formatCurrency(channel.cac)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Customers:</span>
                    <span>{parseInt(channel.newCustomers).toLocaleString()}</span>
                  </div>
                    <div className="flex justify-between">
                    <span className="text-muted-foreground">LTV:CAC</span>
                    <span>{channelRatio.toFixed(0)} : 1</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};