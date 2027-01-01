import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import type { ZodType } from 'zod';
import type { Actor } from '../../common/actor.js';
import { arrangement, uuid, type Arrangement } from '../../common/fields.js';
import { normalizePhone } from '../../common/phone.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { Allow, CurrentActor } from '../auth/access.js';
import { Ledger } from '../movements/ledger.js';
import { SECTION_LABELS, sectionName, sections, zoneInput, type SectionName, type Settings, type ZoneInput } from './settings.schema.js';
import { SettingsService } from './settings.service.js';
import { StorefrontCache, type CacheTag } from './storefront-cache.js';

const idParam = new ZodPipe(uuid);

/** Other stored pages that are built from a section: prices follow the currency, stars follow the reviews. */
const ALSO_SHOWN_IN: Partial<Record<SectionName, CacheTag[]>> = { general: ['menu'], reviews: ['menu', 'reviews'] };

@Controller()
export class SettingsController {
  constructor(
    private readonly settings: SettingsService,
    private readonly ledger: Ledger,
    private readonly cache: StorefrontCache,
  ) {}

  @Get('storefront')
  storefront() {
    return this.settings.storefront();
  }

  @Get('admin/settings')
  @Allow('settings.manage')
  all() {
    return this.settings.all();
  }

  @Put('admin/settings/:section')
  @Allow('settings.manage')
  async save(@Param('section', new ZodPipe(sectionName)) section: SectionName, @Body() body: unknown, @CurrentActor() actor: Actor) {
    const value = new ZodPipe(sections[section] as ZodType<Settings[SectionName]>).transform(section === 'contact' ? withFullNumber(body) : body);
    const saved = await this.settings.save(section, value);
    await this.changed(`عدّل «${SECTION_LABELS[section]}»`, actor, ALSO_SHOWN_IN[section]);
    return saved;
  }

  @Get('admin/zones')
  @Allow('settings.manage')
  zones() {
    return this.settings.zones();
  }

  @Post('admin/zones')
  @Allow('settings.manage')
  async addZone(@Body(new ZodPipe(zoneInput)) body: ZoneInput, @CurrentActor() actor: Actor) {
    const zone = await this.settings.addZone(body);
    await this.changed(`أضاف منطقة التوصيل «${zone.name}»`, actor);
    return zone;
  }

  @Put('admin/zones/order')
  @Allow('settings.manage')
  @HttpCode(204)
  async arrangeZones(@Body(new ZodPipe(arrangement)) { ids }: Arrangement, @CurrentActor() actor: Actor) {
    await this.settings.arrangeZones(ids);
    await this.changed('غيّر ترتيب مناطق التوصيل', actor);
  }

  @Put('admin/zones/:id')
  @Allow('settings.manage')
  async updateZone(@Param('id', idParam) id: string, @Body(new ZodPipe(zoneInput)) body: ZoneInput, @CurrentActor() actor: Actor) {
    const zone = await this.settings.updateZone(id, body);
    await this.changed(`عدّل منطقة التوصيل «${zone.name}»`, actor);
    return zone;
  }

  @Delete('admin/zones/:id')
  @Allow('settings.manage')
  @HttpCode(204)
  async removeZone(@Param('id', idParam) id: string, @CurrentActor() actor: Actor) {
    const zone = await this.settings.removeZone(id);
    await this.changed(`حذف منطقة التوصيل «${zone.name}»`, actor);
  }

  private async changed(summary: string, actor: Actor, alsoIn: CacheTag[] = []): Promise<void> {
    await this.ledger.staffDid('الإعدادات', summary, actor);
    await this.cache.refresh('settings', ...alsoIn);
  }
}

/** Staff may type the WhatsApp number the local way. Its links work only with the international one. */
function withFullNumber(body: unknown): unknown {
  const { whatsapp, countryCode } = (body ?? {}) as { whatsapp?: unknown; countryCode?: unknown };
  if (typeof whatsapp !== 'string' || typeof countryCode !== 'string') return body;
  return { ...(body as object), whatsapp: normalizePhone(whatsapp, countryCode) ?? whatsapp };
}
