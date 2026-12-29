import json,plistlib,zipfile
from pathlib import Path
root=Path(__file__).resolve().parent.parent
d=root/'dist'
d.mkdir(exist_ok=True)
with zipfile.ZipFile(d/'tohi-vim.zip','w',zipfile.ZIP_DEFLATED) as z:
    for part in ['vim','neovim']:
        for f in (root/'editors'/part).rglob('*'):
            if f.is_file():z.write(f,f.relative_to(root/'editors'))
    z.write(root/'editors/README.md','README.md')
    z.write(root/'LICENSE','LICENSE')
with zipfile.ZipFile(d/'tohi-textmate.zip','w',zipfile.ZIP_DEFLATED) as z:
    grammar=json.loads((root/'editors/vscode/syntaxes/tohi.tmLanguage.json').read_text())
    grammar.update(fileTypes=['tohi'],uuid='2DDD260D-21B6-41D7-A4F1-1477A6107B59')
    z.writestr('TOHI.tmbundle/Syntaxes/TOHI.tmLanguage',plistlib.dumps(grammar))
    z.writestr('TOHI.tmbundle/info.plist',plistlib.dumps(dict(name='TOHI#',uuid='94F6C221-4CC6-45B0-AAC5-AF3E92B05F70')))
    z.write(root/'LICENSE','LICENSE')
