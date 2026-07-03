import { json } from '@sveltejs/kit';
import { getBracket } from '@wc2026/shared';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
  return json(await getBracket(), {
    headers: { 'cache-control': 'public, max-age=15' },
  });
};
