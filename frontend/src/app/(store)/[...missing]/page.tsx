import { notFound } from 'next/navigation';

/** Any other address lands here, so the "not found" page keeps the shop's header and tray. */
export default function Missing() {
  notFound();
}
