import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const OUTPUT_DIRECTORY = 'dist';
const OUTPUT_FILE = `${OUTPUT_DIRECTORY}/tablewright.html`;
const STYLESHEET_PATHS = ['css/tokens.css', 'css/base.css', 'css/components.css', 'css/grid.css', 'css/responsive.css'];

await buildSingleFile();

async function buildSingleFile() {
  const html = await readFile('index.html', 'utf8');
  const stylesheets = await readStylesheets();
  const script = await bundleScript();
  await mkdir(OUTPUT_DIRECTORY, { recursive: true });
  await writeFile(OUTPUT_FILE, inlineAssets(html, stylesheets, script));
  console.log(`Wrote ${OUTPUT_FILE}`);
}

async function readStylesheets() {
  const contents = await Promise.all(STYLESHEET_PATHS.map((path) => readFile(path, 'utf8')));
  return contents.join('\n');
}

async function bundleScript() {
  const result = await build({ entryPoints: ['js/main.js'], bundle: true, format: 'iife', write: false, minify: false, target: 'es2022' });
  return result.outputFiles[0].text.replaceAll('</script', '<\\/script');
}

function inlineAssets(html, stylesheets, script) {
  const withoutLocalStyles = html.replace(/\s*<link rel="stylesheet" href="css\/[^"]+">/g, '');
  const withStyles = withoutLocalStyles.replace('</head>', () => `  <style>\n${stylesheets}\n</style>\n</head>`);
  return withStyles.replace(/<script type="module" src="js\/main.js"><\/script>/, '').replace('</body>', () => `<script>\n${script}\n</script>\n</body>`);
}
