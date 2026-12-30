import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Admin } from '../admins/entities/admin.entity';
import { AuditService } from '../audit/audit.module';
import { Photo } from '../photos/entities/photo.entity';
import { ReportCard } from '../report-cards/entities/report-card.entity';
import { Sponsor } from '../sponsor/entities/sponsor.entity';
import { adToBs, bsToAd } from '../utility/dates';
import { DtoConverter } from '../utility/dto-converter.utils';
import { ResponseUtility } from '../utility/response.utility';
import { In, Repository } from 'typeorm';
import { CreateStudentDto } from './dto/create-student.dto';
import { MergeSponsorsDto } from './dto/merge-sponsors.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { Student } from './entities/student.entity';

// The audit log says these changed, but never what they said.
const PRIVATE_FIELDS = ['disability', 'caste'];
const NULLABLE = ['birthDate', 'birthDateBs', 'sponsorStartDate', 'sponsorEndDate'];

@Injectable()
export class StudentsService {
  constructor(
    @InjectRepository(Student) private studentRepo: Repository<Student>,
    private responseUtility: ResponseUtility,
    @InjectRepository(ReportCard) private reportCardRepo: Repository<ReportCard>,
    @InjectRepository(Photo) private photoRepo: Repository<Photo>,
    @InjectRepository(Sponsor) private sponsorRepo: Repository<Sponsor>,
    private audit: AuditService,
  ) {}

  async create(dto: CreateStudentDto, admin: Admin) {
    const student = this.studentRepo.create({ ...EMPTY_STUDENT, ...clean(dto) });
    checkDates(student);
    await this.studentRepo.save(student);
    await this.audit.record(admin, 'created_student', student.name, student.id);
    return this.responseUtility.getSuccess('Student Created', DtoConverter.getStudentDetail(student, admin));
  }

  // shortcut: sends every student and the browser filters them. Fine to a few thousand; add paging here beyond that.
  async findAll(archived: boolean) {
    const [students, reportCards, photos, agreements] = await Promise.all([
      this.studentRepo.find({ where: { isDeleted: archived }, order: { id: 'DESC' } }),
      this.countByStudent(this.reportCardRepo),
      this.countByStudent(this.photoRepo),
      this.countByStudent(this.sponsorRepo),
    ]);
    return this.responseUtility.getSuccessData(
      students.map((student) =>
        DtoConverter.getStudentListItem(student, { reportCards: reportCards.get(+student.id) || 0, photos: photos.get(+student.id) || 0, agreements: agreements.get(+student.id) || 0 }),
      ),
    );
  }

  private async countByStudent(repo: Repository<any>): Promise<Map<number, number>> {
    const rows = await repo.createQueryBuilder('f').select('f.studentId', 'id').addSelect('COUNT(*)', 'n').where('f.isDeleted = 0').groupBy('f.studentId').getRawMany();
    return new Map(rows.map((row) => [+row.id, +row.n]));
  }

  async findOne(id: number, admin: Admin) {
    const student = await this.studentRepo.findOneByOrFail({ id });
    const options = { where: { student: { id }, isDeleted: false }, order: { uploadDate: 'DESC' as const } };
    const [reportCards, photos, sponsors] = await Promise.all([this.reportCardRepo.find(options), this.photoRepo.find(options), this.sponsorRepo.find(options)]);
    return this.responseUtility.getSuccessData(DtoConverter.getStudentDetail(student, admin, reportCards, photos, sponsors));
  }

  async update(id: number, dto: UpdateStudentDto, admin: Admin) {
    const student = await this.findActive(id);
    const patch = clean(dto);
    checkDates({ ...student, ...patch });
    const changes = Object.keys(patch)
      .filter((field) => (student[field] ?? '') !== (patch[field] ?? ''))
      .map((field) => (PRIVATE_FIELDS.includes(field) ? { field } : { field, from: student[field], to: patch[field] }));
    if (changes.length) {
      await this.studentRepo.update(id, patch);
      await this.audit.record(admin, 'updated_student', patch.name || student.name, id, changes);
    }
    return this.responseUtility.getSuccessMessage('Student modified.');
  }

  async setArchived(id: number, archived: boolean, admin: Admin) {
    const student = await this.studentRepo.findOneByOrFail({ id });
    if (student.isDeleted !== archived) {
      await this.studentRepo.update(id, { isDeleted: archived });
      await this.audit.record(admin, archived ? 'archived_student' : 'restored_student', student.name, id);
    }
    return this.responseUtility.getSuccessMessage(archived ? 'Student Deleted' : 'Student restored');
  }

  async mergeSponsors({ from, to }: MergeSponsorsDto, admin: Admin) {
    // The database ignores case and accents when comparing; "Muller" must not sweep up "Müller".
    const students = (await this.studentRepo.find({ where: { sponsorFullName: In(from) } })).filter((s) => from.includes(s.sponsorFullName) && s.sponsorFullName !== to);
    if (students.length) {
      await this.studentRepo.update({ id: In(students.map((s) => s.id)) }, { sponsorFullName: to });
      for (const s of students) {
        await this.audit.record(admin, 'updated_student', s.name, s.id, [{ field: 'sponsorFullName', from: s.sponsorFullName, to }]);
      }
    }
    return this.responseUtility.getSuccess('Sponsor updated', { students: students.length });
  }

  async uploadProfilePic(id: number, profilePicture: string, admin: Admin) {
    const student = await this.findActive(id);
    await this.studentRepo.update(id, { profilePicture });
    await this.audit.record(admin, 'uploaded_profile_photo', student.name, id);
    return this.responseUtility.getSuccess('Profile picture uploaded', DtoConverter.getStudentDetail({ ...student, profilePicture }, admin));
  }

  async uploadBirthCertificate(id: number, birthCertificate: string, admin: Admin) {
    const student = await this.findActive(id);
    await this.studentRepo.update(id, { birthCertificate });
    await this.audit.record(admin, 'uploaded_birth_certificate', student.name, id);
    return this.responseUtility.getSuccess('Birth Certificate uploaded', DtoConverter.getStudentDetail({ ...student, birthCertificate }, admin));
  }

  private async findActive(id: number) {
    const student = await this.studentRepo.findOneByOrFail({ id });
    if (student.isDeleted) throw new BadRequestException('This student is archived. Restore the record to change it.');
    return student;
  }
}

const EMPTY_STUDENT: Partial<Student> = {
  caste: '', temporaryAddress: '', majorSubject: '', disability: '', fatherName: '', motherName: '', fatherProfession: '', motherProfession: '',
  noOfSiblings: 0, ownHomeOrLand: '', familyExpenditure: 0, recommendedBy: '', sponsorFullName: '', sponsorWhatsapp: '', sponsorEmail: '', sponsorAmount: 0, isDeleted: false,
};

/** Drops absent fields and keeps the two birth dates in step. BS wins, because that is what Nepali documents carry. */
function clean(dto: UpdateStudentDto): Partial<Student> {
  const patch: any = {};
  for (const [field, value] of Object.entries(dto)) {
    if (value === undefined || (value === null && !NULLABLE.includes(field))) continue;
    patch[field] = value;
  }
  if (patch.birthDateBs) patch.birthDate = bsToAd(patch.birthDateBs);
  else if (patch.birthDate) patch.birthDateBs = adToBs(patch.birthDate);
  return patch;
}

function checkDates(student: Partial<Student>) {
  const today = new Date().toISOString().slice(0, 10);
  if (student.birthDate > today) throw new BadRequestException('Date of birth is in the future. If it is a BS date, use the BS field.');
  if (student.sponsorStartDate && student.sponsorEndDate && student.sponsorEndDate < student.sponsorStartDate) {
    throw new BadRequestException('Sponsorship ends before it starts');
  }
}
