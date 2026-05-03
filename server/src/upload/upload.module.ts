import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller';
import { CloudinaryModule } from '@/common/cloudinary/cloudinary.module';
import { UsersModule } from '@/users/users.module';

@Module({
  imports: [CloudinaryModule, UsersModule],
  controllers: [UploadController],
})
export class UploadModule {}
