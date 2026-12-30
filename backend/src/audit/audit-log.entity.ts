import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class AuditLog {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column()
  adminName: string;

  @Column({ length: 40 })
  action: string;

  /** What it happened to, kept as text so history survives later renames. */
  @Column()
  subject: string;

  @Index()
  @Column({ type: 'bigint', nullable: true })
  studentId: number;

  @Column({ type: 'simple-json', nullable: true })
  changes: { field: string; from?: any; to?: any }[];

  @Index()
  @Column()
  createdAt: Date;
}
