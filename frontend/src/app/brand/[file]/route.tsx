import { ImageResponse } from 'next/og';
import { iconSvg } from '@/components/qamariya/icon';
import { getStorefront } from '@/lib/api/server';
import { buildTokens } from '@/lib/theme/theme';

/** Icons follow the restaurant's colours, so they are drawn on request and kept for a day. */
const headers = { 'cache-control': 'public, max-age=86400' };

const PNG = /^icon-(180|192|512)\.png$/;

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const { file } = await params;
  const side = Number(PNG.exec(file)?.[1]);
  if (!side && file !== 'icon.svg') return new Response(null, { status: 404 });

  const { appearance } = await getStorefront();
  const svg = iconSvg(buildTokens(appearance, 'light'), { isApp: Boolean(side) });
  if (!side) return new Response(svg, { headers: { ...headers, 'content-type': 'image/svg+xml' } });

  const source = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  return new ImageResponse(<img src={source} alt="" width={side} height={side} />, { width: side, height: side, headers });
}
