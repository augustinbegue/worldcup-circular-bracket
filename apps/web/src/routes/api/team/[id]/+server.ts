import { json, error } from '@sveltejs/kit';
import { getTeamMatches } from '@wc2026/shared';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
  const data = await getTeamMatches(params.id);
  if (!data.teams[params.id]) throw error(404, 'unknown team');
  return json(data, {
    headers: { 'cache-control': 'public, max-age=30' },
  });
};
