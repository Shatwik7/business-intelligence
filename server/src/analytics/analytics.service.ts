import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Marketing } from '../entities/marketing.entity';
import { Business } from '../entities/business.entity';

@Injectable()
export class AnalyticsService {
    constructor(
        @InjectRepository(Marketing) private marketingRepo: Repository<Marketing>,
        @InjectRepository(Business) private businessRepo: Repository<Business>,

    ) { }

    
    normalizeDateInput(start?: string, end?: string) {
        const minDate = start ? new Date(start) : new Date('1970-01-01');
        const maxDate = end ? new Date(end) : new Date();
        const fmt = (d: Date) => {
            const y = d.getUTCFullYear();
            const m = String(d.getUTCMonth() + 1).padStart(2, '0');
            const dd = String(d.getUTCDate()).padStart(2, '0');
            return `${y}-${m}-${dd}`;
        };
        return { start: fmt(minDate), end: fmt(maxDate) };
    }

    formatDateUTC(value: any) {
        if (!value) return null;
        const d = new Date(value);
        if (isNaN(d.getTime())) return null;
        const y = d.getUTCFullYear();
        const m = String(d.getUTCMonth() + 1).padStart(2, '0');
        const day = String(d.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    async getKPIs(start?: string, end?: string) {
        const { start: s, end: e } = this.normalizeDateInput(start, end);

        const m = await this.marketingRepo
            .createQueryBuilder('m')
            .select('COALESCE(SUM(m.spend),0)', 'total_spend')
            .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'attributed_revenue')
            .where('m.date BETWEEN :s AND :e', { s, e })
            .getRawOne();

        const b = await this.businessRepo
            .createQueryBuilder('b')
            .select('COALESCE(SUM(b.total_revenue),0)', 'total_revenue')
            .addSelect('COALESCE(SUM(b.orders),0)', 'orders')
            .addSelect('COALESCE(SUM(b.new_customers),0)', 'new_customers')
            .addSelect('COALESCE(SUM(b.gross_profit),0)', 'gross_profit')
            .where('b.date BETWEEN :s AND :e', { s, e })
            .getRawOne();

        const total_spend = Number(m.total_spend || 0);
        const attributed_revenue = Number(m.attributed_revenue || 0);
        const total_revenue = Number(b.total_revenue || 0);
        const orders = Number(b.orders || 0);
        const new_customers = Number(b.new_customers || 0);
        const gross_profit = Number(b.gross_profit || 0);

        const roas = total_spend ? attributed_revenue / total_spend : null;
        const aov = orders ? total_revenue / orders : null;
        const cac = new_customers ? total_spend / new_customers : null;
        const mer = total_spend ? total_revenue / total_spend : null;
        const gross_margin = total_revenue ? gross_profit / total_revenue : null;

        return {
            total_revenue,
            total_spend,
            attributed_revenue,
            roas,
            orders,
            new_customers,
            aov,
            cac,
            mer,
            gross_profit,
            gross_margin,
        };
    }

    /**
     * Time series (one row per day)
     * @param start 
     * @param end 
     * @param channel 
     */
    async getTimeSeries(start?: string, end?: string, channel?: string) {
        const { start: s, end: e } = this.normalizeDateInput(start, end);

        // business aggregated by date
        const bizRows = await this.businessRepo
            .createQueryBuilder('b')
            .select('b.date', 'date')
            .addSelect('COALESCE(SUM(b.total_revenue),0)', 'total_revenue')
            .addSelect('COALESCE(SUM(b.orders),0)', 'orders')
            .addSelect('COALESCE(SUM(b.new_customers),0)', 'new_customers')
            .where('b.date BETWEEN :s AND :e', { s, e })
            .groupBy('b.date')
            .orderBy('b.date', 'ASC')
            .getRawMany();

        // marketing aggregated by date (optionally channel)
        const qb = this.marketingRepo
            .createQueryBuilder('m')
            .select('m.date', 'date')
            .addSelect('COALESCE(SUM(m.spend),0)', 'spend')
            .addSelect('COALESCE(SUM(m.impressions),0)', 'impressions')
            .addSelect('COALESCE(SUM(m.clicks),0)', 'clicks')
            .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'attributed_revenue')
            .where('m.date BETWEEN :s AND :e', { s, e })
            .groupBy('m.date')
            .orderBy('m.date', 'ASC');

        if (channel) qb.andWhere('m.channel = :channel', { channel });

        const mRows = await qb.getRawMany();

        // build a date-indexed map for full range
        const startDate = new Date(s + 'T00:00:00Z');
        const endDate = new Date(e + 'T00:00:00Z');
        const map = new Map<string, any>();
        for (let d = new Date(startDate); d <= endDate; d.setUTCDate(d.getUTCDate() + 1)) {
            const key = this.formatDateUTC(d);
            if (!key) continue;
            map.set(key, {
                date: key,
                total_revenue: 0,
                orders: 0,
                new_customers: 0,
                spend: 0,
                impressions: 0,
                clicks: 0,
                attributed_revenue: 0,
            });
        }

        bizRows.forEach(r => {
            const k = this.formatDateUTC(r.date);
            if (!k) return;
            const entry = map.get(k) || {};
            entry.total_revenue = Number(r.total_revenue || 0);
            entry.orders = Number(r.orders || 0);
            entry.new_customers = Number(r.new_customers || 0);
            map.set(k, entry);
        });

        mRows.forEach(r => {
            const k = this.formatDateUTC(r.date);
            if (!k) return;
            const entry = map.get(k) || {
                date: k,
                total_revenue: 0,
                orders: 0,
                new_customers: 0,
                spend: 0,
                impressions: 0,
                clicks: 0,
                attributed_revenue: 0,
            };
            entry.spend = Number(entry.spend || 0) + Number(r.spend || 0);
            entry.impressions = Number(entry.impressions || 0) + Number(r.impressions || 0);
            entry.clicks = Number(entry.clicks || 0) + Number(r.clicks || 0);
            entry.attributed_revenue = Number(entry.attributed_revenue || 0) + Number(r.attributed_revenue || 0);
            map.set(k, entry);
        });

        const out = Array.from(map.values()).sort((a, b) => (a.date > b.date ? 1 : -1)).map(row => {
            const ctr = row.impressions ? row.clicks / row.impressions : null;
            const roas = row.spend ? row.attributed_revenue / row.spend : null;
            return { ...row, ctr, roas };
        });

        return out;
    }


    /**
     * Channels summary
     * @param start 
     * @param end 
     * @returns 
     */
    async getChannels(start?: string, end?: string) {
        const { start: s, end: e } = this.normalizeDateInput(start, end);

        const rows = await this.marketingRepo
            .createQueryBuilder('m')
            .select('m.channel', 'channel')
            .addSelect('COALESCE(SUM(m.impressions),0)', 'impressions')
            .addSelect('COALESCE(SUM(m.clicks),0)', 'clicks')
            .addSelect('COALESCE(SUM(m.spend),0)', 'spend')
            .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'attributed_revenue')
            .where('m.date BETWEEN :s AND :e', { s, e })
            .groupBy('m.channel')
            .orderBy('spend', 'DESC')
            .getRawMany();

        const totalSpend = rows.reduce((acc, r) => acc + Number(r.spend || 0), 0);
        const totalRevenue = rows.reduce((acc, r) => acc + Number(r.attributed_revenue || 0), 0);

        return rows.map(r => {
            const impressions = Number(r.impressions || 0);
            const clicks = Number(r.clicks || 0);
            const spend = Number(r.spend || 0);
            const attributed_revenue = Number(r.attributed_revenue || 0);
            return {
                channel: r.channel,
                impressions,
                clicks,
                spend,
                attributed_revenue,
                ctr: impressions ? clicks / impressions : null,
                cpc: clicks ? spend / clicks : null,
                cpm: impressions ? (spend / impressions) * 1000 : null,
                roas: spend ? attributed_revenue / spend : null,
                spend_share: totalSpend ? spend / totalSpend : null,
                revenue_share: totalRevenue ? attributed_revenue / totalRevenue : null,
            };
        });
    }


    /**
     * Campaigns
     * @param start 
     * @param end 
     * @param channel 
     * @param minSpend 
     * @returns 
     */
    async getCampaigns(start?: string, end?: string, channel?: string, minSpend = 0) {
        const { start: s, end: e } = this.normalizeDateInput(start, end);

        const qb = this.marketingRepo
            .createQueryBuilder('m')
            .select('m.channel', 'channel')
            .addSelect('m.campaign', 'campaign')
            .addSelect('m.tactic', 'tactic')
            .addSelect('m.state', 'state')
            .addSelect('COALESCE(SUM(m.impressions),0)', 'impressions')
            .addSelect('COALESCE(SUM(m.clicks),0)', 'clicks')
            .addSelect('COALESCE(SUM(m.spend),0)', 'spend')
            .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'attributed_revenue')
            .where('m.date BETWEEN :s AND :e', { s, e })
            .groupBy('m.channel')
            .addGroupBy('m.campaign')
            .addGroupBy('m.tactic')
            .addGroupBy('m.state')
            .orderBy('spend', 'DESC');

        if (channel) qb.andWhere('m.channel = :channel', { channel });

        let rows = await qb.getRawMany();

        rows = rows
            .map(r => {
                const impressions = Number(r.impressions || 0);
                const clicks = Number(r.clicks || 0);
                const spend = Number(r.spend || 0);
                const attributed_revenue = Number(r.attributed_revenue || 0);
                return {
                    channel: r.channel,
                    campaign: r.campaign,
                    tactic: r.tactic,
                    state: r.state,
                    impressions,
                    clicks,
                    spend,
                    attributed_revenue,
                    ctr: impressions ? clicks / impressions : null,
                    cpc: clicks ? spend / clicks : null,
                    roas: spend ? attributed_revenue / spend : null,
                };
            })
            .filter(r => r.spend >= Number(minSpend || 0));

        return rows;
    }


    /**
     * Funnel
     * @param start 
     * @param end 
     * @param channel 
     * @returns 
     */
    async getFunnel(start?: string, end?: string, channel?: string) {
        const { start: s, end: e } = this.normalizeDateInput(start, end);

        const mQ = this.marketingRepo
            .createQueryBuilder('m')
            .select('COALESCE(SUM(m.impressions),0)', 'impressions')
            .addSelect('COALESCE(SUM(m.clicks),0)', 'clicks')
            .addSelect('COALESCE(SUM(m.spend),0)', 'spend')
            .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'attributed_revenue')
            .where('m.date BETWEEN :s AND :e', { s, e });

        if (channel) mQ.andWhere('m.channel = :channel', { channel });

        const m = await mQ.getRawOne();

        const b = await this.businessRepo
            .createQueryBuilder('b')
            .select('COALESCE(SUM(b.orders),0)', 'orders')
            .addSelect('COALESCE(SUM(b.new_customers),0)', 'new_customers')
            .where('b.date BETWEEN :s AND :e', { s, e })
            .getRawOne();

        const impressions = Number(m.impressions || 0);
        const clicks = Number(m.clicks || 0);
        const spend = Number(m.spend || 0);
        const attributed_revenue = Number(m.attributed_revenue || 0);
        const orders = Number(b.orders || 0);
        const new_customers = Number(b.new_customers || 0);

        const ctr = impressions ? clicks / impressions : null;
        const clicks_to_orders = clicks ? orders / clicks : null;
        const aov = orders ? (Number(attributed_revenue || 0) / orders) : null;
        const roas = spend ? attributed_revenue / spend : null;

        return {
            impressions,
            clicks,
            spend,
            attributed_revenue,
            orders,
            new_customers,
            ctr,
            clicks_to_orders,
            aov,
            roas,
        };
    }


    /**
     * Profitability (channel / campaign / state)
     * @param start 
     * @param end 
     * @param level 
     * @param limit 
     * @returns 
     */
    async getProfitability(start?: string, end?: string, level: 'channel' | 'campaign' | 'state' = 'channel', limit = 50) {
        const { start: s, end: e } = this.normalizeDateInput(start, end);

        if (level === 'channel') {
            const rows = await this.marketingRepo
                .createQueryBuilder('m')
                .select('m.channel', 'level')
                .addSelect('COALESCE(SUM(m.spend),0)', 'spend')
                .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'revenue')
                .where('m.date BETWEEN :s AND :e', { s, e })
                .groupBy('m.channel')
                .orderBy('spend', 'DESC')
                .getRawMany();

            return rows.map(r => {
                const spend = Number(r.spend || 0);
                const revenue = Number(r.revenue || 0);
                return {
                    level: r.level,
                    spend,
                    revenue,
                    profit: revenue - spend,
                    roas: spend ? revenue / spend : null,
                    profit_margin: revenue ? (revenue - spend) / revenue : null,
                };
            });
        } else if (level === 'campaign') {
            const rows = await this.marketingRepo
                .createQueryBuilder('m')
                .select('m.campaign', 'level')
                .addSelect('COALESCE(SUM(m.spend),0)', 'spend')
                .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'revenue')
                .where('m.date BETWEEN :s AND :e', { s, e })
                .groupBy('m.campaign')
                .orderBy('spend', 'DESC')
                .limit(limit)
                .getRawMany();

            return rows.map(r => {
                const spend = Number(r.spend || 0);
                const revenue = Number(r.revenue || 0);
                return {
                    level: r.level,
                    spend,
                    revenue,
                    profit: revenue - spend,
                    roas: spend ? revenue / spend : null,
                    profit_margin: revenue ? (revenue - spend) / revenue : null,
                };
            });
        } else {
            // state
            const rows = await this.marketingRepo
                .createQueryBuilder('m')
                .select('m.state', 'level')
                .addSelect('COALESCE(SUM(m.spend),0)', 'spend')
                .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'revenue')
                .where('m.date BETWEEN :s AND :e', { s, e })
                .groupBy('m.state')
                .orderBy('spend', 'DESC')
                .getRawMany();

            return rows.map(r => {
                const spend = Number(r.spend || 0);
                const revenue = Number(r.revenue || 0);
                return {
                    level: r.level,
                    spend,
                    revenue,
                    profit: revenue - spend,
                    roas: spend ? revenue / spend : null,
                    profit_margin: revenue ? (revenue - spend) / revenue : null,
                };
            });
        }
    }


    /**
     * State performance (heatmap-ready)
     * @param start 
     * @param end 
     * @returns 
     */
    async getStatePerformance(start?: string, end?: string) {
        const { start: s, end: e } = this.normalizeDateInput(start, end);

        const rows = await this.marketingRepo
            .createQueryBuilder('m')
            .select('m.state', 'state')
            .addSelect('COALESCE(SUM(m.spend),0)', 'spend')
            .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'attributed_revenue')
            .addSelect('COALESCE(SUM(m.impressions),0)', 'impressions')
            .addSelect('COALESCE(SUM(m.clicks),0)', 'clicks')
            .where('m.date BETWEEN :s AND :e', { s, e })
            .groupBy('m.state')
            .orderBy('spend', 'DESC')
            .getRawMany();

        const totalSpend = rows.reduce((acc, r) => acc + Number(r.spend || 0), 0);
        const totalRevenue = rows.reduce((acc, r) => acc + Number(r.attributed_revenue || 0), 0);

        return rows.map(r => {
            const spend = Number(r.spend || 0);
            const revenue = Number(r.attributed_revenue || 0);
            const impressions = Number(r.impressions || 0);
            const clicks = Number(r.clicks || 0);
            return {
                state: r.state,
                spend,
                revenue,
                impressions,
                clicks,
                ctr: impressions ? clicks / impressions : null,
                roas: spend ? revenue / spend : null,
                spend_share: totalSpend ? spend / totalSpend : null,
                revenue_share: totalRevenue ? revenue / totalRevenue : null,
                cac_estimate: null, // requires mapping new_customers by state; placeholder
            };
        });
    }


    /**
     * Trends (ROAS, MER, CAC over time) — returns daily series
     * @param start 
     * @param end 
     * @returns 
     */
    async getTrends(start?: string, end?: string) {
        // Leverage getTimeSeries and compute additional aggregated metrics
        const ts = await this.getTimeSeries(start, end);

        // compute MER = total_revenue / spend (daily); CAC estimate = spend / new_customers
        return ts.map(row => {
            const spend = Number(row.spend || 0);
            const total_revenue = Number(row.total_revenue || 0);
            const new_customers = Number(row.new_customers || 0);
            return {
                date: row.date,
                spend,
                total_revenue,
                attributed_revenue: Number(row.attributed_revenue || 0),
                roas: spend ? Number(row.attributed_revenue || 0) / spend : null,
                mer: spend ? total_revenue / spend : null,
                cac: new_customers ? spend / new_customers : null,
                orders: row.orders,
                new_customers,
            };
        });
    }

    /**
     *  Top campaigns (leaderboard)
     * @param start 
     * @param end 
     * @param metric 
     * @param limit 
     * @returns 
     */
    async getTopCampaigns(start?: string, end?: string, metric: 'roas' | 'spend' | 'revenue' | 'cpc' = 'roas', limit = 25) {
        const { start: s, end: e } = this.normalizeDateInput(start, end);

        // base aggregation
        const rows = await this.marketingRepo
            .createQueryBuilder('m')
            .select('m.campaign', 'campaign')
            .addSelect('COALESCE(SUM(m.impressions),0)', 'impressions')
            .addSelect('COALESCE(SUM(m.clicks),0)', 'clicks')
            .addSelect('COALESCE(SUM(m.spend),0)', 'spend')
            .addSelect('COALESCE(SUM(m.attributed_revenue),0)', 'revenue')
            .where('m.date BETWEEN :s AND :e', { s, e })
            .groupBy('m.campaign')
            .getRawMany();

        const enriched = rows.map(r => {
            const impressions = Number(r.impressions || 0);
            const clicks = Number(r.clicks || 0);
            const spend = Number(r.spend || 0);
            const revenue = Number(r.revenue || 0);
            return {
                campaign: r.campaign,
                impressions,
                clicks,
                spend,
                revenue,
                cpc: clicks ? spend / clicks : null,
                roas: spend ? revenue / spend : null,
                ctr: impressions ? clicks / impressions : null,
            };
        });

        // sort by metric
        let sorted;
        if (metric === 'spend') sorted = enriched.sort((a, b) => (b.spend || 0) - (a.spend || 0));
        else if (metric === 'revenue') sorted = enriched.sort((a, b) => (b.revenue || 0) - (a.revenue || 0));
        else if (metric === 'cpc') sorted = enriched.sort((a, b) => (a.cpc || Infinity) - (b.cpc || Infinity));
        else sorted = enriched.sort((a, b) => (b.roas || 0) - (a.roas || 0));

        return sorted.slice(0, Number(limit || 25));
    }


    /**
     * Anomalies detection (simple rolling z-score) for revenue/spend/orders
     * @param start 
     * @param end 
     * @param window 
     * @param threshold 
     * @returns 
     */
    async getAnomalies(start?: string, end?: string, window = 7, threshold = 2) {
        // fetch time series (daily)
        const ts = await this.getTimeSeries(start, end);

        // convert to simple arrays for metrics
        const arr = ts.map(r => ({
            date: r.date,
            total_revenue: Number(r.total_revenue || 0),
            spend: Number(r.spend || 0),
            orders: Number(r.orders || 0),
        }));

        // rolling mean/std and z-score
        const anomalies: any[] = [];
        for (let i = 0; i < arr.length; i++) {
            const startIdx = Math.max(0, i - window + 1);
            const windowSlice = arr.slice(startIdx, i + 1);
            const mean = (arrValKey => {
                const sum = windowSlice.reduce((s, x) => s + x[arrValKey], 0);
                return sum / windowSlice.length;
            });

            const std = (arrValKey => {
                const m = mean(arrValKey);
                const variance = windowSlice.reduce((s, x) => s + Math.pow(x[arrValKey] - m, 2), 0) / windowSlice.length;
                return Math.sqrt(variance);
            });

            const checkMetric = (key: 'total_revenue' | 'spend' | 'orders') => {
                const m = mean(key);
                const sdev = std(key);
                const value = arr[i][key];
                const z = sdev === 0 ? 0 : (value - m) / sdev;
                if (Math.abs(z) >= threshold) {
                    return { key, date: arr[i].date, value, mean: m, std: sdev, z: Number(z.toFixed(2)) };
                }
                return null;
            };

            ['total_revenue', 'spend', 'orders'].forEach((k: any) => {
                const res = checkMetric(k);
                if (res) anomalies.push(res);
            });
        }

        return { window: Number(window), threshold: Number(threshold), anomalies };
    }


    /**
     * CAC = Spend / New Customers
     * groupBy can be "platform" (Facebook/Google/TikTok)
     */
    async getCAC(start: string, end: string, groupBy: 'channel' | 'state' = 'channel') {
        return this.marketingRepo
            .createQueryBuilder('m')
            .leftJoin(Business, 'b', 'm.date = b.date') // join on date
            .select(`m.${groupBy}`, 'groupBy')
            .addSelect('SUM(m.spend)', 'totalSpend')
            .addSelect('SUM(b.new_customers)', 'newCustomers')
            .addSelect(`
                CASE 
                    WHEN SUM(b.new_customers) > 0 
                    THEN SUM(m.spend) / SUM(b.new_customers) 
                    ELSE 0 
                END`, 'cac')
            .where('m.date BETWEEN :start AND :end', { start, end })
            .andWhere('b.date BETWEEN :start AND :end', { start, end })
            .groupBy(`m.${groupBy}`)
            .orderBy('cac', 'ASC')
            .getRawMany();
    }
    /**
     * LTV vs CAC
     * LTV = Revenue / Customers
     */
    async getLTVvsCAC(start: string, end: string) {
        return this.businessRepo
            .createQueryBuilder('b')
            .leftJoin(Marketing, 'm', 'b.date = m.date') // join on date
            .select('SUM(b.total_revenue) / NULLIF(SUM(b.new_customers),0)', 'ltv')
            .addSelect('SUM(m.spend) / NULLIF(SUM(b.new_customers),0)', 'cac')
            .where('b.date BETWEEN :start AND :end', { start, end })
            .andWhere('m.date BETWEEN :start AND :end', { start, end })
            .getRawOne();
    }

    async getCACByCampaign(start: string, end: string) {
        const rawQuery = `
            SELECT 
                m.campaign,
                SUM(m.spend) AS "totalSpend",
                SUM(
                (m.spend / NULLIF(daily.total_spend,0)) * b.new_customers
                ) AS "attributedCustomers",
                CASE 
                WHEN SUM((m.spend / NULLIF(daily.total_spend,0)) * b.new_customers) = 0 
                THEN 0
                ELSE SUM(m.spend) / SUM((m.spend / NULLIF(daily.total_spend,0)) * b.new_customers)
                END AS "cac"
            FROM marketing m
            JOIN business b 
                ON m.date = b.date
            JOIN (
                SELECT date, SUM(spend) AS total_spend
                FROM marketing
                GROUP BY date
            ) daily ON daily.date = m.date
            WHERE m.date BETWEEN $1 AND $2
            GROUP BY m.campaign`;

        return await this.marketingRepo.query(rawQuery, [start, end]);
    }

    async getCampaignTimeSeries(
    start: string,
    end: string,
    campaign?: string,
    tactic?: string,
    state?: string,
    ) {
    let rawQuery = `
        SELECT
            m.date,
            m.campaign,
            m.tactic,
            m.state,
            SUM(m.impressions) AS impressions,
            SUM(m.clicks) AS clicks,
            SUM(m.spend) AS spend,
            SUM(m.attributed_revenue) AS attributed_revenue,
            COALESCE(SUM(m.clicks)::float / NULLIF(SUM(m.impressions),0), 0) AS ctr,
            COALESCE(SUM(m.spend)::float / NULLIF(SUM(m.clicks),0), 0) AS cpc,
            COALESCE(SUM(m.attributed_revenue)::float / NULLIF(SUM(m.spend),0), 0) AS roas,
            CASE 
                WHEN SUM(b.new_customers) = 0 THEN 0
                ELSE SUM(m.spend)::float / SUM(b.new_customers)
            END AS cac
        FROM marketing m
        LEFT JOIN business b ON m.date = b.date
        WHERE m.date BETWEEN $1 AND $2
    `;

    const params: any[] = [start, end];
    let paramIndex = 3;

    if (campaign) {
        rawQuery += ` AND m.campaign = $${paramIndex}`;
        params.push(campaign);
        paramIndex++;
    }

    if (tactic) {
        rawQuery += ` AND m.tactic = $${paramIndex}`;
        params.push(tactic);
        paramIndex++;
    }

    if (state) {
        rawQuery += ` AND m.state = $${paramIndex}`;
        params.push(state);
        paramIndex++;
    }

    rawQuery += `
        GROUP BY m.date, m.campaign, m.tactic, m.state
        ORDER BY m.date ASC
    `;

    return this.marketingRepo.query(rawQuery, params);
    }
}
