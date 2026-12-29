from html import escape as esc
from pathlib import Path
import json
root=Path(__file__).resolve().parent.parent
site=root/'site'
dist=root/'dist'
out=dist/'public'
BASE='https://tohi-82x.pages.dev'
GH='https://github.com/var67221/TOHI-SHARP-LANGUAGE-CODING'
routes={
 '':('Overview','نظرة عامة'),
 'getting-started':('Getting Started','ابدأ هنا'),
 'reference':('Language Reference','مرجع اللغة'),
 'native':('Native Compilation','الترجمة إلى تعليمات المعالج'),
 'architecture':('Architecture','معمارية اللغة'),
 'examples':('Examples','أمثلة'),
 'downloads':('Downloads','التنزيلات'),
 'tools':('Developer Tools','أدوات التطوير'),
 'changelog':('Changelog','سجل التغييرات'),
 'playground':('Online Playground','ساحة التجربة'),
 'contributing':('Contributing','المساهمة')
}
def path(key,ar):return ('/ar/' if ar else '/')+(key+'/' if key else '')
def link(url,label,cls=''):return f'<a href="{esc(url)}" class="{cls}">{label}</a>'
def code(text):return '<pre dir="ltr"><code>'+esc(text.strip())+'</code></pre>'
def js(obj):return json.dumps(obj,ensure_ascii=False).replace('<','\\u003c')
def write(file,body):
    dest=out/file
    dest.parent.mkdir(exist_ok=True,parents=True)
    dest.write_text(body)
arrow='<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
brand='<a class="brand" href="{}"><img alt="" width="37" height="37" src="/mark.svg">TOHI#</a>'
def render(key,ar,description,body):
    def t(a,b):return b if ar else a
    lang=t('en','ar')
    def nav(k,label=None):
        item=link(path(k,ar),label or routes[k][ar])
        return item.replace('<a ','<a aria-current="page" ',1) if k==key else item
    title=(routes[key][ar]+' · ' if key else '')+t('TOHI# Programming Language','لغة البرمجة TOHI# | TOHI# Programming Language')
    url=BASE+path(key,ar)
    schema={'@context':'https://schema.org','@type':'WebPage','name':title,'url':url,'inLanguage':lang,'description':description,
        'about':{'@type':'ComputerLanguage','name':'TOHI#','alternateName':'TOHI# Programming Language','url':BASE+'/','sameAs':GH}}
    if not key:schema['mainEntity']={'@type':'SoftwareSourceCode','name':'TOHI# Programming Language','codeRepository':GH,'license':'https://spdx.org/licenses/MIT.html','programmingLanguage':['JavaScript','Assembly']}
    image=BASE+'/social.png'
    logo=brand.format(path('',ar))
    links=''.join(nav(k) for k in routes)
    header=''.join(nav(k,t(en,arabic)) for k,en,arabic in [('getting-started','Learn','تعلّم'),('reference','Reference','المرجع'),('examples','Examples','أمثلة'),('tools','Tools','الأدوات'),('downloads','Downloads','التنزيلات')])
    studio=link('/studio/?lang='+lang,t('Studio ↗','الاستوديو ↗'),'btn')
    if key and key!='playground':
        body=f'<main class="wrap content"><aside class="side">{links}</aside><article><div class="eyebrow" dir="ltr">TOHI# · 14.0</div><h1>{routes[key][ar]}</h1><p class="lead">{description}</p>{body}</article></main>'
    page=f'''<!doctype html>
<html lang="{lang}" dir="{t('ltr','rtl')}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title><meta name="description" content="{esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{BASE+path(key,False)}"><link rel="alternate" hreflang="ar" href="{BASE+path(key,True)}"><link rel="alternate" hreflang="x-default" href="{BASE+path(key,False)}">
<meta property="og:site_name" content="TOHI# Programming Language"><meta property="og:type" content="website">
<meta property="og:title" content="{title}"><meta property="og:url" content="{url}"><meta property="og:locale" content="{t('en_US','ar_IQ')}">
<meta property="og:description" content="{esc(description)}"><meta property="og:image" content="{image}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{js(schema)}</script>
<link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/style.css">
{'<script src="/engine.js" defer></script>' if key=='playground' else ''}<script src="/site.js" defer></script>
</head><body><header><div class="wrap">{logo}<nav id="nav">{header}</nav>
<div class="actions">{link(path(key,not ar),t('العربية','English'))}{link(GH,'GitHub ↗','git')}{studio}
<button class="menu" id="menu" aria-label="{t('Menu','القائمة')}" aria-expanded="false" aria-controls="nav">☰</button></div></div></header>
{body}
<footer><div class="wrap"><div>{logo}<p>MIT · {link(GH,'GitHub ↗')}</p></div><div class="links">{links}{studio}</div></div></footer>
</body></html>'''
    page=page.replace(' ↗','<svg width="14" height="14" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 13 13 3M4 3H13V12"/></svg>').replace(' ▶','<svg width="12" height="12" aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d="M3 2 14 8 3 14Z"/></svg>')
    if ar:
        page=page.replace('<p>TOHI# لغة','<p><bdi dir="ltr">TOHI#</bdi> لغة')
    write(path(key,ar).lstrip('/')+'index.html',page)
