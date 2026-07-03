import { getBracket } from '@wc2026/shared';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  return { bracket: await getBracket() };
};
