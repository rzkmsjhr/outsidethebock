/**
 * Cloudflare Worker for the slider videos in /reels/ (see docs/CLOUDFLARE.md).
 *
 * Every other URL is served straight from the static files and never reaches this code
 * (`run_worker_first` in wrangler.jsonc). Cloudflare's static files always answer
 * "200, whole file", but Safari asks for parts of a video and won't play it without a
 * "206 Partial Content" answer. This Worker cuts the requested part out of the file.
 */
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

/** Reads a single "bytes=start-end" range. Undefined means: send the whole file. */
function parseRange(header: string | null, size: number): { start: number; end: number } | 'invalid' | undefined {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? '');
  if (!match || (!match[1] && !match[2])) return undefined;
  const start = match[1] ? Number(match[1]) : Math.max(size - Number(match[2]), 0);
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start > end || start >= size ? 'invalid' : { start, end };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const assetRequest = new Request(request);
    assetRequest.headers.delete('Range');
    assetRequest.headers.delete('If-Range');
    const asset = await env.ASSETS.fetch(assetRequest);
    if (asset.status !== 200 || !asset.headers.get('Content-Type')?.startsWith('video/')) return asset;

    const headers = new Headers(asset.headers);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', 'public, max-age=86400');
    headers.set('X-Content-Type-Options', 'nosniff');

    // If-Range: only send a part when the visitor's copy is still the current file.
    const ifRange = request.headers.get('If-Range');
    const wantsPart = request.method === 'GET' && request.headers.has('Range') && (!ifRange || ifRange === headers.get('ETag'));
    if (!wantsPart) return new Response(asset.body, { status: 200, headers });

    const file = await asset.arrayBuffer();
    const range = parseRange(request.headers.get('Range'), file.byteLength);
    if (range === 'invalid') {
      headers.set('Content-Range', `bytes */${file.byteLength}`);
      headers.delete('Content-Length');
      return new Response(null, { status: 416, headers });
    }
    if (!range) return new Response(file, { status: 200, headers });

    headers.set('Content-Range', `bytes ${range.start}-${range.end}/${file.byteLength}`);
    headers.set('Content-Length', String(range.end - range.start + 1));
    return new Response(file.slice(range.start, range.end + 1), { status: 206, headers });
  },
};
