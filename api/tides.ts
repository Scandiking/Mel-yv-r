// Vercel Function (Node runtime): fetches MET Norway Tidalwater 1.1 plain text and
// returns it as JSON matching TidalResponse, with CORS headers. Browsers can't call
// the API directly (User-Agent enforcement), so this proxy adds it.
import { getTides } from './_tides.js';

export default {
  async fetch(request: Request): Promise<Response> {
    const { searchParams } = new URL(request.url);
    const { status, body } = await getTides(searchParams.get('harbor'));

    const headers: Record<string, string> = { 'Access-Control-Allow-Origin': '*' };
    if (status === 200) headers['Cache-Control'] = 'public, s-maxage=3600';

    return Response.json(body, { status, headers });
  },
};
