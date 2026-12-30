import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Admin } from '../admins/entities/admin.entity';
import { AuditService } from '../audit/audit.module';
import { Student } from '../students/entities/student.entity';
import { DtoConverter } from '../utility/dto-converter.utils';
import { ResponseUtility } from '../utility/response.utility';
import { Repository } from 'typeorm';
import { UpdateSponsorDto } from './dto/update-sponsor.dto';
import { Sponsor } from './entities/sponsor.entity';

@Injectable()
export class SponsorService {
  constructor(
    @InjectRepository(Sponsor) private repo: Repository<Sponsor>,
    @InjectRepository(Student) private studentRepo: Repository<Student>,
    private responseUtility: ResponseUtility,
    private audit: AuditService,
  ) {}

  async upload(studentId: number, caption: string, fileName: string, admin: Admin) {
    const student = await this.studentRepo.findOneByOrFail({ id: studentId });
    if (student.isDeleted) throw new BadRequestException('This student is archived. Restore the record to add files.');
    const record = await this.repo.save(this.repo.create({ student, caption, fileName, isDeleted: false, uploadDate: new Date() }));
    await this.audit.record(admin, 'uploaded_agreement', student.name, studentId);
    return this.responseUtility.getSuccess('Document uploaded', DtoConverter.getSponsorDto(record));
  }

  async remove(id: number, admin: Admin) {
    const record = await this.findActive(id);
    await this.repo.update(id, { isDeleted: true });
    await this.audit.record(admin, 'removed_agreement', record.student.name, record.student.id);
    return this.responseUtility.getSuccessMessage('Document deleted.');
  }

  async updateCaption(id: number, { caption }: UpdateSponsorDto, admin: Admin) {
    const record = await this.findActive(id);
    await this.repo.update(id, { caption });
    await this.audit.record(admin, 'captioned_agreement', record.student.name, record.student.id, [{ field: 'caption', from: record.caption, to: caption }]);
    return this.responseUtility.getSuccessData(DtoConverter.getSponsorDto({ ...record, caption }));
  }

  private async findActive(id: number) {
    const record = await this.repo.findOneOrFail({ where: { id, isDeleted: false } });
    if (record.student.isDeleted) throw new BadRequestException('This student is archived. Restore the record to change it.');
    return record;
  }
}
