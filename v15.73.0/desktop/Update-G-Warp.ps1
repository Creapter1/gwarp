# G-Warp Desktop updater: copies the newest G-Warp from GitHub (app.html + every script file it uses) into this G-Warp folder.
# Put this file and Update-G-Warp.bat next to G-Warp.exe. Only files inside resources\app are replaced; the old ones are kept
# (app-backup.html, *.js.backup). This PC's private local-AI helper (gwarp-ollama.js) stays switched on.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # much faster downloads in Windows PowerShell
$dir = Join-Path $PSScriptRoot 'resources\app'
$cur = Join-Path $dir 'app.html'
$raw = 'https://raw.githubusercontent.com/Creapter1/gwarp/main/'
$tmp = Join-Path ([IO.Path]::GetTempPath()) 'gwarp-update'
$ver = { param($t) [regex]::Match($t, "GW_BUILD=\{version:'([0-9.]+)'").Groups[1].Value }
$inside = { param($root, $f) Join-Path $root ($f -replace '/', '\') }
if (-not (Test-Path $cur)) { Write-Host "Can't find resources\app\app.html. Put this file next to G-Warp.exe."; exit 1 }
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
Write-Host 'Getting the newest G-Warp from GitHub...'
try { Invoke-WebRequest ($raw + 'app.html') -OutFile (Join-Path $tmp 'app.html') -UseBasicParsing }
catch { Write-Host 'No internet, or GitHub did not answer. Nothing was changed.'; exit 1 }
$html = [IO.File]::ReadAllText((Join-Path $tmp 'app.html'))
$old = [IO.File]::ReadAllText($cur)
$nv = & $ver $html; $ov = & $ver $old
if (-not $nv -or $html.Length -lt 1000000) { Write-Host 'The download looked broken. Nothing was changed.'; exit 1 }
if ($nv -eq $ov) { Write-Host "You already have the newest version (v$ov)."; exit 0 }
# every script file the new app.html loads from its own folder (never web links)
$files = @([regex]::Matches($html, '<script[^>]+src="([^"?:#]+\.js)') | ForEach-Object { $_.Groups[1].Value } | Where-Object { $_ -notmatch '^/' -and $_ -notmatch '\.\.' } | Select-Object -Unique)
foreach ($f in $files) {
  $out = & $inside $tmp $f
  New-Item -ItemType Directory -Force -Path (Split-Path $out) | Out-Null
  try { Invoke-WebRequest ($raw + $f) -OutFile $out -UseBasicParsing }
  catch { Write-Host "Could not get $f from GitHub. Nothing was changed."; exit 1 }
}
# files those scripts load by themselves (gw-perf.js loads the song and bone helpers); one that is not on GitHub is skipped
$more = @()
foreach ($f in $files) { $more += @([regex]::Matches([IO.File]::ReadAllText((& $inside $tmp $f)), '[''"`]([\w./-]+\.js)[''"`]') | ForEach-Object { $_.Groups[1].Value }) }
foreach ($f in @($more | Where-Object { $_ -notmatch '^/' -and $_ -notmatch '\.\.' -and $files -notcontains $_ } | Select-Object -Unique)) {
  $out = & $inside $tmp $f
  New-Item -ItemType Directory -Force -Path (Split-Path $out) | Out-Null
  try { Invoke-WebRequest ($raw + $f) -OutFile $out -UseBasicParsing; $files += $f } catch { }
}
# keep this PC's private local-AI helper (G-Spark with Ollama) if it has one
$line = [regex]::Match($old, '<script src="gwarp-ollama\.js[^"]*"></script>[^\r\n]*').Value
if ($line) { $html = $html.Replace('<!-- website build: the private local-AI helper (gwarp-ollama.js) is not included -->', $line) }
Copy-Item $cur (Join-Path $dir 'app-backup.html') -Force
foreach ($f in $files) {
  $dst = & $inside $dir $f
  if (Test-Path $dst) { Copy-Item $dst ($dst + '.backup') -Force }
  New-Item -ItemType Directory -Force -Path (Split-Path $dst) | Out-Null
  Copy-Item (& $inside $tmp $f) $dst -Force
}
[IO.File]::WriteAllText($cur, $html, (New-Object Text.UTF8Encoding $false))
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
Write-Host "Updated: v$ov -> v$nv (and $($files.Count) script files). The old app is saved as resources\app\app-backup.html."
Write-Host 'Close G-Warp and open it again to use the new version.'
