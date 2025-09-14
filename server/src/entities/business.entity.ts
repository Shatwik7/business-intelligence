import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'business' })
export class Business {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'int', default: 0 })
  orders: number;

  @Column({ type: 'int', default: 0 })
  new_orders: number;

  @Column({ type: 'int', default: 0 })
  new_customers: number;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  total_revenue: number;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  gross_profit: number;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  cogs: number;
}
