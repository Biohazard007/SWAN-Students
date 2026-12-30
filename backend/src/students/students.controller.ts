import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req, Res, UploadedFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { sendStored, Upload } from '../utility/upload';
import { CreateStudentDto } from './dto/create-student.dto';
import { MergeSponsorsDto } from './dto/merge-sponsors.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { StudentsService } from './students.service';

@Controller('students')
@ApiTags('students')
@ApiBearerAuth()
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Post('create')
  create(@Body() dto: CreateStudentDto, @Req() req: any) {
    return this.studentsService.create(dto, req.user);
  }

  @Get()
  findAll(@Query('archived') archived?: string) {
    return this.studentsService.findAll(archived === 'true');
  }

  @Post('merge-sponsors')
  mergeSponsors(@Body() dto: MergeSponsorsDto, @Req() req: any) {
    return this.studentsService.mergeSponsors(dto, req.user);
  }

  @Post('profile-pic')
  @Upload('profilePic', 'image')
  uploadProfilePic(@UploadedFile() file, @Body('studentId', ParseIntPipe) studentId: number, @Req() req: any) {
    return this.studentsService.uploadProfilePic(studentId, file.filename, req.user);
  }

  @Get('profile-pic/:imageName')
  fetchProfilePic(@Param('imageName') imageName: string, @Res() res) {
    return sendStored(res, 'profilePic', imageName);
  }

  // The folder name is misspelled on the live server too, so it stays.
  @Post('birth-certificate')
  @Upload('birthCertifcate', 'document')
  uploadBirthCertificate(@UploadedFile() file, @Body('studentId', ParseIntPipe) studentId: number, @Req() req: any) {
    return this.studentsService.uploadBirthCertificate(studentId, file.filename, req.user);
  }

  @Get('birth-certificate/:imageName')
  fetchBirthCertificate(@Param('imageName') imageName: string, @Res() res) {
    return sendStored(res, 'birthCertifcate', imageName);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.studentsService.findOne(id, req.user);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStudentDto, @Req() req: any) {
    return this.studentsService.update(id, dto, req.user);
  }

  @Post(':id/restore')
  restore(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.studentsService.setArchived(id, false, req.user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.studentsService.setArchived(id, true, req.user);
  }
}
