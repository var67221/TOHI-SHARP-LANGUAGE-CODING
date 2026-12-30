"""Generate exact uninstaller paths. Keep additional user files in place."""
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'dist'
folder=root/'TOHI XS CODE'
assert (folder/'tohi.exe').is_file()
with (root/'uninstall-files.nsh').open('w',encoding='utf-8') as f:
    for entry in sorted(folder.rglob('*'),key=lambda p:len(p.parts),reverse=True):
        rel=str(entry.relative_to(folder)).replace('/','\\')
        assert not any(c in rel for c in '*?$"\r\n')
        op='RMDir' if entry.is_dir() else 'Delete'
        print(f'{op} "$INSTDIR\\{rel}"',file=f)
