import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Req, Res, UploadedFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { sendStored, Upload } from '../utility/upload';
import { UpdateReportCardDto } from './dto/update-report-card.dto';
import { ReportCardsService } from './report-cards.service';

@Controller('report-cards')
@ApiTags('report-cards')
@ApiBearerAuth()
export class ReportCardsController {
  constructor(private readonly reportCardsService: ReportCardsService) {}

  @Post('create')
  @Upload('reportCards', 'document')
  upload(@UploadedFile() file, @Body('studentId', ParseIntPipe) studentId: number, @Body() dto: UpdateReportCardDto, @Req() req: any) {
    return this.reportCardsService.upload(studentId, dto, file.filename, req.user);
  }

  @Get('image/:imageName')
  fetchFile(@Param('imageName') imageName: string, @Res() res) {
    return sendStored(res, 'reportCards', imageName);
  }

  @Put('update-file')
  @Upload('reportCards', 'document')
  replaceFile(@UploadedFile() file, @Body('reportCardId', ParseIntPipe) id: number, @Req() req: any) {
    return this.reportCardsService.replaceFile(id, file.filename, req.user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.reportCardsService.remove(id, req.user);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateReportCardDto, @Req() req: any) {
    return this.reportCardsService.update(id, dto, req.user);
  }
}
