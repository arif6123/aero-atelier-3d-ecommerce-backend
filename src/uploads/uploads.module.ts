import { Module } from '@nestjs/common';
import { Tripo3dService } from './tripo3d.service';
import { UploadsController } from './uploads.controller';

@Module({
  controllers: [UploadsController],
  providers: [Tripo3dService],
})
export class UploadsModule {}
