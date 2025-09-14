import 'reflect-metadata';
import * as fs from 'fs';
import * as path from 'path';
import * as csv from 'fast-csv';
import { DataSource } from 'typeorm';
import { Marketing } from './entities/marketing.entity';
import { Business } from './entities/business.entity';
import * as dotenv from 'dotenv';
dotenv.config();

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || 'postgres',
  database: process.env.DB_NAME || 'marketing',
  entities: [Marketing, Business],
  synchronize: true,
});

function sanitizeNumber(val: any) {
  if (val === undefined || val === null || val === '') return 0;
  const s = String(val).replace(/[,$₹£]/g, '').trim();
  const n = Number(s);
  return Number.isNaN(n) ? 0 : n;
}

async function importMarketing(filePath: string, channel: string) {
  return new Promise<void>((resolve, reject) => {
    const rows: Partial<Marketing>[] = [];
    fs.createReadStream(filePath)
      .pipe(csv.parse({ headers: true, trim: true }))
      .on('error', error => reject(error))
      .on('data', (row: any) => {
        rows.push({
          date: row.date,
          channel,
          tactic: row.tactic || row.Tactic || row['tactic'] || null,
          state: row.state || row.State || row['state'] || null,
          campaign: row.campaign || row.Campaign || row['campaign'] || null,
          impressions: sanitizeNumber(row.impression || row.impressions || row['impression'] || row.Impressions),
          clicks: sanitizeNumber(row.clicks || row['clicks'] || row.Clicks),
          spend: sanitizeNumber(row.spend || row['spend'] || row.Spend),
          attributed_revenue: sanitizeNumber(row.attributed_revenue || row['attributed revenue'] || row.revenue || row.Revenue || 0),
        });
      })
      .on('end', async () => {
        const repo = AppDataSource.getRepository(Marketing);
        // bulk save in chunks of 500
        const chunkSize = 500;
        for (let i = 0; i < rows.length; i += chunkSize) {
          const chunk = rows.slice(i, i + chunkSize);
          await repo.save(chunk);
          process.stdout.write(`.${Math.min(i + chunkSize, rows.length)}/${rows.length}`);
        }
        process.stdout.write('\n');
        resolve();
      });
  });
}

async function importBusiness(filePath: string) {
  return new Promise<void>((resolve, reject) => {
    const rows: Partial<Business>[] = [];
    fs.createReadStream(filePath)
      .pipe(csv.parse({ headers: true, trim: true }))
      .on('error', error => reject(error))
      .on('data', (row: any) => {
        rows.push({
          date: row.date,
          orders: sanitizeNumber(row.orders || row.Orders),
          new_orders: sanitizeNumber(row.new_orders || row.newOrders || row['new orders']),
          new_customers: sanitizeNumber(row.new_customers || row.newCustomers || row['new customers']),
          total_revenue: sanitizeNumber(row.total_revenue || row.totalRevenue || row.Revenue || row['total revenue']),
          gross_profit: sanitizeNumber(row.gross_profit || row.grossProfit || row['gross profit']),
          cogs: sanitizeNumber(row.cogs || row.COGS || row['COGS']),
        });
      })
      .on('end', async () => {
        const repo = AppDataSource.getRepository(Business);
        const chunkSize = 500;
        for (let i = 0; i < rows.length; i += chunkSize) {
          const chunk = rows.slice(i, i + chunkSize);
          await repo.save(chunk);
          process.stdout.write(`.${Math.min(i + chunkSize, rows.length)}/${rows.length}`);
        }
        process.stdout.write('\n');
        resolve();
      });
  });
}
async function eraseAllData() {
  await AppDataSource.getRepository(Marketing).clear();
  await AppDataSource.getRepository(Business).clear();
  console.log('All data erased from Marketing and Business tables');
}
export async function seeder() {
  await AppDataSource.initialize();
  console.log('DB connected');

  // Function to erase all data from tables
  await eraseAllData();
  // paths: adapt if your CSVs are in a different folder. This expects backend/data/
  const dataDir = path.resolve(__dirname, '../data'); // create backend/data and put csvs there
  await importMarketing(path.join(dataDir, 'Facebook.csv'), 'Facebook');
  await importMarketing(path.join(dataDir, 'Google.csv'), 'Google');
  await importMarketing(path.join(dataDir, 'TikTok.csv'), 'TikTok');
  await importBusiness(path.join(dataDir, 'business.csv'));
  console.log('Seeding complete');
}

