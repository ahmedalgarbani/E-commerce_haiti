import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { env } from '../../config/env.js';

/** The storefront picks the smallest of these that fits; keep in step with its image loader. */
const WIDTHS = [320, 640, 1200] as const;
const MAX_PIXELS = 50_000_000;

@Injectable()
export class MediaService {
  /**
   * Re-encodes an uploaded picture into web sizes. Decoding and encoding again also drops anything
   * that is not a picture, along with the photo's location data.
   * Cut-out pictures (with a transparent background) get a `cut-` name so the site can float them.
   */
  async savePicture(file: Buffer): Promise<{ url: string; isCutout: boolean }> {
    const source = sharp(file, { limitInputPixels: MAX_PIXELS, failOn: 'error' });
    const isCutout = await source
      .stats()
      .then((stats) => !stats.isOpaque)
      .catch(() => {
        throw new BadRequestException('هذا الملف ليس صورة صالحة. استخدم JPG أو PNG أو WebP');
      });

    const folder = `${isCutout ? 'cut' : 'img'}-${randomUUID()}`;
    const directory = join(env.UPLOADS_DIR, folder);
    await mkdir(directory, { recursive: true });
    try {
      await Promise.all(
        WIDTHS.map((width) =>
          sharp(file, { limitInputPixels: MAX_PIXELS })
            .rotate()
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 82, alphaQuality: 90 })
            .toFile(join(directory, `${width}.webp`)),
        ),
      );
    } catch {
      await rm(directory, { recursive: true, force: true });
      throw new BadRequestException('تعذّر قراءة هذه الصورة، جرّب صورة أخرى');
    }
    return { url: `/uploads/${folder}/${WIDTHS.at(-1)}.webp`, isCutout };
  }
}
