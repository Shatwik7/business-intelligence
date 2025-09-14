import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

@Controller('api')
export class AnalyticsController {
    constructor(private analytics: AnalyticsService) { }

    @Get('kpis')
    getKPIs(@Query('start') start: string, @Query('end') end: string) {
        return this.analytics.getKPIs(start, end);
    }

    @Get('time-series')
    getTimeSeries(@Query('start') start: string, @Query('end') end: string, @Query('channel') channel: string) {
        return this.analytics.getTimeSeries(start, end, channel);
    }

    @Get('channels')
    getChannels(@Query('start') start: string, @Query('end') end: string) {
        return this.analytics.getChannels(start, end);
    }

    @Get('campaigns')
    getCampaigns(
        @Query('start') start: string,
        @Query('end') end: string,
        @Query('channel') channel: string,
        @Query('minSpend') minSpend: string,
    ) {
        return this.analytics.getCampaigns(start, end, channel, Number(minSpend || 0));
    }

    @Get('funnel')
    getFunnel(@Query('start') start: string, @Query('end') end: string, @Query('channel') channel: string) {
        return this.analytics.getFunnel(start, end, channel);
    }


    @Get('profitability')
    getProfitability(
        @Query('start') start: string,
        @Query('end') end: string,
        @Query('level') level: 'channel' | 'campaign' | 'state',
        @Query('limit') limit: string,
    ) {
        return this.analytics.getProfitability(start, end, level || 'channel', Number(limit || 50));
    }

    @Get('state-performance')
    getStatePerformance(@Query('start') start: string, @Query('end') end: string) {
        return this.analytics.getStatePerformance(start, end);
    }

    @Get('trends')
    getTrends(@Query('start') start: string, @Query('end') end: string) {
        return this.analytics.getTrends(start, end);
    }

    @Get('top-campaigns')
    getTopCampaigns(
        @Query('start') start: string,
        @Query('end') end: string,
        @Query('metric') metric: 'roas' | 'spend' | 'revenue' | 'cpc',
        @Query('limit') limit: string,
    ) {
        return this.analytics.getTopCampaigns(start, end, metric || 'roas', Number(limit || 25));
    }

    @Get('anomalies')
    getAnomalies(
        @Query('start') start: string,
        @Query('end') end: string,
        @Query('window') window: string,
        @Query('threshold') threshold: string,
    ) {
        return this.analytics.getAnomalies(start, end, Number(window || 7), Number(threshold || 2));
    }

    @Get('cac')
    getCAC(
        @Query('start') start: string,
        @Query('end') end: string,
        @Query('groupBy') groupBy: 'channel' | 'state' = 'channel',
    ) {
        return this.analytics.getCAC(start, end, groupBy);
    }

    @Get('ltv-vs-cac')
    getLTVvsCAC(@Query('start') start: string, @Query('end') end: string) {
        return this.analytics.getLTVvsCAC(start, end);
    }

    @Get('cac/campaign')
    getCACPerCampaign(@Query('start') start: string, @Query('end') end: string) {
        console.log('cac/campaign');
        return this.analytics.getCACByCampaign(start, end);
    }

    @Get('campaign/timeseries')
    getCampaignTimeSeries(
    @Query('start') start: string,
    @Query('end') end: string,
    @Query('campaign') campaign?: string,
    @Query('tactic') tactic?: string,
    @Query('state') state?: string,
    ) {
    return this.analytics.getCampaignTimeSeries(start, end, campaign, tactic, state);
    }


}
