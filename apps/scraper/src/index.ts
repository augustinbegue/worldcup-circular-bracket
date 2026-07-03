import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { BASE_URL, PAGES, TARGETS } from './config';
import { closeBrowser, loadFullTable, withPage } from './browser';

const mode = process.argv[2] ?? 'daemon';

async function dumpHtml() {
  const outDir = join(import.meta.dir, '../dumps');
  await mkdir(outDir, { recursive: true });
  for (const target of TARGETS) {
    const url = `${BASE_URL}/${PAGES[target]}`;
    console.log(`dumping ${url}`);
    try {
      const html = await withPage(url, async (page) => {
        await loadFullTable(page);
        return page.content();
      });
      const file = join(outDir, `${target}.html`);
      await Bun.write(file, html);
      console.log(`  -> ${file} (${(html.length / 1024).toFixed(0)} KiB)`);
    } catch (err) {
      console.error(`  !! failed: ${err}`);
    }
  }
  await closeBrowser();
}

switch (mode) {
  case 'dump-html':
    await dumpHtml();
    break;
  case 'backfill': {
    const { backfill } = await import('./backfill');
    await backfill();
    await closeBrowser();
    break;
  }
  case 'daemon': {
    const { runDaemon } = await import('./scheduler');
    await runDaemon();
    break;
  }
  default:
    console.error(`unknown mode: ${mode} (expected dump-html|backfill|daemon)`);
    process.exit(1);
}
