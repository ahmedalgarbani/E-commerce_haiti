import { revalidateTag } from 'next/cache';

const SECRET = process.env.REVALIDATE_SECRET ?? 'local-development-only';
const TAGS = new Set(['settings', 'menu', 'offers', 'events', 'reviews']);

/** The API calls this when staff change something, so visitors see it on their next page. */
export async function POST(request: Request): Promise<Response> {
  if (request.headers.get('x-revalidate-secret') !== SECRET) return new Response(null, { status: 401 });
  const { tags } = (await request.json()) as { tags: string[] };
  for (const tag of tags.filter((name) => TAGS.has(name))) revalidateTag(tag, { expire: 0 });
  return new Response(null, { status: 204 });
}
