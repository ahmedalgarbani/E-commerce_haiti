import { drawWindow, TURNS } from '@/components/qamariya/drawing';
import { WINDOW_PATTERNS } from '@/components/qamariya/pattern';

export const dynamic = 'force-static';
export const dynamicParams = false;

const files = new Map<string, string>(
  WINDOW_PATTERNS.flatMap((pattern) => Array.from({ length: TURNS }, (_, turn) => [`${pattern}-${turn}.svg`, drawWindow(pattern, turn)])),
);

export const generateStaticParams = () => [...files.keys()].map((file) => ({ file }));

/** The drawings are the same for everyone and heavy to repeat in every page, so browsers fetch and keep them once. */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const drawing = files.get((await params).file);
  if (!drawing) return new Response(null, { status: 404 });
  return new Response(drawing, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=604800, stale-while-revalidate=2592000' } });
}
