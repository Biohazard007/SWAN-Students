import { Module } from '@nestjs/common';
import { PhotosService } from './photos.service';
import { PhotosController } from './photos.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Photo } from './entities/photo.entity';
import { Student } from '../students/entities/student.entity';
import { ResponseUtility } from '../utility/response.utility';

@Module({
  imports: [TypeOrmModule.forFeature([Photo, Student])],
  controllers: [PhotosController],
  providers: [PhotosService, ResponseUtility]
})
export class PhotosModule {}
