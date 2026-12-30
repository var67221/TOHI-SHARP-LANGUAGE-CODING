"""Install the versioned archive offline. Check actual packages, not staging inputs."""
import hashlib
import json
import os
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZipFile

root=Path(__file__).resolve().parents[1]
dist=root/'dist/public/files'
version=json.loads((root/'package.json').read_text())['version']
archive='tohi-lang-'+version+'.tgz'
listed={}
for line in (dist/'SHA256SUMS').read_text().splitlines():
    expected,name=line.split()
    assert Path(name).name==name and name not in listed
    actual=hashlib.sha256((dist/name).read_bytes()).hexdigest()
    assert actual==expected,name
    listed[name]=expected
assert len(listed)==9 and archive in listed
required={
    'tohi.vsix':['extension/out/extension.cjs','extension/icons/tohi.svg','extension/out/tools/ai/server.cjs',
                 'extension/out/tools/language-server/server.cjs','extension/out/tools/native/runtime.json',
                 'extension/out/tools/compiler/lib/arabic.tohi','extension/package.nls.ar.json'],
    'tohi-skills.zip':['.claude-plugin/plugin.json','clients/vscode.json','clients/codex.toml',
                       'skills/tohi-native/SKILL.md','skills/tohi-creative/SKILL.md','skills/tohi-programming/SKILL.md'],
    'tohi-zed.zip':['extension.toml','Cargo.toml','Cargo.lock','src/lib.rs','languages/tohi/config.toml'],
    'tohi-studio.zip':['index.html','LICENSES.txt'],
    'tohi-emacs.zip':['tohi-mode.el'],
    'tohi-vim.zip':['neovim/tohi.lua','vim/ftplugin/tohi.vim','vim/syntax/tohi.vim'],
    'tohi-sublime.zip':['TOHI/TOHI.sublime-build','TOHI/TOHI.sublime-syntax','TOHI/TOHI.sublime-completions'],
    'tohi-textmate.zip':['TOHI.tmbundle/Syntaxes/TOHI.tmLanguage']
}
for name,contents in required.items():
    assert name in listed
    with ZipFile(dist/name) as z:
        assert not z.testzip()
        assert set(contents)<=set(z.namelist()),(name,set(contents)-set(z.namelist()))
        for path in z.namelist():
            assert not path.startswith('/') and not {'..','.git','node_modules','target','__pycache__'}.intersection(Path(path).parts),path
        if name=='tohi.vsix':
            assert json.loads(z.read('extension/package.json'))['version']==version
            en,ar=[json.loads(z.read('extension/package.nls'+suffix+'.json')) for suffix in ('','.ar')]
            assert en.keys()==ar.keys()
            for file in ['compiler/index.cjs','compiler/lib/arabic.tohi','vm/index.cjs','ai/server.cjs','native/runtime.json','cli/tohi.cjs']:
                assert z.read('extension/out/tools/'+file)==(root/file).read_bytes()
        if name=='tohi-studio.zip':
            assert z.read('index.html')==(root/'studio/index.html').read_bytes()
        if name=='tohi-skills.zip':
            for s in ['tohi-native','tohi-programming','tohi-creative']:
                assert z.read('skills/'+s+'/SKILL.md')==(root/'ai/skills'/s/'SKILL.md').read_bytes()

with tempfile.TemporaryDirectory(prefix='tohi-release-') as tmp:
    tmp=Path(tmp)
    location=tmp/'toolchain'
    subprocess.run(['npm','install','-g','--offline','--no-fund','--ignore-scripts','--no-audit','--prefix',location,dist/archive],check=True,cwd=tmp,timeout=60)
    env=dict(os.environ,PATH=str(location/'bin')+os.pathsep+os.environ['PATH'])
    def cli(*args,cwd=tmp):
        return subprocess.check_output(['tohi',*args],text=True,env=env,cwd=cwd,timeout=20).strip()
    assert cli('version')=='TOHI# '+version
    cli('init','مشروع')
    folder=tmp/'مشروع'
    assert cli('run','main.tohi',cwd=folder)=='42'
    assert '1 passed' in cli('test',cwd=folder)
    assert 'ELF' in cli('check','--native','main.tohi',cwd=folder)
    cli('build','main.tohi',cwd=folder)
    assert subprocess.check_output([folder/'main.run'],timeout=3)==b'42\n'
    cli('bundle','main.tohi',cwd=folder)
    assert cli('run','main.bundle.tohi',cwd=folder)=='42'
    cli('web','main.tohi',cwd=folder)
    assert 'const __BYTECODE' in (folder/'main.html').read_text()
    assert 'files installed' in cli('skills','install','codex',cwd=folder)
    assert (folder/'.agents/skills/tohi-programming/SKILL.md').exists()
    assert (location/'bin/tohi-lsp').is_file() and (location/'bin/tohi-mcp').is_file()
print('Verified all nine distributions, offline install, project creation and execution')
