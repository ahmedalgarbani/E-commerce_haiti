import { Injectable, NotFoundException } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { InjectDb, type Database } from '../../database/database.module.js';
import { lastPlace, saveOrder } from '../../database/ordering.js';
import { deliveryZones, settings as settingsTable } from '../../database/schema/index.js';
import { openState } from './domain/opening-hours.js';
import { sections, type SectionName, type Settings, type ZoneInput } from './settings.schema.js';

const SECTION_NAMES = Object.keys(sections) as SectionName[];

@Injectable()
export class SettingsService {
  constructor(@InjectDb() private readonly db: Database) {}

  async all(): Promise<Settings> {
    const rows = await this.db.select().from(settingsTable);
    const saved = new Map(rows.map((row) => [row.section, row.value]));
    return Object.fromEntries(SECTION_NAMES.map((name) => [name, readSection(name, saved.get(name))])) as unknown as Settings;
  }

  async get<K extends SectionName>(name: K): Promise<Settings[K]> {
    const [row] = await this.db.select().from(settingsTable).where(eq(settingsTable.section, name));
    return readSection(name, row?.value);
  }

  async save<K extends SectionName>(name: K, value: Settings[K]): Promise<Settings[K]> {
    await this.db
      .insert(settingsTable)
      .values({ section: name, value })
      .onConflictDoUpdate({ target: settingsTable.section, set: { value, updatedAt: new Date() } });
    return value;
  }

  /** What the storefront may know: everything here is public by nature. */
  async storefront() {
    const [all, zones] = await Promise.all([this.all(), this.activeZones()]);
    return { ...all, zones, openState: openState(all.hours.days, new Date(), all.general.timeZone) };
  }

  activeZones() {
    return this.db
      .select()
      .from(deliveryZones)
      .where(eq(deliveryZones.isActive, true))
      .orderBy(asc(deliveryZones.sortOrder), asc(deliveryZones.name));
  }

  zones() {
    return this.db.select().from(deliveryZones).orderBy(asc(deliveryZones.sortOrder), asc(deliveryZones.name));
  }

  async addZone(input: ZoneInput) {
    const [zone] = await this.db.insert(deliveryZones).values({ ...input, sortOrder: lastPlace(deliveryZones) }).returning();
    return zone!;
  }

  async updateZone(id: string, input: ZoneInput) {
    const [zone] = await this.db.update(deliveryZones).set(input).where(eq(deliveryZones.id, id)).returning();
    if (!zone) throw new NotFoundException('منطقة التوصيل غير موجودة');
    return zone;
  }

  arrangeZones(ids: string[]) {
    return saveOrder(deliveryZones, ids, this.db);
  }

  async removeZone(id: string) {
    const [zone] = await this.db.delete(deliveryZones).where(eq(deliveryZones.id, id)).returning();
    if (!zone) throw new NotFoundException('منطقة التوصيل غير موجودة');
    return zone;
  }
}

/** Falls back to the defaults field by field, so one bad saved value cannot take the site down. */
function readSection<K extends SectionName>(name: K, saved: unknown): Settings[K] {
  const schema = sections[name];
  const whole = schema.safeParse(saved ?? {});
  if (whole.success) return whole.data as Settings[K];

  const defaults = schema.parse({}) as Record<string, unknown>;
  const entries = Object.entries(schema.shape).map(([field, fieldSchema]) => {
    const value = fieldSchema.safeParse((saved as Record<string, unknown> | undefined)?.[field]);
    return [field, value.success ? value.data : defaults[field]];
  });
  return Object.fromEntries(entries) as Settings[K];
}
