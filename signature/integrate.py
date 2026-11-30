"""Add the executive route without changing platform data or navigation."""
from pathlib import Path
import os,re,shutil,sys
site=Path(sys.argv[1]);source=Path(__file__).parent;revision=os.getenv('GITHUB_SHA','signature-3')[:12]
(site/'signature').mkdir(exist_ok=True)
for name in ['experience.js','experience.css','chrome.css']:
 shutil.copy2(source/name,site/'signature'/name)
for page,prefix in [(site/'index.html',''),(site/'forum/index.html','../')]:
 text=page.read_text()
 if 'signature/experience.js' in text:continue
 css=f'<link rel="stylesheet" href="{prefix}signature/chrome.css?v={revision}">'
 js=f'<script defer src="{prefix}signature/experience.js?v={revision}"></script>'
 hook=re.search(r'<link[^>]+href="[^\"]*navigation-reliability.css[^\"]*"[^>]*>',text)
 text=text[:hook.start()]+css+text[hook.start():] if hook else text.replace('</head>',css+'</head>')
 hook=re.search(r'<script[^>]+src="[^\"]*ux-system.js[^\"]*"[^>]*>',text)
 text=text[:hook.start()]+js+text[hook.start():] if hook else text.replace('</body>',js+'</body>')
 page.write_text(text)
