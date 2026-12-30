import * as bcrypt from 'bcrypt';
import { Role } from '../../auth/access';
import { BeforeInsert, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Admin {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ unique: true })
  username: string;

  @Column()
  password: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column()
  createdDate: Date;

  @Column({ type: 'varchar', length: 16, default: 'viewer' })
  role: Role;

  @Column({ default: true })
  isActive: boolean;

  /** Raised to sign out every existing session of this account. */
  @Column({ default: 0 })
  tokenVersion: number;

  @Column({ nullable: true })
  lastSignIn: Date;

  @BeforeInsert()
  async hashPassword() {
    this.password = await bcrypt.hash(this.password, 10);
  }
}
