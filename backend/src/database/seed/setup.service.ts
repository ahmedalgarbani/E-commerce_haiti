import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { count, eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { env } from '../../config/env.js';
import { hashPassword } from '../../features/auth/passwords.js';
import type { Permission } from '../../features/auth/permissions.js';
import { SettingsService } from '../../features/settings/settings.service.js';
import { slugify } from '../../common/arabic.js';
import { SYSTEM_ACTOR } from '../../common/actor.js';
import { InjectDb, type Database, type Transaction } from '../database.module.js';
import {
  categories,
  deliveryZones,
  events,
  offers,
  optionChoices,
  optionGroups,
  productMovements,
  products,
  roles,
  users,
} from '../schema/index.js';
import { sampleMenu, sampleZones, type SampleProduct } from './sample-menu.js';

const DAY = 24 * 60 * 60 * 1000;

const STARTER_ROLES: { name: string; description: string; permissions: Permission[] }[] = [
  {
    name: 'مدير الفرع',
    description: 'يدير العمل اليومي كاملًا دون المستخدمين والإعدادات',
    permissions: [
      'dashboard.view', 'movements.view', 'customers.view', 'orders.view', 'orders.manage', 'orders.pricing',
      'catalog.manage', 'stock.manage', 'offers.manage', 'events.manage', 'reviews.manage',
    ],
  },
  {
    name: 'كاشير',
    description: 'يؤكد الطلبات على الواتساب ويسجل الدفع',
    permissions: ['orders.view', 'orders.manage', 'orders.pricing', 'customers.view'],
  },
  {
    name: 'مطبخ',
    description: 'يتابع التحضير ويحدّث الكميات والتوفر',
    permissions: ['orders.view', 'orders.manage', 'stock.manage'],
  },
];

/** Prepares an empty database on first start, and does nothing on every later one. */
@Injectable()
export class SetupService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Setup');

  constructor(
    @InjectDb() private readonly db: Database,
    private readonly settings: SettingsService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const isFirstStart = await this.createOwner();
    if (!isFirstStart) return;
    await this.saveWhatsappNumber();
    if (env.SEED_SAMPLE_MENU) await this.addSampleContent();
  }

  private async createOwner(): Promise<boolean> {
    const [staff] = await this.db.select({ total: count() }).from(users).where(eq(users.kind, 'staff'));
    if (staff && staff.total > 0) return false;

    const password = env.ADMIN_PASSWORD || randomBytes(9).toString('base64url');
    await this.db.transaction(async (tx) => {
      const [owner] = await tx
        .insert(roles)
        .values({ name: 'المالك', description: 'كل الصلاحيات دون استثناء', isOwner: true })
        .returning();
      await tx.insert(roles).values(STARTER_ROLES);
      await tx
        .insert(users)
        .values({ kind: 'staff', name: 'المدير', email: env.ADMIN_EMAIL.toLowerCase(), roleId: owner!.id, passwordHash: await hashPassword(password) });
    });

    this.logger.log(`Admin account created: ${env.ADMIN_EMAIL}`);
    if (!env.ADMIN_PASSWORD) this.logger.warn(`Generated admin password (shown only once): ${password}`);
    return true;
  }

  private async saveWhatsappNumber(): Promise<void> {
    if (!env.RESTAURANT_WHATSAPP) return;
    const contact = await this.settings.get('contact');
    await this.settings.save('contact', { ...contact, whatsapp: env.RESTAURANT_WHATSAPP });
  }

  private async addSampleContent(): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.insert(deliveryZones).values(sampleZones.map((zone, sortOrder) => ({ ...zone, sortOrder })));
      const ids = new Map<string, string>();
      for (const [sortOrder, { products: items, picture, ...category }] of sampleMenu.entries()) {
        const [saved] = await tx
          .insert(categories)
          .values({ ...category, slug: slugify(category.name), image: pictureUrl(picture), sortOrder })
          .returning();
        ids.set(category.name, saved!.id);
        for (const [order, item] of items.entries()) ids.set(item.name, await addProduct(tx, saved!.id, item, order));
      }
      await addOffers(tx, ids);
      await addEvents(tx);
    });
    this.logger.log('Sample menu added');
  }
}

const pictureUrl = (name: string) => `/samples/cut-${name.replaceAll('_', '-')}/1200.webp`;

async function addProduct(tx: Transaction, categoryId: string, sample: SampleProduct, sortOrder: number): Promise<string> {
  const { picture, stock, options = [], ...fields } = sample;
  const [product] = await tx
    .insert(products)
    .values({
      ...fields,
      categoryId,
      sortOrder,
      slug: slugify(sample.name),
      images: [pictureUrl(picture)],
      trackStock: stock !== undefined,
      stockQty: stock?.quantity ?? 0,
      lowStockAt: stock?.lowAt ?? 5,
    })
    .returning();

  const by = { actorKind: SYSTEM_ACTOR.kind, actorName: SYSTEM_ACTOR.name };
  await tx.insert(productMovements).values({ productId: product!.id, productName: sample.name, type: 'created', toValue: String(sample.price), ...by });
  if (stock) {
    await tx.insert(productMovements).values({
      productId: product!.id, productName: sample.name, type: 'stock_in', quantity: stock.quantity, balanceAfter: stock.quantity, note: 'كمية افتتاحية', ...by,
    });
  }

  for (const [groupOrder, { choices, ...group }] of options.entries()) {
    const [saved] = await tx.insert(optionGroups).values({ ...group, productId: product!.id, sortOrder: groupOrder }).returning();
    await tx.insert(optionChoices).values(
      choices.map(([name, priceDelta], index) => ({
        groupId: saved!.id, name, priceDelta, sortOrder: index, isDefault: (group.isRequired ?? false) && index === 0,
      })),
    );
  }
  return product!.id;
}

async function addOffers(tx: Transaction, ids: Map<string, string>): Promise<void> {
  const now = Date.now();
  await tx.insert(offers).values([
    {
      title: 'عرض بنت الصحن',
      description: 'لأسبوعين فقط، والخصم يظهر على السعر مباشرة.',
      image: pictureUrl('bint_sahn'),
      kind: 'percent',
      value: 15,
      scope: 'products',
      targetIds: [ids.get('بنت الصحن')!],
      startsAt: new Date(now),
      endsAt: new Date(now + 14 * DAY),
    },
    {
      title: 'خميس الحلويات',
      description: 'كل خميس، خصم 20% على قسم الحلويات كاملًا.',
      image: pictureUrl('luqaimat'),
      kind: 'percent',
      value: 20,
      scope: 'categories',
      targetIds: [ids.get('حلويات')!],
      weekdays: [4],
      startsAt: new Date(now),
    },
    {
      title: 'التوصيل علينا',
      description: 'عندما يصل طلبك إلى 15,000 ر.ي نوصله مجانًا.',
      image: pictureUrl('sambusa'),
      kind: 'free_delivery',
      minSubtotal: 15000,
      startsAt: new Date(now),
    },
    {
      title: 'كوبون قمرية',
      description: 'على أي طلب من 6,000 ر.ي وأكثر. اضغط الكوبون ونحفظه لطلبك.',
      image: pictureUrl('mandi'),
      kind: 'percent',
      value: 10,
      code: 'QAMAR10',
      minSubtotal: 6000,
      maxDiscount: 3000,
      startsAt: new Date(now),
      endsAt: new Date(now + 60 * DAY),
    },
  ]);
}

async function addEvents(tx: Transaction): Promise<void> {
  const evening = (daysAhead: number, hour: number) => {
    const date = new Date(Date.now() + daysAhead * DAY);
    date.setUTCHours(hour - 3, 0, 0, 0);
    return date;
  };
  await tx.insert(events).values([
    {
      title: 'ليلة السمر الصنعاني',
      slug: 'ليلة-السمر-الصنعاني',
      summary: 'عود وغناء صنعاني مع عشاء شعبي مفتوح',
      description: 'نجلس على المدكى في المنظر العلوي، ويبدأ العود بعد العشاء. السعر يشمل السلتة والفحسة وبنت الصحن والشاي العدني.\n\nالمقاعد محدودة، ويُؤكد الحجز عبر الواتساب.',
      image: pictureUrl('fahsa'),
      startsAt: evening(9, 20),
      endsAt: evening(9, 23),
      location: 'المنظر العلوي في المطعم',
      capacity: 60,
      pricePerGuest: 6000,
    },
    {
      title: 'ورشة بنت الصحن',
      slug: 'ورشة-بنت-الصحن',
      summary: 'تتعلم فرد الطبقات السبع وتأخذ صحنك معك',
      description: 'ساعتان في المطبخ مع الطباخة. نبدأ بالعجن وننتهي والصحن في يدك. المواد والأدوات علينا، ولا تحتاج خبرة سابقة.',
      image: pictureUrl('bint_sahn'),
      startsAt: evening(16, 16),
      endsAt: evening(16, 18),
      location: 'مطبخ المطعم',
      capacity: 12,
      pricePerGuest: 10000,
    },
  ]);
}
