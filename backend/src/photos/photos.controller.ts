import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Req, Res, UploadedFile } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { sendStored, Upload } from '../utility/upload';
import { UpdatePhotoDto } from './dto/update-photo.dto';
import { PhotosService } from './photos.service';

@Controller('photos')
@ApiTags('photos')
@ApiBearerAuth()
export class PhotosController {
  constructor(private readonly service: PhotosService) {}

  @Post('create')
  @Upload('photos', 'image')
  upload(@UploadedFile() file, @Body('studentId', ParseIntPipe) studentId: number, @Body() { caption }: any, @Req() req: any) {
    return this.service.upload(studentId, String(caption || '').slice(0, 255), file.filename, req.user);
  }

  @Get('image/:imageName')
  fetchFile(@Param('imageName') imageName: string, @Res() res) {
    return sendStored(res, 'photos', imageName);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.service.remove(id, req.user);
  }

  @Patch(':id')
  updateCaption(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePhotoDto, @Req() req: any) {
    return this.service.updateCaption(id, dto, req.user);
  }
}
