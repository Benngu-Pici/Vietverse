param(
  [string]$StartAt = "",          # HH:mm - doi den gio nay moi chay
  [string]$StopAfter = "",        # Txx - dung sau khi xong task nay
  [string]$EndAt = "",
  [switch]$WaitIfBusy,            # Neu autopilot khac dang chay: cho no xong (thay vi bo qua)            # HH:mm - sau gio nay khong bat dau lo moi (lo dang chay van lam xong)
  [string]$Feature = "",          # Mo ta tinh nang moi: Architect len ke hoach truoc khi chay lo
  [switch]$PlanOnly,              # Chi chay Architect (len ke hoach/spec) roi dung de nguoi dung duyet
  [switch]$NoDeploy,              # Khong deploy kenh preview sau khi push
  [int]$MaxBatches = 20,
  [int]$MaxFixRounds = 2,         # So vong Builder sua loi sau khi QA/Reviewer bao FAIL
  [int]$StepTimeoutMin = 60,
  [int]$IdleTimeoutMin = 30,
  [string]$NtfyTopic = "",
  [ValidateSet('claude', 'codex')]
  [string]$Coder = "claude",      # Builder: claude (mac dinh) hoac codex (du phong)
  [string]$QaModel = "gemini-pro-orchestrator-neon",  # QA: Orchestrator (Neon) -> executor Gemini 4 Hydrogen
  [string]$ReviewModel = "gemini-4-hydrogen-high"       # Reviewer: Gemini 4 Hydrogen (High), tranh het quota Claude
)

# ============================================================================
# Vietverse autopilot - 4 agent
#   1. Architect (Claude, .claude/agents/architect.md): TASKS.md + docs/specs/Txx.md
#   2. QA WRITE-TESTS (Antigravity / Orchestrator Neon -> Hydrogen, .agents/agents/qa-tester.md): frontend/tests/Txx*.test.mjs (TDD)
#   3. Builder (Claude, .claude/agents/builder.md + skill game/web): code -> HANDOFF.md
#   4. QA VERIFY (Antigravity / Orchestrator Neon -> Hydrogen): test + build + headless -> QA_REPORT.md PASS/FAIL
#   5. Reviewer (Antigravity / Claude Opus 5.5 High, .agents/agents/reviewer.md, chi doc): VERDICT PASS/FAIL
#   6. Script (khong phai agent): danh dau [x], ghi LOG.md, deploy preview, commit, push demo-react
# Tao file STOP o thu muc goc de dung an toan.
# Luong cu (Codex/Claude code + agy duyet/push) nam o orchestrator-legacy.ps1.
# ============================================================================

$ErrorActionPreference = "Continue"
$Root = "E:\Vietverse\Vietverse - demo"
Set-Location $Root
[Environment]::CurrentDirectory = $Root   # cho [IO.File] dung duong dan tuong doi dung thu muc du an
New-Item -ItemType Directory -Force logs | Out-Null

$env:GIT_TERMINAL_PROMPT = "0"
$env:CI = "1"

$QuotaRegex = '(?i)(usage limit|rate limit|quota|limit reached|too many requests|try again (at|in|later)|429)'
$AgyQaSettings = Join-Path $Root "agy-settings.json"
$AgyReviewSettings = Join-Path $Root "agy-settings-review.json"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Notify([string]$msg) {
  $line = "{0} {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg
  Add-Content -Path logs\orchestrator.log -Value $line
  Write-Host $line
  if ($NtfyTopic) {
    try {
      Invoke-RestMethod -Method Post -Uri "https://ntfy.sh/$NtfyTopic" -Body ([Text.Encoding]::UTF8.GetBytes($msg)) -TimeoutSec 10 | Out-Null
    } catch {}
  }
}

function Read-Text([string]$path) {
  if (-not (Test-Path $path)) { return "" }
  return [IO.File]::ReadAllText((Join-Path $Root $path), [Text.Encoding]::UTF8)
}

function Write-Text([string]$path, [string]$text) {
  [IO.File]::WriteAllText((Join-Path $Root $path), $text, $Utf8NoBom)
}

function First-Line([string]$path) {
  $raw = Read-Text $path
  if (-not $raw) { return "" }
  return ($raw -split "`r?`n" | Where-Object { $_.Trim() } | Select-Object -First 1).Trim().TrimStart('#').Trim()
}

function Test-CommandExists([string]$name) {
  $null = (cmd.exe /c "where $name < NUL 2>&1")
  return ($LASTEXITCODE -eq 0)
}

# ---------- Lenh goi tung agent ----------

$ClaudeDeny = '"Bash(git *)" "Bash(git:*)" "Bash(firebase *)" "Bash(firebase:*)" "Bash(npm install*)" "Bash(npm i *)" "Bash(npm --prefix frontend install*)"'

function Cmd-Architect([string]$prompt) {
  $allow = '"Bash(graphify *)" "Bash(graphify:*)"'
  return "claude -p `"$prompt`" --output-format stream-json --verbose --agent architect --permission-mode acceptEdits --allowedTools $allow --disallowedTools $ClaudeDeny"
}

function Cmd-Builder([string]$prompt) {
  if ($Coder -eq 'codex') {
    return "codex exec --sandbox workspace-write `"Doc prompts/codex.md va lam theo. $prompt`""
  }
  $allow = '"Bash(graphify *)" "Bash(graphify:*)" "Bash(npm --prefix frontend run build)" "Bash(npm --prefix frontend run build:*)" "Bash(node --test:*)" "Bash(node --test *)" "Bash(node scripts/*)" "Bash(node scripts:*)"'
  return "claude -p `"$prompt`" --output-format stream-json --verbose --agent builder --permission-mode acceptEdits --allowedTools $allow --disallowedTools $ClaudeDeny"
}

function Cmd-Agy([string]$agent, [string]$prompt, [string]$settings, [string]$model) {
  return "agy -p `"$prompt`" --agent $agent --model $model --settings `"$settings`""
}

# ---------- Chay mot agent co theo doi ----------

function Smart-Sleep([int]$totalSeconds) {
  $end = (Get-Date).AddSeconds($totalSeconds)
  while ((Get-Date) -lt $end) {
    if (Test-Path STOP) { return $false }
    $rem = [int]($end - (Get-Date)).TotalSeconds
    if ($rem -le 0) { break }
    Start-Sleep -Seconds ([Math]::Min(5, $rem))
  }
  return (-not (Test-Path STOP))
}

function Cleanup-OrphanPreview {
  try {
    $conns = Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
      if ($c.OwningProcess -gt 0) { taskkill /PID $c.OwningProcess /T /F 2>&1 | Out-Null }
    }
  } catch {}
}

# claude -p chi ghi log khi xong -> coi file du an bi sua cung la "dang lam viec"
function Get-WorkspaceStamp {
  $paths = @('docs', 'frontend\src', 'frontend\tests', 'scripts', 'TASKS.md', 'HANDOFF.md', 'QA_REPORT.md', 'REVIEW.md')
  $latest = [datetime]::MinValue
  foreach ($p in $paths) {
    # File dang bi agent ghi co the bao "Access is denied" -> bo qua, khong lam sap orchestrator
    try {
      if (-not (Test-Path $p)) { continue }
      $f = Get-ChildItem $p -Recurse -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
      if (-not $f) { $f = Get-Item $p -ErrorAction SilentlyContinue }
      if ($f -and $f.LastWriteTime -gt $latest) { $latest = $f.LastWriteTime }
    } catch {}
  }
  return $latest
}

function Run-Agent([string]$cmd, [string]$log) {
  $p = Start-Process -FilePath "cmd.exe" -ArgumentList @("/c", "$cmd < NUL > `"$log`" 2>&1") -PassThru -WindowStyle Hidden
  $null = $p.Handle
  $startTime = Get-Date
  $lastActivity = $startTime
  $lastSize = -1
  $lastStamp = Get-WorkspaceStamp
  $tick = 0
  $killReason = ""

  while (-not $p.WaitForExit(5000)) {
    $tick++
    if ($tick % 6 -eq 0) {
      $s = Get-WorkspaceStamp
      if ($s -gt $lastStamp) { $lastStamp = $s; $lastActivity = Get-Date }
    }
    if (Test-Path STOP) {
      taskkill /PID $p.Id /T /F 2>&1 | Out-Null
      Cleanup-OrphanPreview
      return 'STOPPED'
    }
    $now = Get-Date
    $item = Get-Item $log -ErrorAction SilentlyContinue
    if ($item -and $item.Length -ne $lastSize) { $lastSize = $item.Length; $lastActivity = $now }
    if (($now - $startTime).TotalMinutes -ge $StepTimeoutMin) { taskkill /PID $p.Id /T /F 2>&1 | Out-Null; $killReason = 'TIMEOUT'; break }
    if (($now - $lastActivity).TotalMinutes -ge $IdleTimeoutMin) { taskkill /PID $p.Id /T /F 2>&1 | Out-Null; $killReason = 'IDLE_TIMEOUT'; break }
  }

  Cleanup-OrphanPreview
  if ($killReason) { return $killReason }
  if ($p.ExitCode -ne 0) {
    $tail = (Get-Content $log -Tail 40 -ErrorAction SilentlyContinue) -join "`n"
    if ($tail -match $QuotaRegex) { return 'QUOTA' }
    return 'ERROR'
  }
  return 'OK'
}

# Chay mot buoc, tu thu lai khi het quota (cho 5h) hoac loi tam thoi (cho 15 phut). Tra ve OK/STOPPED/FAILED.
function Run-Step([string]$name, [string]$cmd, [string]$log) {
  for ($attempt = 1; $attempt -le 3; $attempt++) {
    Notify "  > $name (lan $attempt)"
    $res = Run-Agent $cmd $log
    if ($res -eq 'OK') { return 'OK' }
    if ($res -eq 'STOPPED') { return 'STOPPED' }
    if ($res -eq 'QUOTA') {
      # Doc "Resets in 1h2m3s" / "try again in 5m" trong log; khong co thi cho 5 gio
      $wait = 18000
      $tail = (Get-Content $log -Tail 40 -ErrorAction SilentlyContinue) -join "`n"
      $m = [regex]::Match($tail, '(?i)(?:resets in|try again in)\s*((?:\d+\s*[hms]\s*)+)')
      if ($m.Success) {
        $secs = 0
        foreach ($part in [regex]::Matches($m.Groups[1].Value, '(\d+)\s*([hms])')) {
          $n = [int]$part.Groups[1].Value
          switch ($part.Groups[2].Value.ToLower()) { 'h' { $secs += $n * 3600 } 'm' { $secs += $n * 60 } 's' { $secs += $n } }
        }
        if ($secs -gt 0) { $wait = $secs + 120 }
      }
      Notify ("  $name het quota, cho {0} phut roi thu lai" -f [Math]::Ceiling($wait / 60))
      if (-not (Smart-Sleep $wait)) { return 'STOPPED' }
    } else {
      Notify "  $name loi ($res), cho 15 phut roi thu lai. Log: $log"
      if (-not (Smart-Sleep 900)) { return 'STOPPED' }
    }
  }
  return 'FAILED'
}

# ---------- TASKS.md & lo cong viec ----------

function Get-NextBatch([string]$stopTask = "") {
  $lines = (Read-Text "TASKS.md") -split "`r?`n"
  $currentPha = "Phan hien tai"
  $targetPha = ""
  $tasks = @()
  foreach ($line in $lines) {
    if ($line -match '^##\s+(.+)$') {
      if ($tasks.Count -gt 0) { break }
      $currentPha = $Matches[1].Trim()
      continue
    }
    if ($line -match '^\s*-\s\[ \]\s+(T\d+)') {
      $tid = $Matches[1]
      if (-not $targetPha) { $targetPha = $currentPha }
      if ($currentPha -ne $targetPha) { break }
      $tasks += $tid
      if ($stopTask -and $tid -eq $stopTask) { break }
    }
    elseif ($line -match '^\s*-\s\[~\]\s+(T\d+)') {
      if ($tasks.Count -gt 0) { break }
    }
  }
  if ($tasks.Count -eq 0) { return $null }
  $label = if ($tasks.Count -eq 1) { $tasks[0] } else { "$($tasks[0])..$($tasks[-1])" }
  return @{ Pha = $targetPha; Tasks = $tasks; Start = $tasks[0]; End = $tasks[-1]; Label = $label }
}

function Write-BatchPlan($batch) {
  $taskLines = ($batch.Tasks | ForEach-Object { "- $_" }) -join "`n"
  Write-Text "BATCH_PLAN.md" @"
# BATCH_PLAN - Lo cong viec theo Pha

- **Pha:** $($batch.Pha)
- **Pham vi task:** $($batch.Label)
- **Danh sach task bat buoc hoan thanh trong lo nay:**
$taskLines
"@
}

function Clear-BatchFiles {
  foreach ($f in @("HANDOFF.md", "QA_REPORT.md", "REVIEW.md", "BATCH_PLAN.md")) {
    if (Test-Path $f) { Remove-Item $f -Force -ErrorAction SilentlyContinue }
  }
}

function Start-Batch($batch) {
  # Lo moi khac lo dang do -> don file tam cu. Cung lo -> giu de chay tiep.
  $old = Read-Text "BATCH_PLAN.md"
  if ($old -and ($old -notmatch [regex]::Escape("**Pham vi task:** $($batch.Label)"))) {
    Notify "Don file tam cua lo cu truoc khi chay $($batch.Label)"
    Clear-BatchFiles
  }
  Write-BatchPlan $batch
}

function Get-MissingSpecs([string[]]$tasks) {
  return @($tasks | Where-Object { -not (Test-Path "docs\specs\$_.md") })
}

function Get-MissingTests([string[]]$tasks) {
  return @($tasks | Where-Object { -not (Get-ChildItem "frontend\tests" -Filter "$_*.test.mjs" -ErrorAction SilentlyContinue) })
}

function Get-ReviewVerdict([string]$log) {
  $raw = if (Test-Path $log) { [IO.File]::ReadAllText($log, [Text.Encoding]::UTF8) } else { "" }
  $m = [regex]::Matches($raw, 'VERDICT:\s*(PASS|FAIL)')
  if ($m.Count -eq 0) { return @{ Verdict = 'FAIL'; Text = "Reviewer khong dua ra VERDICT.`n`n$raw" } }
  return @{ Verdict = $m[$m.Count - 1].Groups[1].Value; Text = $raw }
}

function Mark-TasksDone([string[]]$tasks) {
  $text = Read-Text "TASKS.md"
  foreach ($t in $tasks) {
    $text = [regex]::Replace($text, "(?m)^(\s*-\s)\[ \](\s+$t\b)", '$1[x]$2')
  }
  Write-Text "TASKS.md" $text
}

# ---------- Chot lo: script tu lam, khong giao cho agent ----------

function Finalize-Batch($batch, [string]$stamp) {
  Mark-TasksDone $batch.Tasks

  $deployLine = "Khong deploy (-NoDeploy)."
  if (-not $NoDeploy) {
    $buildLog = "logs\$stamp-$($batch.Start)-$($batch.End)-build.txt"
    cmd.exe /c "npm --prefix frontend run build < NUL > `"$buildLog`" 2>&1"
    if ($LASTEXITCODE -ne 0) {
      Notify "Build that bai khi chot lo $($batch.Label), khong commit. Log: $buildLog"
      return $false
    }
    $deployLog = "logs\$stamp-$($batch.Start)-$($batch.End)-deploy.txt"
    cmd.exe /c "firebase hosting:channel:deploy demo-react --expires 30d < NUL > `"$deployLog`" 2>&1"
    $deployOut = Get-Content $deployLog -Raw -ErrorAction SilentlyContinue
    $url = [regex]::Match([string]$deployOut, 'https://[^\s]+--demo-react[^\s]*\.web\.app').Value
    if ($LASTEXITCODE -eq 0 -and $url) {
      $deployLine = "Deploy kenh preview ``demo-react`` thanh cong: $url/game3d"
    } else {
      $deployLine = "Deploy kenh preview THAT BAI, xem ``$deployLog``."
      Notify "Deploy loi o lo $($batch.Label) (van commit/push). Log: $deployLog"
    }
  }

  $handoff = (Read-Text "HANDOFF.md").Trim()
  $qa = (Read-Text "QA_REPORT.md").Trim()
  $entry = @"


## $(Get-Date -Format 'yyyy-MM-dd HH:mm') (UTC+7) - $($batch.Label) - $($batch.Pha) (autopilot 4 agent)

- **Quy trinh:** Architect (spec) -> QA viet test -> Builder ($Coder) -> QA kiem thu: PASS -> Reviewer: PASS.
- **Deploy:** $deployLine

### Builder (HANDOFF)
$handoff

### QA (QA_REPORT)
$qa
"@
  [IO.File]::AppendAllText((Join-Path $Root "LOG.md"), $entry, $Utf8NoBom)

  Clear-BatchFiles
  $before = (git rev-parse HEAD).Trim()
  git add -A 2>&1 | Out-Null
  git commit -m "feat: hoan thanh $($batch.Label) (autopilot 4 agent)" 2>&1 | Out-Null
  $after = (git rev-parse HEAD).Trim()
  if ($before -eq $after) {
    Notify "Commit KHONG duoc tao cho lo $($batch.Label). Dung de kiem tra."
    return $false
  }
  git push origin demo-react 2>&1 | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Notify "Push loi o lo $($batch.Label) (commit $after da tao o may)."
    return $false
  }
  Notify "XONG LO $($batch.Label) -> commit $($after.Substring(0,7)) da push. $deployLine"
  return $true
}

# ---------- Chong ngu Windows ----------
if (-not ([System.Management.Automation.PSTypeName]'PowerState').Type) {
  Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class PowerState {
  [DllImport("kernel32.dll")]
  public static extern uint SetThreadExecutionState(uint esFlags);
  public static void KeepAwake() { SetThreadExecutionState(0x80000001u); }
  public static void Restore() { SetThreadExecutionState(0x80000000u); }
}
"@
}
[PowerState]::KeepAwake()

try {
  foreach ($tool in @('claude', 'agy', 'git', 'npm')) {
    if (-not (Test-CommandExists $tool)) { Notify "Dung: khong tim thay lenh '$tool' trong PATH"; exit 1 }
  }
  if ($Coder -eq 'codex' -and -not (Test-CommandExists 'codex')) { Notify "Dung: khong tim thay lenh 'codex'"; exit 1 }
  if (-not $NoDeploy -and -not (Test-CommandExists 'firebase')) { Notify "Dung: khong tim thay lenh 'firebase' (hoac chay voi -NoDeploy)"; exit 1 }

  if ($StartAt) {
    $t = [datetime]::ParseExact($StartAt, 'HH:mm', $null)
    if ($t -lt (Get-Date)) { $t = $t.AddDays(1) }
    Notify "Cho den $($t.ToString('HH:mm')) de bat dau"
    if (-not (Smart-Sleep ([int]($t - (Get-Date)).TotalSeconds))) { Notify "Dung: thay file STOP"; exit 0 }
  }

  # Khoa: khong cho 2 autopilot chay cung luc (vd lich hen gio trung luc dang chay tay)
  $LockFile = Join-Path $Root "logs\autopilot.lock"
  if (Test-Path $LockFile) {
    $oldPid = (Get-Content $LockFile -ErrorAction SilentlyContinue | Select-Object -First 1)
    if ($oldPid -and (Get-Process -Id ([int]$oldPid) -ErrorAction SilentlyContinue)) {
      if (-not $WaitIfBusy) { Notify "Bo qua: autopilot khac dang chay (PID $oldPid)"; exit 0 }
      Notify "Autopilot khac dang chay (PID $oldPid): cho no xong roi moi bat dau"
      while (Get-Process -Id ([int]$oldPid) -ErrorAction SilentlyContinue) {
        if (-not (Smart-Sleep 60)) { Notify "Dung: thay file STOP"; exit 0 }
      }
      Notify "Autopilot truoc da xong, bat dau"
    }
  }
  Set-Content -Path $LockFile -Value $PID -Encoding ascii

  $Deadline = $null
  if ($EndAt) {
    $Deadline = [datetime]::ParseExact($EndAt, 'HH:mm', $null)
    if ($Deadline -lt (Get-Date)) { $Deadline = $Deadline.AddDays(1) }
    Notify "Se khong bat dau lo moi sau $($Deadline.ToString('dd/MM HH:mm'))"
  }

  git checkout demo-react 2>&1 | Out-Null
  git pull --ff-only 2>&1 | Out-Null

  # --- Buoc 0: Architect len ke hoach cho tinh nang moi ---
  if ($Feature) {
    $stamp = Get-Date -Format 'MMdd-HHmmss'
    $prompt = "Len ke hoach cho tinh nang moi sau day: $($Feature -replace '"', "'"). Chia thanh task trong TASKS.md va viet spec docs/specs/Txx.md cho tung task theo dung huong dan cua ban."
    $res = Run-Step "Architect len ke hoach" (Cmd-Architect $prompt) "logs\$stamp-architect-plan.txt"
    if ($res -ne 'OK') { Notify "Dung: Architect khong len duoc ke hoach ($res)"; exit 1 }
    Notify "Architect da cap nhat TASKS.md. Xem logs\$stamp-architect-plan.txt"
  }
  if ($PlanOnly) { Notify "PlanOnly: dung lai de nguoi dung duyet TASKS.md va docs/specs/"; exit 0 }

  $batchesDone = 0
  while ($batchesDone -lt $MaxBatches) {
    if (Test-Path STOP) { Notify "Dung: thay file STOP"; break }
    if ($Deadline -and (Get-Date) -ge $Deadline) { Notify "Het gio lam ($EndAt): dung truoc lo moi"; break }
    $batch = Get-NextBatch $StopAfter
    if (-not $batch) { Notify "Khong con task '- [ ]' nao san sang trong TASKS.md"; break }

    Start-Batch $batch
    $stamp = Get-Date -Format 'MMdd-HHmmss'
    $tag = "$($batch.Start)-$($batch.End)"
    Notify "Bat dau lo $($batch.Label) [$($batch.Pha)]"

    # --- Buoc 1: Architect viet spec con thieu ---
    $missing = Get-MissingSpecs $batch.Tasks
    if ($missing.Count -gt 0) {
      $prompt = "Doc BATCH_PLAN.md. Viet spec interface/schema docs/specs/Txx.md cho cac task con thieu spec: $($missing -join ', '). Bo sung dong Skill va Spec cho cac task do trong TASKS.md neu chua co."
      $res = Run-Step "Architect viet spec $($missing -join ',')" (Cmd-Architect $prompt) "logs\$stamp-$tag-architect.txt"
      if ($res -ne 'OK') { Notify "Dung: Architect loi o lo $($batch.Label) ($res)"; break }
    }

    # --- Buoc 2: QA viet test truoc (TDD) ---
    if ((Get-MissingTests $batch.Tasks).Count -gt 0) {
      $res = Run-Step "QA viet test" (Cmd-Agy 'qa-tester' 'MODE: WRITE-TESTS. Doc BATCH_PLAN.md va lam theo huong dan cua ban.' $AgyQaSettings $QaModel) "logs\$stamp-$tag-qa-tests.txt"
      if ($res -ne 'OK') { Notify "Dung: QA khong viet duoc test o lo $($batch.Label) ($res)"; break }
    }

    # --- Buoc 3-5: Builder -> QA verify -> Reviewer, toi da 1 + MaxFixRounds vong ---
    $passed = $false
    $stopAll = $false
    # Lo dang do (lan chay truoc da co QA_REPORT/REVIEW FAIL) -> Builder vao thang che do sua loi
    $resumeFix = ((First-Line "QA_REPORT.md") -eq 'FAIL') -or (Test-Path REVIEW.md)
    if ($resumeFix) { Notify "  Lo dang do: Builder sua theo QA_REPORT.md/REVIEW.md cu" }
    # Lo dang do da qua QA (bi ngat o Reviewer, vd het quota) -> vao thang Reviewer
    $skipToReview = (-not $resumeFix) -and ((First-Line "QA_REPORT.md") -eq 'PASS') -and (Test-Path HANDOFF.md)
    if ($skipToReview) { Notify "  Lo dang do: QA da PASS, chay lai Reviewer" }
    for ($round = 0; $round -le $MaxFixRounds; $round++) {
      $r = "r$round"
      if ($round -eq 0 -and $skipToReview) {
        $qaVerdict = 'PASS'
      } else {
      $bPrompt = if ($round -eq 0 -and -not $resumeFix) { "Doc BATCH_PLAN.md va lam tat ca task trong lo theo huong dan cua ban." } else { "QA_REPORT.md hoac REVIEW.md bao FAIL. Chi sua dut diem cac loi duoc neu cho lo trong BATCH_PLAN.md, roi ghi lai HANDOFF.md." }
      $res = Run-Step "Builder $r" (Cmd-Builder $bPrompt) "logs\$stamp-$tag-builder-$r.txt"
      if ($res -ne 'OK') { $stopAll = $true; Notify "Dung: Builder loi o lo $($batch.Label) ($res)"; break }
      if (Test-Path REVIEW.md) { Remove-Item REVIEW.md -Force }

      $res = Run-Step "QA kiem thu $r" (Cmd-Agy 'qa-tester' 'MODE: VERIFY. Doc BATCH_PLAN.md va HANDOFF.md va lam theo huong dan cua ban.' $AgyQaSettings $QaModel) "logs\$stamp-$tag-qa-verify-$r.txt"
      if ($res -ne 'OK') { $stopAll = $true; Notify "Dung: QA loi o lo $($batch.Label) ($res)"; break }
      $qaVerdict = First-Line "QA_REPORT.md"
      }

      $reviewLog = "logs\$stamp-$tag-review-$r.txt"
      $res = Run-Step "Reviewer $r" (Cmd-Agy 'reviewer' 'Ra soat thay doi chua commit cua lo trong BATCH_PLAN.md theo huong dan cua ban. Chi doc, khong sua file.' $AgyReviewSettings $ReviewModel) $reviewLog
      if ($res -ne 'OK') { $stopAll = $true; Notify "Dung: Reviewer loi o lo $($batch.Label) ($res)"; break }
      $review = Get-ReviewVerdict $reviewLog

      Notify "  Ket qua $($r): QA=$qaVerdict, Reviewer=$($review.Verdict)"
      if ($qaVerdict -eq 'PASS' -and $review.Verdict -eq 'PASS') { $passed = $true; break }
      Write-Text "REVIEW.md" ("$($review.Verdict)`n`n" + $review.Text)
    }
    if ($stopAll) { break }

    if (-not $passed) {
      Notify "Dung: lo $($batch.Label) van FAIL sau $MaxFixRounds vong sua. Code de nguyen tren may, xem QA_REPORT.md va REVIEW.md"
      break
    }

    # --- Buoc 6: chot lo (script) ---
    if (-not (Finalize-Batch $batch $stamp)) { break }
    $batchesDone++
    if ($StopAfter -and ($batch.Tasks -contains $StopAfter)) { Notify "Toi moc dung $StopAfter"; break }
    git pull --ff-only 2>&1 | Out-Null
  }

  Notify "Ket thuc phien tu dong. Da hoan thanh $batchesDone lo."
}
catch {
  Notify "Dung: orchestrator gap loi script: $($_.Exception.Message) (dong $($_.InvocationInfo.ScriptLineNumber))"
}
finally {
  [PowerState]::Restore()
  Cleanup-OrphanPreview
  $lf = Join-Path $Root "logs\autopilot.lock"
  if ((Test-Path $lf) -and ((Get-Content $lf -ErrorAction SilentlyContinue | Select-Object -First 1) -eq "$PID")) {
    Remove-Item $lf -Force -ErrorAction SilentlyContinue
  }
}
