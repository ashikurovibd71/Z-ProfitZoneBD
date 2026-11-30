import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany , type Relation } from 'typeorm';
import { Deposit } from './Deposit';
import { UserPackage } from './UserPackage';
import { UserTask } from './UserTask';
import { Withdrawal } from './Withdrawal';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  fullName!: string;

  @Column({ type: 'varchar', unique: true })
  phone!: string;

  @Column({ type: 'varchar', unique: true, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar' })
  passwordHash!: string;

  @Column({ type: 'varchar', nullable: true })
  profilePicture!: string | null;

  @Column({ type: 'varchar', nullable: true })
  nidFront!: string | null;

  @Column({ type: 'varchar', nullable: true })
  nidBack!: string | null;

  @Column({ type: 'varchar', default: 'pending' }) // pending, approved, rejected
  kycStatus!: string;

  @Column({ type: 'varchar', default: 'user' }) // admin, user
  role!: string;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  walletBalance!: number;

  @OneToMany(() => Deposit, (deposit: Deposit) => deposit.user)
  deposits!: Relation<Deposit>[];

  @OneToMany(() => UserPackage, (userPackage: UserPackage) => userPackage.user)
  userPackages!: Relation<UserPackage>[];

  @OneToMany(() => UserTask, (userTask: UserTask) => userTask.user)
  userTasks!: Relation<UserTask>[];

  @OneToMany(() => Withdrawal, (withdrawal: Withdrawal) => withdrawal.user)
  withdrawals!: Relation<Withdrawal>[];

  @Column({ type: 'timestamp', nullable: true })
  lastLogin!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @Column({ type: 'varchar', unique: true, nullable: true })
  referralCode!: string | null;

  @Column({ type: 'varchar', nullable: true })
  referredBy!: string | null;
}
