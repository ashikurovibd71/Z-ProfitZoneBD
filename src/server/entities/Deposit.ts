import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne , type Relation } from 'typeorm';
import { User } from './User';

@Entity('deposits')
export class Deposit {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => User, (user: User) => user.deposits)
  user!: Relation<User>;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  @Column({ type: 'varchar' })
  paymentMethod!: string; // bkash, nagad, bank

  @Column({ type: 'varchar' })
  lastDigitNumber!: string;

  @Column({ type: 'varchar' })
  transactionId!: string;

  @Column({ type: 'varchar', default: 'pending' }) // pending, approved, rejected
  status!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
