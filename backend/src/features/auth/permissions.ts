/** Everything a staff role can be allowed to do, grouped the way the roles screen shows it. */
export const PERMISSION_GROUPS = [
  {
    label: 'المتابعة',
    permissions: [
      { key: 'dashboard.view', label: 'رؤية لوحة المؤشرات' },
      { key: 'movements.view', label: 'رؤية جداول الحركة وسجل النشاط' },
      { key: 'customers.view', label: 'رؤية العملاء' },
    ],
  },
  {
    label: 'الطلبات',
    permissions: [
      { key: 'orders.view', label: 'رؤية الطلبات' },
      { key: 'orders.manage', label: 'تغيير حالة الطلب وإضافة الملاحظات' },
      { key: 'orders.pricing', label: 'تعديل الكميات والأسعار المتفق عليها وتسجيل الدفع' },
    ],
  },
  {
    label: 'القائمة',
    permissions: [
      { key: 'catalog.manage', label: 'إدارة الأصناف والأقسام' },
      { key: 'stock.manage', label: 'تسجيل الكميات والتوفر' },
    ],
  },
  {
    label: 'التسويق',
    permissions: [
      { key: 'offers.manage', label: 'إدارة العروض والكوبونات' },
      { key: 'events.manage', label: 'إدارة الفعاليات والحجوزات' },
      { key: 'reviews.manage', label: 'مراجعة التقييمات والرد عليها' },
    ],
  },
  {
    label: 'الإدارة',
    permissions: [
      { key: 'team.manage', label: 'إدارة المستخدمين والصلاحيات' },
      { key: 'settings.manage', label: 'تغيير إعدادات المطعم والموقع' },
    ],
  },
] as const;

export type Permission = (typeof PERMISSION_GROUPS)[number]['permissions'][number]['key'];

export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((group) => group.permissions.map((p) => p.key)) as Permission[];
