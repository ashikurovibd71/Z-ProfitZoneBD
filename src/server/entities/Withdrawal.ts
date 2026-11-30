import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn , type Relation } from 'typeorm';
import { User } from './User';

@Entity('withdrawals')
export class Withdrawal {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => User, (user: User) => user.withdrawals)
  @JoinColumn({ name: 'userId' })
  user!: Relation<User>;

  @Column({ type: 'varchar' })
  method!: string; // bkash, nagad, bank, etc.

  @Column({ type: 'varchar' })
  accountNumber!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount!: number;

  @Column({ type: 'varchar', default: 'pending' }) // pending, approved, rejected
  status!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
