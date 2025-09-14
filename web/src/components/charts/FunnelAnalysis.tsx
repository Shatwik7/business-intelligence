import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { fetchFunnel } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, MousePointer, ShoppingCart, Users } from "lucide-react";

interface FunnelAnalysisProps {
  startDate: Date;
  endDate: Date;
}

export const FunnelAnalysis = ({ startDate, endDate }: FunnelAnalysisProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['funnel', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchFunnel(startDate, endDate)
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Conversion Funnel</CardTitle>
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
          <CardTitle>Conversion Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Error loading funnel data</p>
        </CardContent>
      </Card>
    );
  }

  const formatNumber = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}K`;
    }
    return value.toLocaleString();
  };

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  const conversionRate = (data.orders / data.clicks) * 100;
  const newCustomerRate = (data.new_customers / data.orders) * 100;

  const funnelSteps = [
    {
      icon: <Eye className="h-5 w-5" />,
      title: "Impressions",
      value: data.impressions,
      percentage: 100, // NO USE BUT it's ok
      color: "chart-1"
    },
    {
      icon: <MousePointer className="h-5 w-5" />,
      title: "Clicks",
      value: data.clicks,
      percentage: data.ctr * 100,
      color: "chart-2"
    },
    {
      icon: <ShoppingCart className="h-5 w-5" />,
      title: "Orders",
      value: data.orders,
      percentage: conversionRate,
      color: "chart-3"
    },
    {
      icon: <Users className="h-5 w-5" />,
      title: "New Customers",
      value: data.new_customers,
      percentage: newCustomerRate,
      color: "chart-4"
    }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Conversion Funnel
          <Badge variant="outline">
            ROAS: {data.roas.toFixed(2)}x
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {funnelSteps.map((step, index) => {
            const isLast = index === funnelSteps.length - 1;
            const width = step.percentage;
            
            return (
              <div key={step.title} className="relative">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-full bg-${step.color}/10 text-${step.color}`}>
                      {step.icon}
                    </div>
                    <span className="font-medium">{step.title}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{formatNumber(step.value)}</div>
                    <div className="text-xs text-muted-foreground">
                      {step.percentage.toFixed(2)}%
                    </div>
                  </div>
                </div>
                
                <div className="relative h-8 bg-muted rounded-lg overflow-hidden">
                  <div 
                    className={`h-full bg-${step.color} transition-all duration-700 ease-out`}
                    style={{ width: `${Math.max(width, 5)}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-foreground">
                    {step.percentage.toFixed(1)}%
                  </div>
                </div>
                
                {!isLast && (
                  <div className="flex justify-center my-2">
                    <div className="w-px h-4 bg-border" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Key Metrics */}
        <div className="mt-6 pt-4 border-t border-border">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-xs text-muted-foreground">CTR (Click-Through Rate)</div>
              <div className="font-semibold">{(data.ctr * 100).toFixed(2)}%</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">CVR (Conversion Rate)</div>
              <div className="font-semibold">{(data.clicks_to_orders * 100).toFixed(2)}%</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">AOV (Average Order Value)</div>
              <div className="font-semibold">{formatCurrency(data.aov)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Revenue</div>
              <div className="font-semibold">{formatCurrency(data.attributed_revenue)}</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};