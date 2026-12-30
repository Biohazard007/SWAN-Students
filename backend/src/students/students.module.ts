import { Module } from '@nestjs/common';
import { StudentsService } from './students.service';
import { StudentsController } from './students.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Student } from './entities/student.entity';
import { ResponseUtility } from '../utility/response.utility';
import { ReportCard } from '../report-cards/entities/report-card.entity';
import { Photo } from '../photos/entities/photo.entity';
import { Sponsor } from '../sponsor/entities/sponsor.entity';

@Module({
  imports:[TypeOrmModule.forFeature([Student, ReportCard, Photo, Sponsor])],
  controllers: [StudentsController],
  providers: [StudentsService,ResponseUtility]
})
export class StudentsModule {}
