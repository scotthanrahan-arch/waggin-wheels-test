#!/usr/bin/env python3
"""Builds the public version of the site for wagginwheels.pet into live/dist.
The files in this folder are the test site: hidden from Google, with .html links.
This turns on Google, uses the short addresses (/pricing), and sends the old GoDaddy addresses to the new pages."""
import re, shutil, pathlib
root = pathlib.Path(__file__).resolve().parent.parent; dist = root / 'live' / 'dist'
D, GA = 'https://wagginwheels.pet', 'G-B2M23V51YS'   # same Google Analytics account as the old site
shutil.rmtree(dist, ignore_errors=True); dist.mkdir(parents=True)
shutil.copytree(root / 'img', dist / 'img'); [shutil.copy(root / n, dist) for n in ('chat.js', 'wide.css')]
tag = f'<script async src="https://www.googletagmanager.com/gtag/js?id={GA}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments)}}gtag("js",new Date());gtag("config","{GA}")</script>'
biz = '''<script type="application/ld+json">{"@context":"https://schema.org","@type":"LocalBusiness","name":"Waggin Wheels","description":"Mobile pet grooming for dogs and cats","url":"https://wagginwheels.pet/","telephone":"+1-845-208-9035","email":"info@wagginwheels.pet","image":"https://wagginwheels.pet/img/van.jpg","logo":"https://wagginwheels.pet/img/icon.png","address":{"@type":"PostalAddress","addressLocality":"Beacon","addressRegion":"NY","addressCountry":"US"},"areaServed":["Beacon","Fishkill","Wappingers","Newburgh","New Windsor","Cold Spring","Marlboro","New Hamburg","Hopewell","Poughkeepsie"],"sameAs":["https://www.instagram.com/wagginwheelsbeacon","https://www.facebook.com/865687866631558","https://www.yelp.com/biz/nygAQ6f9z99fHu65nS656Q"]}</script>'''
def convert(s):
    s = s.replace('<meta name="robots" content="noindex, nofollow">', '')
    s = re.sub(r'(href|src)="(?:\.\./)*(img/|chat\.js|wide\.css)', r'\1="/\2', s)
    s = re.sub(r'href="(?:\.\./)*index\.html(#[^"]*)?"', lambda m: f'href="/{m[1] or ""}"', s)
    s = re.sub(r'href="(?:\.\./)*((?:[a-z0-9-]+/)*[a-z0-9-]+)\.html(#[^"]*)?"', lambda m: f'href="/{m[1]}{m[2] or ""}"', s)
    return s.replace('</head>', tag + '</head>', 1)
urls = []
for f in sorted([*root.glob('*.html'), *root.glob('blog/f/*.html')]):
    rel = f.relative_to(root); s = convert(f.read_text())
    if rel.name == 'index.html': s = s.replace('</head>', biz + '</head>', 1)
    out = dist / rel; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s); urls.append(D + '/' + ('' if rel.name == 'index.html' else str(rel)[:-5]))
s = convert((root / 'about.html').read_text()); a, b = s.index('<section class="pagetop"'), s.index('<footer id="contact"')
s = s[:a] + '''<section class="pagetop" style="background: #0f7b86; color: #ffffff; padding: 20px 20px 48px; display: flex; flex-direction: column; gap: 14px">
<h1 style="margin: 0; font-family: 'Bricolage Grotesque', sans-serif; font-weight: 800; font-size: 54px; line-height: 0.98">That page wandered off</h1>
<p style="margin: 0; font-weight: 600">Try the menu, or call or text us and we'll help.</p>
<a href="/" style="display: flex; justify-content: center; align-items: center; min-height: 56px; background: #f5a623; color: #10262a; border-radius: 8px; font-weight: 800; font-size: 19px; text-decoration: none">Go to the home page</a>
</section>''' + s[b:]
s = re.sub(r'<title>.*?</title>', '<title>Page not found | Waggin Wheels</title><meta name="robots" content="noindex">', s, count=1); s = re.sub(r'<link rel="canonical"[^>]*>|<meta property="og:[^>]*>', '', s).replace(' aria-current="page"', '')
(dist / '404.html').write_text(s)
(dist / '_redirects').write_text('/appointment /book 301\n/appointments /book 301\n/pics /gallery 301\n/contact /#contact 301\n/ols/* / 301\n/blog/f.rss /blog 301\n/blog/f.atom /blog 301\n/sitemap.website.xml /sitemap.xml 301\n')
# Google should list wagginwheels.pet only, never the temporary Cloudflare address.
(dist / '_headers').write_text('https://waggin-wheels-site.library-bar.workers.dev/*\n  X-Robots-Tag: noindex\n')
(dist / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {D}/sitemap.xml\n')
(dist / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{u}</loc></url>\n' for u in urls) + '</urlset>\n')
left = [str(f.relative_to(dist)) for f in dist.rglob('*.html') if f.name != '404.html' and 'noindex' in f.read_text() or re.search(r'href="(?!https?:)[^"]*\.html', f.read_text())]
print(len(urls), 'pages built', '| problems:', left or 'none')
