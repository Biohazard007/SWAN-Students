import { Module } from '@nestjs/common';
import { ReportCardsService } from './report-cards.service';
import { ReportCardsController } from './report-cards.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportCard } from './entities/report-card.entity';
import { Student } from '../students/entities/student.entity';
import { ResponseUtility } from '../utility/response.utility';

@Module({
  imports: [TypeOrmModule.forFeature([ReportCard, Student])],
  controllers: [ReportCardsController],
  providers: [ReportCardsService, ResponseUtility]
})
export class ReportCardsModule {}
