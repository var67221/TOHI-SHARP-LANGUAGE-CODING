"""Deterministic editor development kits and project-local AI skill bundles."""
import json,plistlib,zipfile
from pathlib import Path
root=Path(__file__).resolve().parent.parent
d=root/'dist'
d.mkdir(exist_ok=True)
def folder(key,prefix=''):
    source=root/key
    return {prefix+f.relative_to(source).as_posix():f.read_bytes() for f in sorted(source.rglob('*'))
        if f.is_file() and not {'target','node_modules','__pycache__','out'}.intersection(f.relative_to(source).parts)}
def archive(name,files,readme=True):
    if readme:files['README.md']=(root/'editors/README.md').read_bytes()
    files['LICENSE']=(root/'LICENSE').read_bytes()
    with zipfile.ZipFile(d/('tohi-'+name+'.zip'),'w') as z:
        for path,content in sorted(files.items()):
            z.writestr(zipfile.ZipInfo(path),content,compress_type=zipfile.ZIP_DEFLATED)
archive('vim',folder('editors/vim','vim/')|folder('editors/neovim','neovim/'))
archive('emacs',folder('editors/emacs'))
archive('sublime',folder('editors/sublime','TOHI/'))
archive('zed',folder('editors/zed'),False)
archive('skills',folder('ai/skills','skills/')|folder('ai/clients','clients/')|
        folder('ai/.claude-plugin','.claude-plugin/')|{'README.md':(root/'ai/README.md').read_bytes()},False)
grammar=json.loads((root/'editors/vscode/syntaxes/tohi.tmLanguage.json').read_text())
grammar.update(fileTypes=['tohi'],uuid='2DDD260D-21B6-41D7-A4F1-1477A6107B59')
archive('textmate',{'TOHI.tmbundle/Syntaxes/TOHI.tmLanguage':plistlib.dumps(grammar),
  'TOHI.tmbundle/info.plist':plistlib.dumps(dict(name='TOHI#',uuid='94F6C221-4CC6-45B0-AAC5-AF3E92B05F70'))})
