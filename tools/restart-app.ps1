param([int]$CdpPort = 9225)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $root
$port = 47823
$env:Path = 'D:\tools\node\node-v24.24.0-win-x64;C:\Users\zhuyunchu\.qoder\bin\git\bin;' + $env:Path
$gitExe = 'C:\Users\zhuyunchu\.qoder\bin\git\bin\git.exe'
$electron = Join-Path $root 'node_modules\electron\dist\electron.exe'
$log = 'D:\yandu-dev-start.log'
$errLog = 'D:\yandu-dev-start-err.log'
$hotDir = $env:YANDU_HOT_DIR
if (-not $hotDir) { $hotDir = [Environment]::GetEnvironmentVariable('YANDU_HOT_DIR', 'User') }
if (-not $hotDir) { $hotDir = Join-Path $HOME 'yandu-hot' }
[Environment]::SetEnvironmentVariable('YANDU_HOT_DIR', $hotDir, 'Process')
Write-Output "[restart] hotDir=$hotDir"

# hot build-source guard (same semantics as restart-app.sh)
$srcFile = Join-Path $hotDir 'build-source.json'
if (Test-Path $srcFile) {
  $hotCommit = ''
  try { $hotCommit = [string]((Get-Content $srcFile -Raw -Encoding UTF8 | ConvertFrom-Json).commit) } catch {}
  $headCommit = (& $gitExe rev-parse HEAD 2>$null | Out-String).Trim()
  if ($hotCommit -and $headCommit -and $hotCommit -ne $headCommit) {
    & $gitExe merge-base --is-ancestor $hotCommit $headCommit 2>$null
    if ($LASTEXITCODE -eq 0) {
      Write-Error "[restart] hot build commit $hotCommit is behind HEAD $headCommit; run npm run hot:sync first"
      exit 1
    }
  }
}

# kill only this project's electron binaries (never touch Qoder or other apps)
$procs = @(Get-CimInstance Win32_Process -Filter "Name='electron.exe'" -ErrorAction SilentlyContinue | Where-Object { $_.ExecutablePath -and ($_.ExecutablePath -ieq $electron) })
if ($procs.Count -gt 0) {
  Write-Output ("[restart] killing old electron pids: " + (($procs | ForEach-Object { $_.ProcessId }) -join ','))
  foreach ($p in $procs) { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Seconds 3
}
$holders = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $_.OwningProcess } | Select-Object -Unique)
foreach ($h in $holders) {
  $hp = Get-CimInstance Win32_Process -Filter "ProcessId=$h" -ErrorAction SilentlyContinue
  if ($hp -and $hp.Name -eq 'electron.exe' -and $hp.ExecutablePath -ieq $electron) {
    Stop-Process -Id $h -Force -ErrorAction SilentlyContinue
  } else {
    Write-Error "[restart] port $port held by non-target process pid=$h ($($hp.Name)); abort"
    exit 1
  }
}
Start-Sleep -Seconds 1

$ud = Join-Path $env:APPDATA 'cross-border-sourcing-desktop'
Get-ChildItem -LiteralPath $ud -Filter 'Singleton*' -Force -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

# ensure ELECTRON_RUN_AS_NODE is absent for the child process
[Environment]::SetEnvironmentVariable('ELECTRON_RUN_AS_NODE', $null, 'Process')
if (Test-Path $log) { Remove-Item $log -Force -ErrorAction SilentlyContinue }
if (Test-Path $errLog) { Remove-Item $errLog -Force -ErrorAction SilentlyContinue }
$startedAt = Get-Date
$mainProc = Start-Process -FilePath $electron -ArgumentList @('.', "--remote-debugging-port=$CdpPort") -WorkingDirectory $root -RedirectStandardOutput $log -RedirectStandardError $errLog -PassThru

$listenPid = $null
for ($i=0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 2
  $c = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
  if ($c.Count -gt 0) { $listenPid = $c[0].OwningProcess; break }
  if ($mainProc.HasExited) { break }
}
if (-not $listenPid) {
  $tail = if (Test-Path $errLog) { @(Get-Content $errLog -Tail 8 -ErrorAction SilentlyContinue) -join ' | ' } else { '' }
  Write-Error "[restart] port $port not listening; err tail: $tail"
  exit 1
}
Start-Sleep -Seconds 5
$lines = @()
if (Test-Path $log) { $lines = @(Get-Content $log -Encoding UTF8 -ErrorAction SilentlyContinue) }
if (-not ($lines -match 'main window revealed')) { Write-Output '[restart] warning: main window revealed not yet in log' }
$hotLine = @($lines | Where-Object { $_ -match '\[hot\] (external build loaded|builtin build loaded)' } | Select-Object -Last 1)
if ($hotLine.Count -eq 0) { Write-Error '[restart] missing [hot] build loaded marker in log'; exit 1 }
$stamp = ''
try { $stamp = [string]((Get-Content (Join-Path $root 'dist\build-stamp.json') -Raw -Encoding UTF8 | ConvertFrom-Json).builtAt) } catch {}
if ($hotLine[0] -match 'builtin build loaded') {
  Write-Output '[restart] builtin build loaded'
} else {
  $hotBuilt = ''
  if ($hotLine[0] -match 'builtAt[ =]([^,\s)]+)') { $hotBuilt = $Matches[1] }
  if (-not $stamp -or $hotBuilt -ne $stamp) { Write-Error "[restart] hot builtAt mismatch hot=$hotBuilt dist=$stamp"; exit 1 }
  Write-Output "[restart] external build loaded builtAt=$hotBuilt verified"
}
$lstart = (Get-Process -Id $listenPid -ErrorAction SilentlyContinue).StartTime
Write-Output "[restart] OK pid=$listenPid lstart=$lstart"
if (Test-Path (Join-Path $root 'dist\build-stamp.json')) { Get-Content (Join-Path $root 'dist\build-stamp.json') -Encoding UTF8 }
exit 0
