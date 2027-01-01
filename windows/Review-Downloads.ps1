# Preview by default. Only identical local files with the same extension qualify.
[CmdletBinding(SupportsShouldProcess)]
param([switch]$Recycle)
$ErrorActionPreference = 'Stop'
$root = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path
if (!$root -or !(Test-Path -LiteralPath $root -PathType Container)) { throw 'Downloads is unavailable' }
$files = Get-ChildItem -LiteralPath $root -File | Where-Object {
  $_.Length -gt 0 -and !($_.Attributes -band [IO.FileAttributes]'ReparsePoint,Offline,ReadOnly') -and
  $_.Extension -notin '.part','.crdownload','.tmp','.download','.lnk','.url'
}
$pairs = @(foreach ($group in ($files | Group-Object Length,Extension | Where-Object Count -gt 1)) {
  $seen = @{}
  foreach ($item in ($group.Group | Sort-Object LastWriteTime,Name)) {
    try { $hash = (Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash } catch { continue }
    if (!$seen.ContainsKey($hash)) { $seen[$hash]=$item.FullName; continue }
    [pscustomobject]@{Keep=$seen[$hash]; Duplicate=$item.FullName; Bytes=$item.Length; Hash=$hash}
  }
})
$pairs | Format-List Keep,Duplicate,Bytes
Write-Host "Exact duplicates: $($pairs.Count)"
$files | Where-Object Name -match '^TOHI' | Sort-Object LastWriteTime -Descending | Format-Table Name,Length,LastWriteTime
if (!$Recycle -or !$pairs.Count) { return }
Add-Type -AssemblyName Microsoft.VisualBasic
foreach ($pair in $pairs) {
  if (!$PSCmdlet.ShouldProcess($pair.Duplicate,'Move to Recycle Bin')) { continue }
  if ((Read-Host "Recycle $($pair.Duplicate)? Type YES") -cne 'YES') { continue }
  foreach ($name in @($pair.Keep,$pair.Duplicate)) {
    if ((Get-Item -LiteralPath $name).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Link encountered' }
    if ((Get-FileHash -LiteralPath $name -Algorithm SHA256).Hash -ne $pair.Hash) { throw 'File changed' }
  }
  [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($pair.Duplicate,'OnlyErrorDialogs','SendToRecycleBin','ThrowException')
}
