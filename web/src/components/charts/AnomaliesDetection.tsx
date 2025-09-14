import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { fetchAnomalies } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, TrendingUp, TrendingDown, Calendar } from "lucide-react";

interface AnomaliesDetectionProps {
  startDate: Date;
  endDate: Date;
}

export const AnomaliesDetection = ({ startDate, endDate }: AnomaliesDetectionProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['anomalies', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchAnomalies(startDate, endDate, 7, 2)
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Anomaly Detection</CardTitle>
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
          <CardTitle>Anomaly Detection</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Error loading anomalies data</p>
        </CardContent>
      </Card>
    );
  }

  const { anomalies } = data;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getAnomalyDescription = (anomaly: any) => {
    const { key, value, mean, z } = anomaly;
    const isPositive = z > 0;
    const percentage = Math.abs(((value - mean) / mean) * 100);
    
    const descriptions: Record<string, string> = {
      spend: isPositive 
        ? `Marketing spend spiked ${percentage.toFixed(1)}% above normal levels`
        : `Marketing spend dropped ${percentage.toFixed(1)}% below normal levels`,
      orders: isPositive
        ? `Order volume surged ${percentage.toFixed(1)}% above expected levels`
        : `Order volume fell ${percentage.toFixed(1)}% below expected levels`,
      revenue: isPositive
        ? `Revenue jumped ${percentage.toFixed(1)}% above forecasted levels`
        : `Revenue declined ${percentage.toFixed(1)}% below forecasted levels`,
      total_revenue: isPositive
        ? `Total revenue exceeded expectations by ${percentage.toFixed(1)}%`
        : `Total revenue underperformed by ${percentage.toFixed(1)}%`,
      new_customers: isPositive
        ? `New customer acquisition increased ${percentage.toFixed(1)}% above average`
        : `New customer acquisition decreased ${percentage.toFixed(1)}% below average`,
      roas: isPositive
        ? `Return on ad spend improved ${percentage.toFixed(1)}% above normal`
        : `Return on ad spend declined ${percentage.toFixed(1)}% below normal`
    };

    return descriptions[key] || `${key} showed unusual activity (${isPositive ? '+' : '-'}${percentage.toFixed(1)}%)`;
  };

  const getAnomalyIcon = (z: number) => {
    return z > 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />;
  };

  const getAnomalySeverity = (z: number) => {
    const absZ = Math.abs(z);
    if (absZ >= 3) return 'high';
    if (absZ >= 2.5) return 'medium';
    return 'low';
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'warning';
      default: return 'secondary';
    }
  };

  const formatValue = (key: string, value: number) => {
    if (key.includes('spend') || key.includes('revenue')) {
      if (value >= 1000000) {
        return `$${(value / 1000000).toFixed(1)}M`;
      } else if (value >= 1000) {
        return `$${(value / 1000).toFixed(0)}K`;
      }
      return `$${value.toFixed(0)}`;
    }
    return value.toLocaleString();
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-warning" />
          Anomaly Detection
          <Badge variant="outline" className="ml-auto">
            {anomalies.length} detected
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {anomalies.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-muted-foreground">
              No significant anomalies detected in the selected time period
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {anomalies.slice(0, 5).map((anomaly, index) => {
              const severity = getAnomalySeverity(anomaly.z);
              return (
                <div 
                  key={index}
                  className="flex items-start gap-3 p-3 rounded-lg border border-border/50 bg-card/50"
                >
                  <div className={`p-2 rounded-full ${
                    anomaly.z > 0 ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
                  }`}>
                    {getAnomalyIcon(anomaly.z)}
                  </div>
                  
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge 
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        variant={getSeverityColor(severity) as any}
                        className="text-xs"
                      >
                        {severity.toUpperCase()}
                      </Badge>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {formatDate(anomaly.date)}
                      </div>
                    </div>
                    
                    <p className="text-sm font-medium text-foreground">
                      {getAnomalyDescription(anomaly)}
                    </p>
                    
                    <div className="text-xs text-muted-foreground">
                      Actual: {formatValue(anomaly.key, anomaly.value)} | 
                      Expected: {formatValue(anomaly.key, anomaly.mean)} | 
                      Z-score: {anomaly.z.toFixed(2)}
                    </div>
                  </div>
                </div>
              );
            })}
            
            {anomalies.length > 5 && (
              <div className="text-center pt-2">
                <Badge variant="outline">
                  +{anomalies.length - 5} more anomalies
                </Badge>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};