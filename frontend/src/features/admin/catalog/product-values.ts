import type { MenuItem, OptionGroup } from '@/lib/api/types';
import { uuid } from '@/lib/uuid';
import type { AdminProduct, ProductDetail } from '../types';

/** What the form holds. An emptied number field is null until something is typed in it again. */
export interface ProductValues {
  name: string;
  categoryId: string;
  price: number | null;
  summary: string;
  description: string;
  images: string[];
  ingredients: string[];
  prepMinutes: number | null;
  leadHours: number | null;
  serves: number | null;
  spiceLevel: number;
  isPublished: boolean;
  isFeatured: boolean;
  availability: AdminProduct['availability'];
  trackStock: boolean;
  openingStock: number | null;
  lowStockAt: number | null;
  optionGroups: OptionGroup[];
}

export const blankProduct = (categoryId = ''): ProductValues => ({
  name: '', categoryId, price: null, summary: '', description: '', images: [], ingredients: [],
  prepMinutes: null, leadHours: null, serves: 1, spiceLevel: 0,
  isPublished: true, isFeatured: false, availability: 'available',
  trackStock: false, openingStock: null, lowStockAt: 5, optionGroups: [],
});

export const valuesOf = (product: ProductDetail): ProductValues => ({
  name: product.name,
  categoryId: product.categoryId,
  price: product.price,
  summary: product.summary,
  description: product.description,
  images: product.images,
  ingredients: product.ingredients,
  prepMinutes: product.prepMinutes,
  leadHours: product.leadHours || null,
  serves: product.serves,
  spiceLevel: product.spiceLevel,
  isPublished: product.isPublished,
  isFeatured: product.isFeatured,
  availability: product.availability,
  trackStock: product.trackStock,
  openingStock: null,
  lowStockAt: product.lowStockAt,
  optionGroups: product.optionGroups,
});

/** Fields that may be left empty get the value that means «nothing special». */
export const toInput = (values: ProductValues) => ({
  ...values,
  categoryId: values.categoryId || undefined,
  leadHours: values.leadHours ?? 0,
  serves: values.serves ?? 1,
  openingStock: values.openingStock ?? 0,
  lowStockAt: values.lowStockAt ?? 0,
  optionGroups: values.optionGroups.map((group) => ({ ...group, choices: group.choices.map((choice) => ({ ...choice, priceDelta: choice.priceDelta ?? 0 })) })),
});

/** The dish as its card in the menu would show it, before it is saved. */
export function previewOf(values: ProductValues, stockQty: number, rating: MenuItem['rating'] = null): MenuItem {
  const hasStock = !values.trackStock || stockQty > 0;
  return {
    id: 'preview',
    categoryId: values.categoryId,
    name: values.name || 'اسم الصنف',
    slug: '',
    summary: values.summary,
    price: values.price ?? 0,
    finalPrice: values.price ?? 0,
    offer: null,
    images: values.images,
    prepMinutes: values.prepMinutes,
    leadHours: values.leadHours ?? 0,
    serves: values.serves ?? 1,
    spiceLevel: values.spiceLevel,
    isOrderable: values.availability === 'available' && hasStock,
    remaining: values.trackStock && hasStock && stockQty <= (values.lowStockAt ?? 0) ? stockQty : null,
    rating,
    optionGroups: values.optionGroups,
  };
}

// ---- options. New groups and choices get a made-up id to tell them apart until the server gives them their own.

export const newChoice = (name = '', priceDelta = 0, isDefault = false) => ({ id: uuid(), name, priceDelta, isDefault, isAvailable: true });

export const newGroup = (name = '', type: OptionGroup['type'] = 'single', isRequired = false, choices = [newChoice()]): OptionGroup => ({ id: uuid(), name, type, isRequired, choices });

/** The groups most dishes need, filled in far enough to only write the prices. */
export const STARTERS: { label: string; make: () => OptionGroup }[] = [
  { label: 'الحجم', make: () => newGroup('الحجم', 'single', true, [newChoice('صغير', 0, true), newChoice('وسط'), newChoice('كبير')]) },
  { label: 'إضافات', make: () => newGroup('إضافات', 'multiple', false) },
  { label: 'بدون', make: () => newGroup('بدون', 'multiple', false, [newChoice('بدون بصل'), newChoice('بدون بسباس')]) },
];

/** One of several may be the starting choice; picking another moves the mark. */
export const withDefault = (group: OptionGroup, choiceId: string): OptionGroup => ({
  ...group,
  choices: group.choices.map((choice) => {
    const isPicked = choice.id === choiceId;
    const isDefault = group.type === 'single' ? isPicked && !choice.isDefault : isPicked ? !choice.isDefault : choice.isDefault;
    return { ...choice, isDefault };
  }),
});

/** Turning «several» into «one only» can leave two starting choices; the first of them stays. */
export const withType = (group: OptionGroup, type: OptionGroup['type']): OptionGroup => {
  const first = group.choices.find(({ isDefault }) => isDefault)?.id;
  return { ...group, type, choices: group.choices.map((choice) => ({ ...choice, isDefault: type === 'single' ? choice.id === first : choice.isDefault })) };
};
