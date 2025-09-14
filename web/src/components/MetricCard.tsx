import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeType?: 'positive' | 'negative' | 'neutral';
  subtitle?: string;
  icon?: React.ReactNode;
  gradient?: 'primary' | 'success' | 'warning' | 'card';
  className?: string;
}

export const MetricCard = ({
  title,
  value,
  change,
  changeType = 'neutral',
  subtitle,
  icon,
  gradient = 'card',
  className
}: MetricCardProps) => {
  const formatValue = (val: string | number) => {
    if (typeof val === 'number') {
      if (val >= 1000000) {
        return `$${(val / 1000000).toFixed(1)}M`;
      } else if (val >= 1000) {
        return `$${(val / 1000).toFixed(0)}K`;
      } else if (val < 1 && val > 0) {
        return val.toFixed(3);
      } else {
        return val.toLocaleString();
      }
    }
    return val;
  };

  const getChangeColor = () => {
    switch (changeType) {
      case 'positive':
        return 'text-success';
      case 'negative':
        return 'text-destructive';
      default:
        return 'text-muted-foreground';
    }
  };

  return (
    <Card className={cn(
      "relative overflow-hidden border-border/50 transition-all duration-300 hover:shadow-lg",
      gradient !== 'card' && `bg-gradient-${gradient}`,
      className
    )}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-foreground/80">
          {title}
        </CardTitle>
        {icon && (
          <div className="h-4 w-4 text-muted-foreground">
            {icon}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline space-x-2">
          <div className="text-2xl font-bold text-foreground">
            {formatValue(value)}
          </div>
          {change !== undefined && (
            <Badge
              variant="outline"
              className={cn(
                "text-xs font-medium border-current",
                getChangeColor()
              )}
            >
              {changeType === 'positive' ? (
                <TrendingUp className="h-3 w-3 mr-1" />
              ) : changeType === 'negative' ? (
                <TrendingDown className="h-3 w-3 mr-1" />
              ) : null}
              {change > 0 ? '+' : ''}{change.toFixed(1)}%
            </Badge>
          )}
        </div>
        {subtitle && (
          <p className="text-xs text-muted-foreground mt-1">
            {subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );
};