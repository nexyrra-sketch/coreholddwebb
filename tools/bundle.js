// Builds a single self-contained preview file (for the claude.ai artifact).
// Inlines CSS, fonts (base64), favicon, and all JS. Strips the document
// skeleton because the artifact host wraps content in its own.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let css = fs.readFileSync(path.join(root, 'css/main.css'), 'utf8');

// fonts -> data URIs
css = css.replace(/url\("\.\.\/assets\/fonts\/([^"]+)"\)/g, (m, f) => {
  const b = fs.readFileSync(path.join(root, 'assets/fonts', f)).toString('base64');
  return `url("data:font/woff2;base64,${b}")`;
});

const js = ['js/vendor/gsap.min.js', 'js/vendor/ScrollTrigger.min.js', 'js/vendor/lenis.min.js', 'js/main.js']
  .map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n');

const title = html.match(/<title>([\s\S]*?)<\/title>/)[1];
const body = html.match(/<body>([\s\S]*?)<\/body>/)[1]
  .replace(/<script src="[^"]*"><\/script>\s*/g, '');

const out = `<title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
${css}
</style>
<script>document.documentElement.classList.add('js');</script>
${body}
<script>
${js}
</script>
`;
fs.writeFileSync(path.join(root, 'preview-artifact.html'), out);
console.log('bundled', Math.round(out.length / 1024) + 'KB');
