import { categoryColor, categoryIcon } from '../utils/categories.js';

/** Badge showing a category's icon, name and colour. */
export default function CategoryBadge({ category }) {
  const meta = categoryColor(category);
  return (
    <span className="cat-cell">
      <span
        aria-hidden="true"
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: meta,
          display: 'inline-block'
        }}
      />
      <span aria-hidden="true">{categoryIcon(category)}</span>
      {category}
    </span>
  );
}
