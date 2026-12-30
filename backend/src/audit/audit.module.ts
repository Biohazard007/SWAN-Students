import { Controller, Get, Global, Injectable, Module, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Admin } from '../admins/entities/admin.entity';
import { IsNull, Not, Repository } from 'typeorm';
import { AuditLog } from './audit-log.entity';

@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditLog) private repo: Repository<AuditLog>) {}

  record(admin: Admin, action: string, subject: string, studentId?: number, changes?: AuditLog['changes']) {
    return this.repo.insert({
      adminName: admin.name.trim(),
      action,
      subject: subject.trim(),
      studentId: studentId ?? null,
      changes: changes ?? null,
      createdAt: new Date(),
    });
  }

  async list(admin: Admin, { page, limit, studentId }: AuditQuery) {
    const [items, total] = await this.repo.findAndCount({
      // Account and sign-in events are for admins; everyone may see student history.
      where: studentId ? { studentId } : admin.role === 'admin' ? {} : { studentId: Not(IsNull()) },
      order: { id: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });
    return { data: { items, total } };
  }
}

export class AuditQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 25;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) studentId?: number;
}

@Controller('audit-logs')
@ApiTags('audit-logs')
@ApiBearerAuth()
export class AuditController {
  constructor(private audit: AuditService) {}
  @Get()
  list(@Query() query: AuditQuery, @Req() req: any) {
    return this.audit.list(req.user, query);
  }
}

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AuditLog])],
  controllers: [AuditController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
