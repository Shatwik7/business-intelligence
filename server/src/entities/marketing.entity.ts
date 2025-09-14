import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'marketing' })
export class Marketing {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar', nullable: true })
  channel: string; // Facebook, Google, TikTok

  @Column({ type: 'varchar', nullable: true })
  tactic: string;

  @Column({ type: 'varchar', nullable: true }) //NY, CA, TX...
  state: string;

  @Column({ type: 'varchar', nullable: true })
  campaign: string;

  @Column({ type: 'bigint', default: 0 })
  impressions: number;

  @Column({ type: 'bigint', default: 0 })
  clicks: number;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  spend: number;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  attributed_revenue: number;
}
