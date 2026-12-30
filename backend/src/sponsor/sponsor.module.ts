import { Module } from '@nestjs/common';
import { SponsorService } from './sponsor.service';
import { SponsorController } from './sponsor.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sponsor } from './entities/sponsor.entity';
import { Student } from '../students/entities/student.entity';
import { ResponseUtility } from '../utility/response.utility';

@Module({
  imports: [TypeOrmModule.forFeature([Sponsor, Student])],
  controllers: [SponsorController],
  providers: [SponsorService, ResponseUtility]
})
export class SponsorModule {}
