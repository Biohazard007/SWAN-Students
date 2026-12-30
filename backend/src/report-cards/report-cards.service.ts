import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Admin } from '../admins/entities/admin.entity';
import { AuditService } from '../audit/audit.module';
import { Student } from '../students/entities/student.entity';
import { DtoConverter } from '../utility/dto-converter.utils';
import { ResponseUtility } from '../utility/response.utility';
import { Repository } from 'typeorm';
import { UpdateReportCardDto } from './dto/update-report-card.dto';
import { ReportCard } from './entities/report-card.entity';

@Injectable()
export class ReportCardsService {
  constructor(
    @InjectRepository(ReportCard) private repo: Repository<ReportCard>,
    @InjectRepository(Student) private studentRepo: Repository<Student>,
    private responseUtility: ResponseUtility,
    private audit: AuditService,
  ) {}

  async upload(studentId: number, { year, semester }: UpdateReportCardDto, fileName: string, admin: Admin) {
    const student = await this.studentRepo.findOneByOrFail({ id: studentId });
    if (student.isDeleted) throw new BadRequestException('This student is archived. Restore the record to add files.');
    const reportCard = await this.repo.save(this.repo.create({ student, year, semester: semester || null, fileName, isDeleted: false, uploadDate: new Date() }));
    await this.audit.record(admin, 'uploaded_report_card', student.name, studentId, [{ field: 'year', to: year }]);
    return this.responseUtility.getSuccess('New Report Card Saved', DtoConverter.getReportCardDto(reportCard));
  }

  async replaceFile(id: number, fileName: string, admin: Admin) {
    const reportCard = await this.findActive(id);
    await this.repo.update(id, { fileName });
    await this.audit.record(admin, 'replaced_report_card', reportCard.student.name, reportCard.student.id, [{ field: 'year', to: reportCard.year }]);
    return this.responseUtility.getSuccess('Report card file replaced', DtoConverter.getReportCardDto({ ...reportCard, fileName }));
  }

  async remove(id: number, admin: Admin) {
    const reportCard = await this.findActive(id);
    await this.repo.update(id, { isDeleted: true });
    await this.audit.record(admin, 'removed_report_card', reportCard.student.name, reportCard.student.id, [{ field: 'year', from: reportCard.year }]);
    return this.responseUtility.getSuccessMessage('Report card deleted.');
  }

  async update(id: number, { year, semester }: UpdateReportCardDto, admin: Admin) {
    const reportCard = await this.findActive(id);
    const patch = { year, semester: semester || null };
    await this.repo.update(id, patch);
    await this.audit.record(admin, 'updated_report_card', reportCard.student.name, reportCard.student.id, [{ field: 'year', from: reportCard.year, to: year }]);
    return this.responseUtility.getSuccessData(DtoConverter.getReportCardDto({ ...reportCard, ...patch }));
  }

  private async findActive(id: number) {
    const record = await this.repo.findOneOrFail({ where: { id, isDeleted: false } });
    if (record.student.isDeleted) throw new BadRequestException('This student is archived. Restore the record to change it.');
    return record;
  }
}
