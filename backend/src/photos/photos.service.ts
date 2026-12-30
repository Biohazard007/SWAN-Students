import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Admin } from '../admins/entities/admin.entity';
import { AuditService } from '../audit/audit.module';
import { Student } from '../students/entities/student.entity';
import { DtoConverter } from '../utility/dto-converter.utils';
import { ResponseUtility } from '../utility/response.utility';
import { Repository } from 'typeorm';
import { UpdatePhotoDto } from './dto/update-photo.dto';
import { Photo } from './entities/photo.entity';

@Injectable()
export class PhotosService {
  constructor(
    @InjectRepository(Photo) private repo: Repository<Photo>,
    @InjectRepository(Student) private studentRepo: Repository<Student>,
    private responseUtility: ResponseUtility,
    private audit: AuditService,
  ) {}

  async upload(studentId: number, caption: string, fileName: string, admin: Admin) {
    const student = await this.studentRepo.findOneByOrFail({ id: studentId });
    if (student.isDeleted) throw new BadRequestException('This student is archived. Restore the record to add files.');
    const record = await this.repo.save(this.repo.create({ student, caption, fileName, isDeleted: false, uploadDate: new Date() }));
    await this.audit.record(admin, 'uploaded_photo', student.name, studentId);
    return this.responseUtility.getSuccess('Photo uploaded', DtoConverter.getPhotoDto(record));
  }

  async remove(id: number, admin: Admin) {
    const record = await this.findActive(id);
    await this.repo.update(id, { isDeleted: true });
    await this.audit.record(admin, 'removed_photo', record.student.name, record.student.id);
    return this.responseUtility.getSuccessMessage('Photo deleted.');
  }

  async updateCaption(id: number, { caption }: UpdatePhotoDto, admin: Admin) {
    const record = await this.findActive(id);
    await this.repo.update(id, { caption });
    await this.audit.record(admin, 'captioned_photo', record.student.name, record.student.id, [{ field: 'caption', from: record.caption, to: caption }]);
    return this.responseUtility.getSuccessData(DtoConverter.getPhotoDto({ ...record, caption }));
  }

  private async findActive(id: number) {
    const record = await this.repo.findOneOrFail({ where: { id, isDeleted: false } });
    if (record.student.isDeleted) throw new BadRequestException('This student is archived. Restore the record to change it.');
    return record;
  }
}
