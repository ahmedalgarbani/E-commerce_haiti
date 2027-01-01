import { BadRequestException, Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { LIMITS } from '../../common/limits.js';
import { Allow } from '../auth/access.js';
import { MediaService } from './media.service.js';

const MEGABYTE = 1024 * 1024;

@Controller()
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('admin/media')
  @Allow('catalog.manage', 'offers.manage', 'events.manage', 'settings.manage')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * MEGABYTE, files: 1 } }))
  upload(@UploadedFile() file: Express.Multer.File | undefined) {
    return this.save(file);
  }

  /** A guest may attach one picture to a dish they describe. */
  @Post('custom-dish/picture')
  @UseGuards(ThrottlerGuard)
  @Throttle(LIMITS.picture)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 6 * MEGABYTE, files: 1 } }))
  uploadReference(@UploadedFile() file: Express.Multer.File | undefined) {
    return this.save(file);
  }

  private save(file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException('اختر صورة أولًا');
    return this.media.savePicture(file.buffer);
  }
}
