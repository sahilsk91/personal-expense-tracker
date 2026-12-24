import { useEffect } from 'react';

/** Sets the browser tab title while the component is mounted. */
export default function useDocumentTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · SpendWise` : 'SpendWise · Personal Expense Tracker';
    return () => {
      document.title = previous;
    };
  }, [title]);
}
