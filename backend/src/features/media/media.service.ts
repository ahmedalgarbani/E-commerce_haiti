import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import sharp, { type Sharp } from 'sharp';
import { env } from '../../config/env.js';

/** The storefront picks the smallest of these that fits; keep in step with its image loader. */
const WIDTHS = [320, 640, 1200] as const;
const MAX_PIXELS = 50_000_000;

/** The size of the card that chats and social networks draw for a link. Some of them still refuse WebP. */
const CARD = { width: 1200, height: 630 };
const CARD_MARGIN = 40;
const PLASTER = '#f4f4f1';

/** Guests may upload too, so only the formats of photos are ever opened. SVG, PDF and the like can carry more than a picture. */
sharp.block({ operation: ['VipsForeignLoad'] });
sharp.unblock({ operation: ['Jpeg', 'Png', 'Webp', 'Nsgif', 'Heif'].map((format) => `VipsForeignLoad${format}`) });

const open = (file: Buffer) => sharp(file, { limitInputPixels: MAX_PIXELS }).rotate();

/** A photo fills its card; a dish cut out of its background stands whole in the middle of it. */
function drawCard(file: Buffer, isCutout: boolean): Sharp {
  if (!isCutout) return open(file).resize({ ...CARD, fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true });
  return open(file)
    .resize({ width: CARD.width - CARD_MARGIN * 2, height: CARD.height - CARD_MARGIN * 2, fit: 'contain', background: PLASTER })
    .extend({ top: CARD_MARGIN, bottom: CARD_MARGIN, left: CARD_MARGIN, right: CARD_MARGIN, background: PLASTER })
    .flatten({ background: PLASTER })
    .jpeg({ quality: 82, mozjpeg: true });
}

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
      await Promise.all([
        ...WIDTHS.map((width) =>
          open(file)
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 82, alphaQuality: 90 })
            .toFile(join(directory, `${width}.webp`)),
        ),
        drawCard(file, isCutout).toFile(join(directory, 'card.jpg')),
      ]);
    } catch {
      await rm(directory, { recursive: true, force: true });
      throw new BadRequestException('تعذّر قراءة هذه الصورة، جرّب صورة أخرى');
    }
    return { url: `/uploads/${folder}/${WIDTHS.at(-1)}.webp`, isCutout };
  }
}
