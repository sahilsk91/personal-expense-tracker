/** Predefined categories — labels, colours and icons used across the app. */
export const CATEGORIES = [
  { name: 'Food', color: '#F59E0B', icon: '🍔' },
  { name: 'Transport', color: '#3B82F6', icon: '🚌' },
  { name: 'Shopping', color: '#EC4899', icon: '🛍️' },
  { name: 'Education', color: '#8B5CF6', icon: '📚' },
  { name: 'Bills & Utilities', color: '#64748B', icon: '💡' },
  { name: 'Healthcare', color: '#EF4444', icon: '🩺' },
  { name: 'Entertainment', color: '#06B6D4', icon: '🎬' },
  { name: 'Travel', color: '#10B981', icon: '✈️' },
  { name: 'Groceries', color: '#84CC16', icon: '🛒' },
  { name: 'Other', color: '#94A3B8', icon: '📦' }
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

const BY_NAME = Object.fromEntries(CATEGORIES.map((c) => [c.name, c]));

export const categoryMeta = (name) => BY_NAME[name] || { name, color: '#94A3B8', icon: '📦' };
export const categoryColor = (name) => categoryMeta(name).color;
export const categoryIcon = (name) => categoryMeta(name).icon;

/** Chart colour palette derived from the category colours. */
export const CHART_COLORS = CATEGORIES.map((c) => c.color);
