import { notFound } from 'next/navigation';

/** Mistyped addresses end inside the panel, not on the storefront's own page for lost visitors. */
export default function Page() {
  notFound();
}
