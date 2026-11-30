import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany , type Relation } from 'typeorm';
import { UserTask } from './UserTask';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  title!: string;

  @Column({ type: 'varchar' })
  url!: string;

  @Column({ type: 'varchar', default: 'auto' }) // auto, manual, subscribe, like, etc.
  type!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  rewardAmount!: number;

  @Column({ type: 'int', default: 30 }) // Time in seconds required to complete
  durationSeconds!: number;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @OneToMany(() => UserTask, (userTask: UserTask) => userTask.task)
  userTasks!: Relation<UserTask>[];

  @CreateDateColumn()
  createdAt!: Date;
}
