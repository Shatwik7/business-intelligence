import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { fetchTopCampaigns } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowUpIcon, ArrowDownIcon } from "lucide-react";

interface TopCampaignsTableProps {
  showDetails?: boolean;
  startDate: Date;
  endDate: Date;
}

export const TopCampaignsTable = ({ showDetails = false, startDate, endDate }: TopCampaignsTableProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['top-campaigns', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => fetchTopCampaigns('roas', 15, startDate, endDate)
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Top Performing Campaigns</CardTitle>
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
          <CardTitle>Top Performing Campaigns</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Error loading campaigns data</p>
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

  const formatPercentage = (value: number) => `${(value * 100).toFixed(2)}%`;

  const getROASBadge = (roas: number) => {
    if (roas >= 3) return { variant: "default" as const, icon: <ArrowUpIcon className="h-3 w-3" /> };
    if (roas >= 2) return { variant: "secondary" as const, icon: null };
    return { variant: "destructive" as const, icon: <ArrowDownIcon className="h-3 w-3" /> };
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Performing Campaigns</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead className="text-right">ROAS</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Spend</TableHead>
                <TableHead className="text-right">CTR</TableHead>
                {showDetails && (
                  <>
                    <TableHead className="text-right">Impressions</TableHead>
                    <TableHead className="text-right">Clicks</TableHead>
                    <TableHead className="text-right">CPC</TableHead>
                  </>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((campaign, index) => {
                const roasBadge = getROASBadge(campaign.roas);
                return (
                  <TableRow key={index}>
                    <TableCell className="font-medium max-w-xs">
                      <div className="truncate" title={campaign.campaign}>
                        {campaign.campaign}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant={roasBadge.variant} className="flex items-center gap-1 w-fit ml-auto">
                        {roasBadge.icon}
                        {campaign.roas.toFixed(2)}x
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(campaign.revenue)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(campaign.spend)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatPercentage(campaign.ctr)}
                    </TableCell>
                    {showDetails && (
                      <>
                        <TableCell className="text-right">
                          {campaign.impressions.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          {campaign.clicks.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(campaign.cpc)}
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};