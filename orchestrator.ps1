param(
  [string]$StartAt = '',
  [string]$StopAfter = '',
  [string]$EndAt = '',
  [switch]$WaitIfBusy,
  [string]$Feature = '',
  [switch]$PlanOnly,
  [switch]$NoDeploy,
  [int]$MaxBatches = 20,
  [int]$StepTimeoutMin = 240,
  [string]$NtfyTopic = $env:VIETVERSE_NTFY_TOPIC
)

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$logDir = Join-Path $PSScriptRoot 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function Notify([string]$Message) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $Message"
  Add-Content -LiteralPath (Join-Path $logDir 'orchestrator.log') -Value $line -Encoding UTF8
  Write-Host $line
  if (!$NtfyTopic) { return }
  try {
    $topic = [Uri]::EscapeDataString($NtfyTopic)
    $request = @{
      Method = 'Post'
      Uri = "https://ntfy.sh/$topic"
      Headers = @{ Title = 'Vietverse' }
      Body = [Text.Encoding]::UTF8.GetBytes($Message)
      TimeoutSec = 10
    }
    Invoke-RestMethod @request | Out-Null
  } catch {
    Write-Warning "Khong gui duoc ntfy: $($_.Exception.Message)"
  }
}

function Get-ReadyTasks {
  $batches = 0
  $phaseStarted = $false
  foreach ($line in Get-Content -LiteralPath TASKS.md -Encoding UTF8) {
    if ($line -match '^## Pha ') { $phaseStarted = $false }
    if ($line -notmatch '^- \[ \] (T\d+)\b') { continue }
    if (!$phaseStarted) {
      $batches++
      $phaseStarted = $true
    }
    if ($batches -gt $MaxBatches) { break }
    $task = $Matches[1]
    $task
    if ($StopAfter -and $task -eq $StopAfter) { break }
  }
}

function Wait-Until([datetime]$Time) {
  while ((Get-Date) -lt $Time) {
    if (Test-Path -LiteralPath STOP) { return $false }
    Start-Sleep -Seconds 5
  }
  return $true
}

function Get-NextTime([string]$ClockTime) {
  $result = [datetime]::Today.Add([timespan]::ParseExact($ClockTime, 'hh\:mm', $null))
  if ($result -lt (Get-Date)) { $result = $result.AddDays(1) }
  return $result
}

$mutex = [Threading.Mutex]::new($false, 'Local\Vietverse-Demo-Autopilot')
$locked = $false
$worker = $null
try {
  if ((git branch --show-current).Trim() -ne 'demo-react') { throw 'Can nhanh demo-react.' }
  if (Test-Path -LiteralPath STOP) { return }
  if ($PlanOnly -and !$Feature) { throw 'Can -Feature khi chay -PlanOnly.' }
  if ($StartAt -and !(Wait-Until (Get-NextTime $StartAt))) { return }
  $deadline = if ($EndAt) { Get-NextTime $EndAt }
  do {
    try { $locked = $mutex.WaitOne(0) }
    catch [Threading.AbandonedMutexException] { $locked = $true }
    if ($locked) { break }
    if (!$WaitIfBusy) { throw 'Autopilot dang chay.' }
    if (!(Wait-Until (Get-Date).AddSeconds(5))) { return }
  } while ($true)

  if (Test-Path -LiteralPath STOP) { return }
  if ($deadline -and (Get-Date) -ge $deadline) { return }
  $tasks = @(Get-ReadyTasks)
  if (!$tasks.Count -and !$Feature) { Notify 'Khong con task san sang.'; return }

  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  $promptFile = Join-Path $logDir "$stamp-codex-prompt.txt"
  $stdout = Join-Path $logDir "$stamp-codex.txt"
  $stderr = Join-Path $logDir "$stamp-codex-error.txt"
  $scope = if ($PlanOnly) {
    'Chi viet lo trinh va spec tinh nang. Dung sau khi lap ke hoach.'
  } else {
    "Lam cac task san sang theo thu tu: $($tasks -join ', '). Neu co tinh nang moi, lap spec va thuc hien trong cung phien."
  }
  $timebound = if ($deadline) { "Khong bat dau task moi sau $($deadline.ToString('yyyy-MM-dd HH:mm'))." } else { '' }
  $prompt = @"
Doc AGENTS.md, TASKS.md, LOG.md va spec lien quan. Ban la agent duy nhat.
$scope
Tinh nang moi: $Feature
$timebound
Tu viet spec neu thieu, lam code va test, tu ra soat ket qua. Khong goi sub-agent.
Chi danh dau task hoan tat sau khi dat nghiem thu, thu build npm --prefix frontend run build va ghi LOG.md.
Giu task chua dat o trang thai mo, ghi ly do va tiep tuc task doc lap neu co.
Khong dung git ghi, khong deploy, khong cham Firebase live. Bao cao phan con thieu trong cau tra loi cuoi.
"@
  [IO.File]::WriteAllText($promptFile, $prompt, [Text.UTF8Encoding]::new($false))

  $codex = (Get-Command codex -CommandType Application).Source
  Notify "Bat dau Vietverse voi mot agent. Task: $($tasks -join ', ')."
  $processArgs = @{
    FilePath = $codex
    ArgumentList = @('-a', 'never', 'exec', '--sandbox', 'workspace-write', '-')
    WorkingDirectory = $PSScriptRoot
    RedirectStandardInput = $promptFile
    RedirectStandardOutput = $stdout
    RedirectStandardError = $stderr
    PassThru = $true
    WindowStyle = 'Hidden'
  }
  $worker = Start-Process @processArgs
  $timeout = (Get-Date).AddMinutes($StepTimeoutMin)
  $reported = @{}
  while (!$worker.WaitForExit(5000)) {
    if ((Test-Path -LiteralPath STOP) -or (Get-Date) -ge $timeout) {
      taskkill.exe /PID $worker.Id /T /F 2>&1 | Out-Null
      Notify 'Da dung phien Vietverse.'
      return
    }
    foreach ($line in Get-Content -LiteralPath TASKS.md -Encoding UTF8) {
      if ($line -match '^- \[x\] (T\d+)\b') {
        $task = $Matches[1]
        if ($task -in $tasks -and !$reported.ContainsKey($task)) {
          $reported[$task] = $true
          Notify "Vietverse da hoan thanh $task."
        }
      }
    }
  }
  if ($worker.ExitCode -ne 0) { throw "Codex thoat ma $($worker.ExitCode). Xem $stderr." }
  $remaining = @(
    foreach ($line in Get-Content -LiteralPath TASKS.md -Encoding UTF8) {
      if ($line -match '^- \[ \] (T\d+)\b' -and $Matches[1] -in $tasks) { $Matches[1] }
    }
  )
  if ($PlanOnly) { Notify 'Da ghi lo trinh Vietverse.' }
  elseif ($remaining.Count) { Notify "Phien Vietverse ket thuc. Con mo: $($remaining -join ', ')." }
  else { Notify 'Da hoan thanh cac task Vietverse trong phien.' }
} catch {
  Notify "Phien Vietverse bi dung. $($_.Exception.Message)"
  exit 1
} finally {
  if ($worker) { $worker.Dispose() }
  if ($locked) { $mutex.ReleaseMutex() }
  $mutex.Dispose()
}
