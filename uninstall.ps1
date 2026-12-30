# Removes the app, its shortcut and its settings. Your Claude Code sessions stay where they are.
param([switch]$NoPause)
$tr = (Get-UICulture).Name -like 'tr*'
foreach ($n in "Oturum Y$([char]0xF6)neticisi", 'Session Manager') {
  $l = Join-Path ([Environment]::GetFolderPath('Desktop')) "$n.lnk"
  if ((Test-Path -LiteralPath $l) -and (New-Object -ComObject WScript.Shell).CreateShortcut($l).Arguments -like '*OturumYoneticisi*') { Remove-Item -LiteralPath $l }
}
$left = @()
foreach ($d in "$env:LOCALAPPDATA\Programs\OturumYoneticisi", "$env:LOCALAPPDATA\OturumYoneticisi") {
  # A program that has just closed can stay locked for a few seconds.
  for ($i = 0; $i -lt 20 -and (Test-Path -LiteralPath $d); $i++) { if ($i) { Start-Sleep -Milliseconds 500 }; Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
  if (Test-Path -LiteralPath $d) { $left += $d }
}
if ($left) { if ($tr) { "Silinemedi, once uygulamayi kapat: $left" } else { "Not removed, close the app first: $left" } }
elseif ($tr) { 'Kaldirildi. Claude Code oturumlarina dokunulmadi.' } else { 'Removed. Your Claude Code sessions were not touched.' }
if (-not $NoPause) { Read-Host 'Enter' | Out-Null }
