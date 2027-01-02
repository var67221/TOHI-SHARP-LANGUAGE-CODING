"""Shared static, localized TOHI# page shell."""
from html import escape as esc
from pathlib import Path
import json
import re
root=Path(__file__).resolve().parent.parent
site=root/'site'
dist=root/'dist'
out=dist/'public'
BASE='https://tohi-xs-code.pages.dev'
GH='https://github.com/var67221/tohi-lang'
VERSION=json.loads((root/'package.json').read_text())['version']
routes={
 '':('Overview','نظرة عامة'),
 'getting-started':('Getting Started','ابدأ هنا'),
 'iraqi-arabic':('Programming in Iraqi Arabic','البرمجة باللهجة العراقية'),
 'reference':('Language Reference','مرجع اللغة'),
 'libraries':('Libraries & Tests','المكتبات والاختبارات'),
 'native':('Native Compilation','الترجمة إلى تعليمات المعالج'),
 'architecture':('Architecture','معمارية اللغة'),
 'examples':('Examples','الأمثلة'),
 'playground':('Online Playground','ساحة التجربة'),
 'tools':('Developer Tools','أدوات التطوير'),
 'ai':('AI Skills & MCP','مهارات الذكاء الاصطناعي وMCP'),
 'downloads':('Downloads','التنزيلات'),
 'changelog':('Changelog','سجل التغييرات'),
 'systems':('Systems programming and kernels','برمجة الأنظمة والأنوية'),
 'contributing':('Contributing','المساهمة')
}
icons=dict(zip(routes,['layers','school','language','menu_book','library_books','memory','account_tree','imagesmode','play_arrow','terminal','neurology','download','history','memory','hub']))
def path(key,ar):return ('/ar/' if ar else '/')+(key+'/' if key else '')
def link(url,label,cls=''):return f'<a href="{esc(url)}" class="{cls}">{label}</a>'
def code(text):return '<pre dir="ltr"><code>'+esc(text.strip())+'</code></pre>'
def js(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
def write(file,body):
    dest=out/file
    dest.parent.mkdir(exist_ok=True,parents=True)
    dest.write_text(body)
def icon(name,extra=''):
    return f'<svg class="mi {extra}" viewBox="0 0 960 960" aria-hidden="true"><use href="/symbols.svg#i-{name}"></use></svg>'
arrow=icon('arrow_forward','flow')
brand='<a dir="ltr" class="brand" href="{}"><img alt="" width="40" height="40" src="/tohi.webp"><span>TOHI#</span></a>'
sprite=(root/'design/symbols.svg').read_text()
def symbols(page):
    ids=set(re.findall(r'#i-([\w-]+)',page))|{'check','routine','light_mode','dark_mode','close','content_copy'}
    tags=re.findall(r'<symbol id="i-([\w-]+)"[^>]*>.*?</symbol>',sprite)
    assert not ids-set(tags),ids-set(tags)
    used=[m[0] for m in re.finditer(r'<symbol id="i-([\w-]+)"[^>]*>.*?</symbol>',sprite) if m[1] in ids]
    return '<svg style="display:none" aria-hidden="true">'+''.join(used)+'</svg>'
def render(key,ar,description,body):
    def t(a,b):return b if ar else a
    lang=t('en','ar')
    def nav(k,label=None,visual=False):
        item=link(path(k,ar),(icon(icons[k]) if visual else '')+(label or routes[k][ar]))
        return item.replace('<a ','<a aria-current="page" ',1) if k==key else item
    title=(routes[key][ar]+' · ' if key else '')+t('TOHI# Programming Language','لغة البرمجة TOHI# | TOHI# Programming Language')
    title+=" · TOHI#" if "TOHI#" not in title else ""
    url=BASE+path(key,ar)
    schema={'@context':'https://schema.org','@type':'WebPage','name':title,'url':url,'inLanguage':lang,'description':description,
        'about':{'@type':'ComputerLanguage','name':'TOHI#','alternateName':['TOHI# Programming Language','توهي'],'url':BASE+'/','sameAs':GH}}
    if not key:
        schema['mainEntity']={'@type':'SoftwareSourceCode','name':'TOHI# Programming Language','codeRepository':GH,
            'license':'https://spdx.org/licenses/MIT.html','programmingLanguage':['JavaScript','Assembly','TOHI#'],
            'description':description,'version':VERSION,'runtimePlatform':['Web browser','Node.js 20+','Linux x86-64 (native subset)','WebAssembly i32','Multiboot x86 and x86-64 (experimental)']}
        schema['isPartOf']={'@type':'WebSite','name':'TOHI#','url':BASE+'/','inLanguage':['en','ar']}
    schema['about']['description']='Open-source programming language with English, Arabic and Iraqi Arabic syntax for applications, numerical computing, creative coding and experimental systems programming.'
    schema['about']['alternateName'].append('توهي شارب')
    schema['about']['image']=BASE+'/tohi.webp'
    image=BASE+'/social.png'
    if key=='systems':
        image=BASE+'/monitor.png'
        schema['mainEntity']={'@type':'SoftwareSourceCode','name':'System monitor for TOHI#','codeRepository':GH,
          'programmingLanguage':'TOHI#','license':'https://spdx.org/licenses/MIT.html','url':BASE+'/examples/monitor.tohi',
          'version':VERSION,'runtimePlatform':['WebAssembly','Multiboot x86','Multiboot x86-64'],'image':image}
    logo=brand.format(path('',ar))
    links=''.join(nav(k,visual=True) for k in routes)
    header=''.join(nav(k,t(en,arabic)) for k,en,arabic in [('getting-started','Learn','تعلّم'),('reference','Reference','المرجع'),('examples','Examples','أمثلة'),('tools','Tools','الأدوات'),('ai','AI','الذكاء الاصطناعي'),('downloads','Downloads','التنزيلات')])
    studio=link('/studio/?lang='+lang,t('Studio','الاستوديو')+icon('arrow_outward'),'btn studio')
    if key and key!='playground':
        body=f'''<main id="main" class="wrap content"><aside class="side">{links}</aside>
<article><div class="intro"><div class="eyebrow" dir="ltr">{icon(icons[key])} TOHI# / {VERSION}</div>
<h1>{routes[key][ar]}</h1><p class="lead">{description}</p></div>{body}</article></main>'''
    page=f'''<!doctype html>
<html lang="{lang}" dir="{t('ltr','rtl')}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title><meta name="description" content="{esc(description)}">
<meta name="theme-color" content="#f7fbf8"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{BASE+path(key,False)}"><link rel="alternate" hreflang="ar" href="{BASE+path(key,True)}"><link rel="alternate" hreflang="x-default" href="{BASE+path(key,False)}">
<meta property="og:site_name" content="TOHI#"><meta property="og:type" content="website">
<meta property="og:title" content="{title}"><meta property="og:url" content="{url}"><meta property="og:locale" content="{t('en_US','ar_IQ')}">
<meta property="og:description" content="{esc(description)}"><meta property="og:image" content="{image}"><meta name="twitter:card" content="summary_large_image">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="TOHI# Programming Language · English · العربية · عراقي">
<script type="application/ld+json">{js(schema)}</script>
<link rel="icon" href="/tohi.webp">
<link rel="preload" href="/fonts/sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/material.css"><link rel="stylesheet" href="/style.css"><script src="/material.js"></script>
{'<script src="/engine.js" defer></script>' if key=='playground' else ''}<script src="/site.js" defer></script>
</head><body data-page="{key or 'home'}">
<a class="skip" href="#main">{t('Skip to content','انتقل إلى المحتوى')}</a>
<header><div class="wrap">{logo}<nav id="nav">{header}</nav>
<div class="actions">
<button class="md-ib" id="find" aria-label="{t('Search documentation','بحث في التوثيق')}" title="{t('Search','بحث')} (Ctrl K)">{icon('search')}</button>
<button class="md-ib" data-appearance aria-label="{t('Appearance','المظهر')}" title="{t('Appearance','المظهر')}">{icon('palette')}</button>
<a class="lang" id="locale" href="{path(key,not ar)}" hreflang="{t('ar','en')}">{icon('language')}{t('العربية','English')}</a>
{studio}<button class="md-ib" id="menu" aria-label="{t('Menu','القائمة')}" aria-expanded="false" aria-controls="drawer">{icon('menu')}</button></div>
<div id="drawer" hidden>{links}{studio}<a href="{GH}">GitHub ↗</a></div>
</div></header>
{body}
<footer><div class="wrap"><div>{logo}<p>{t('Programming language','لغة برمجة')} · MIT</p>
{link(GH,'GitHub ↗')} &nbsp; {link('/LICENSES.txt',t('Licenses','التراخيص'))}</div>
<div class="links">{''.join(nav(k) for k in routes)}{studio}</div></div></footer>
<dialog id="finder"><div class="bar">{icon('search')}<input id="find-input" type="search" autofocus aria-label="{t('Search','بحث')}" placeholder="{t('Search pages and commands','ابحث في الصفحات والأوامر')}"><button class="md-ib" data-close aria-label="{t('Close','إغلاق')}">{icon('close')}</button></div>
<div id="find-results">{links}</div></dialog>
<div id="notice" role="status"></div></body></html>'''
    page=page.replace(' ↗',icon('arrow_outward')).replace(' ▶',icon('play_arrow'))
    if ar:
        # Keep the hash and leading dot attached to their names in RTL prose.
        # Metadata, code samples, search strings and URLs stay byte-for-byte intact.
        def names(m):
            left,content,right=m.groups()
            if re.search(r'[\u0600-\u06ff]',content):
                content=re.sub(r'TOHI#|(?<![\w.])\.tohi\b',r'<bdi dir="ltr">\g<0></bdi>',content)
            return left+content+right
        page=re.sub(r'(<(?:p|summary|dd|h2|h3)\b[^>]*>)([^<>]+)(</[^>]+>)',names,page)
    page=page.replace('<header>',symbols(page)+'<header>',1).replace('/symbols.svg#','#')
    write(path(key,ar).lstrip('/')+'index.html',page)
