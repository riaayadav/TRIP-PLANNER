"""Assemble a static Roam demo from the shared application views."""
from pathlib import Path
import shutil, sys
base = Path(__file__).resolve().parent
web = base.parent / 'frontend'
out = Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
shutil.copytree(web/'assets',out/'assets',dirs_exist_ok=True)
(out/'.nojekyll').touch()
html = (web/'WEB-INF/app.jsp').read_text().split('\n',1)[1]
html = html.replace('<script defer src="assets/app.js','<script defer src="demo.js"></script><script defer src="assets/app.js')
(out/'index.html').write_text(html)
js = (web/'assets/app.js').read_text()
js = js[:js.index('async function api(')] + 'const api = demoApi;\n' + js[js.index('async function refresh('):]
js = js.replace('src="api/photo?id=${m.id}"','src="${escapeHtml(m.photo)}"')
js = js.replace('function destinationImage(image) {',"""function destinationImage(image) {
  if (image?.startsWith('data:image/')) return image;""")
js = js.replace('<form data-form="${reg',"""<p class="demo-banner">Browser demo · Use sample details only. Changes stay in this browser.</p>
<div class="actions mb-3"><button type="button" class="btn btn-primary" data-demo="riya">Try traveler demo</button>
<button type="button" class="btn btn-light" data-demo="admin">Try admin demo</button><button type="button" class="btn btn-light" data-reset-demo>Reset demo</button></div><form data-form="${reg""")
js = js.replace('Your trips and memories stay private.', 'Use a unique demo password.').replace('Your saved trips and memories are stored safely in your account.', 'Your changes stay in this browser.')
(out/'assets/app.js').write_text(js)
(out/'demo.js').write_text((base/'store.js').read_text()+'\nconst seed = '+(base/'seed.json').read_text()+';\n'+(base/'roam.js').read_text())
