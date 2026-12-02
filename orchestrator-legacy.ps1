param(
  [string]$StartAt = "",
  [string]$StopAfter = "",
  [int]$MaxBatches = 20,
  [int]$StepTimeoutMin = 60,
  [int]$IdleTimeoutMin = 15,
  [string]$AgyFlags = "",
  [string]$NtfyTopic = "",
  [ValidateSet('claude', 'codex')]
  [string]$Coder = "claude"
)

$ErrorActionPreference = "Continue"
Set-Location "E:\Vietverse\Vietverse - demo"
New-Item -ItemType Directory -Force logs | Out-Null

$env:GIT_TERMINAL_PROMPT = "0"
$env:CI = "1"

$QuotaRegex = '(?i)(usage limit|rate limit|quota|limit reached|too many requests|try again (at|in|later)|429)'
$CoderBlockedUntil = Get-Date '2000-01-01'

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

function Resolve-AgyFlags([string]$userFlags) {
  if ($userFlags) { return $userFlags }
  # Quyen lenh chi ap dung cho phien chay nay (khong ghi vao cau hinh chung cua agy).
  $settingsFile = "E:\Vietverse\Vietverse - demo\agy-settings.json"
  if (Test-Path $settingsFile) { return "--settings `"$settingsFile`"" }
  try {
    $help = (cmd.exe /c "agy --help < NUL 2>&1") -join "`n"
    if ($help -match '--full-auto') { return '--full-auto' }
    if ($help -match '--auto-approve') { return '--auto-approve' }
    if ($help -match '--yes\b') { return '--yes' }
  } catch {}
  return ""
}

function Resolve-CodexCmd {
  $prompt = '"Doc prompts/codex.md va lam theo"'
  try {
    $execHelp = (cmd.exe /c "codex exec --help < NUL 2>&1") -join "`n"
    if ($execHelp -match '--full-auto') { return "codex exec --full-auto $prompt" }
    if ($execHelp -match '--sandbox') { return "codex exec --sandbox workspace-write $prompt" }

    $rootHelp = (cmd.exe /c "codex --help < NUL 2>&1") -join "`n"
    if ($rootHelp -match '--full-auto') { return "codex --full-auto exec $prompt" }
  } catch {}
  return "codex exec $prompt"
}

# Claude Code chay headless: tu sua file, chi duoc chay build va script kiem thu, cam git/deploy/cai goi.
function Resolve-ClaudeCmd {
  $null = (cmd.exe /c "where claude < NUL 2>&1")
  if ($LASTEXITCODE -ne 0) { return $null }
  $prompt = '"Doc prompts/claude.md va lam theo"'
  $allow = '"Bash(npm --prefix frontend run build)" "Bash(npm --prefix frontend run build*)" "Bash(node scripts/*)"'
  $deny = '"Bash(git *)" "Bash(firebase *)" "Bash(npm install*)" "Bash(npm --prefix frontend install*)"'
  return "claude -p $prompt --permission-mode acceptEdits --allowedTools $allow --disallowedTools $deny"
}

function Resolve-CoderCmd {
  if ($Coder -eq 'codex') { return Resolve-CodexCmd }
  return Resolve-ClaudeCmd
}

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
      if ($c.OwningProcess -gt 0) {
        taskkill /PID $c.OwningProcess /T /F 2>&1 | Out-Null
      }
    }
  } catch {}
}

function Run-Agent([string]$cmd, [string]$log) {
  $p = Start-Process -FilePath "cmd.exe" -ArgumentList @("/c", "$cmd < NUL > `"$log`" 2>&1") -PassThru -WindowStyle Hidden
  $null = $p.Handle

  $startTime = Get-Date
  $lastActivity = $startTime
  $lastSize = -1
  $killReason = ""

  while (-not $p.WaitForExit(5000)) {
    if (Test-Path STOP) {
      taskkill /PID $p.Id /T /F 2>&1 | Out-Null
      Cleanup-OrphanPreview
      return 'STOPPED'
    }

    $now = Get-Date
    if (Test-Path $log) {
      $item = Get-Item $log -ErrorAction SilentlyContinue
      if ($item -and $item.Length -ne $lastSize) {
        $lastSize = $item.Length
        $lastActivity = $now
      }
    }

    if (($now - $startTime).TotalMinutes -ge $StepTimeoutMin) {
      taskkill /PID $p.Id /T /F 2>&1 | Out-Null
      $killReason = 'TIMEOUT'
      break
    }

    if (($now - $lastActivity).TotalMinutes -ge $IdleTimeoutMin) {
      taskkill /PID $p.Id /T /F 2>&1 | Out-Null
      $killReason = 'IDLE_TIMEOUT'
      break
    }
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

function Get-NextBatch([string]$stopTask = "") {
  $lines = Get-Content TASKS.md -ErrorAction SilentlyContinue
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
  return @{
    Pha   = $targetPha
    Tasks = $tasks
    Start = $tasks[0]
    End   = $tasks[-1]
    Label = $label
  }
}

function Is-BatchDone([string[]]$tasks) {
  foreach ($t in $tasks) {
    $ok = [bool](Select-String -Path TASKS.md -Pattern "^\s*-\s\[x\]\s+$t\b" -Quiet)
    if (-not $ok) { return $false }
  }
  return $true
}

function Remove-TempFile([string]$filePath, [string]$commitMsg = "") {
  if (-not (Test-Path $filePath)) { return }
  $tracked = (git ls-files $filePath 2>$null)
  Remove-Item $filePath -Force -ErrorAction SilentlyContinue
  if ($tracked) {
    git rm -f $filePath 2>&1 | Out-Null
    if ($commitMsg -and (git status --porcelain)) {
      git commit -m $commitMsg 2>&1 | Out-Null
    }
  }
}

function Clean-StaleArtifacts([string[]]$batchTasks) {
  if (-not (Test-Path HANDOFF.md)) { return }
  $raw = Get-Content HANDOFF.md -Raw -ErrorAction SilentlyContinue
  if (-not $raw) {
    Remove-TempFile "HANDOFF.md" "chore: don HANDOFF.md rong"
    return
  }

  $m = [regex]::Match($raw, '\b(T\d+)\b')
  if ($m.Success) {
    $handoffTask = $m.Groups[1].Value
    $alreadyDone = [bool](Select-String -Path TASKS.md -Pattern "^\s*-\s\[x\]\s+$handoffTask\b" -Quiet)
    if ($alreadyDone -or ($batchTasks -notcontains $handoffTask)) {
      Notify "Don HANDOFF.md cu ($handoffTask) truoc khi chay lo $($batchTasks -join ', ')"
      Remove-TempFile "HANDOFF.md" "chore: don HANDOFF.md cu ($handoffTask)"
    }
  } else {
    Remove-TempFile "HANDOFF.md" "chore: don HANDOFF.md khong hop le"
  }
}

function Write-BatchPlan($batch) {
  $taskLines = ($batch.Tasks | ForEach-Object { "- $_" }) -join "`n"
  $content = @"
# BATCH_PLAN — Lo Cong Viec Theo Phan

- **Phan:** $($batch.Pha)
- **Pham vi task:** $($batch.Label)
- **Danh sach bat buoc hoan thanh trong lo nay:**
$taskLines
"@
  Set-Content -Path "BATCH_PLAN.md" -Value $content -Encoding UTF8
}

# --- Chống ngủ Windows (đã sửa lỗi UInt32) ---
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
  $AgyFlags = Resolve-AgyFlags $AgyFlags
  $CoderCmd = Resolve-CoderCmd
  if (-not $CoderCmd) {
    Notify "Dung: khong tim thay lenh '$Coder' trong PATH. Cai Claude Code CLI hoac chay voi -Coder codex"
    exit 1
  }
  Notify "Agent viet code: $Coder"

  if ($StartAt) {
    $t = [datetime]::ParseExact($StartAt, 'HH:mm', $null)
    if ($t -lt (Get-Date)) { $t = $t.AddDays(1) }
    Notify "Cho den $($t.ToString('HH:mm')) de bat dau chay du an"
    if (-not (Smart-Sleep ([int]($t - (Get-Date)).TotalSeconds))) {
      Notify "Dung: thay file STOP trong luc cho"
      exit 0
    }
  }

  git checkout demo-react 2>&1 | Out-Null

  $batchesDone = 0
  $fails = 0
  $lastBatchLabel = ''

  while ($batchesDone -lt $MaxBatches) {
    git pull --ff-only 2>&1 | Out-Null
    if (Test-Path STOP) { Notify "Dung: thay file STOP"; break }

    $batch = Get-NextBatch $StopAfter
    if (-not $batch) { Notify "Hoan tat toan bo cac Phan san sang trong TASKS.md!"; break }

    if ($batch.Label -ne $lastBatchLabel) {
      $fails = 0
      $lastBatchLabel = $batch.Label
    }

    Clean-StaleArtifacts $batch.Tasks
    Write-BatchPlan $batch

    Notify "Bat dau lo $($batch.Label) [$($batch.Pha)] (lan $($fails + 1))"
    $stamp = Get-Date -Format 'MMdd-HHmmss'

    # BƯỚC 1: AGENT VIẾT CODE (Claude mặc định, Codex nếu -Coder codex) CODE TRỌN GÓI CẢ LÔ
    $hasHandoff = Test-Path HANDOFF.md
    $failed = $hasHandoff -and ((Get-Content HANDOFF.md -Raw -ErrorAction SilentlyContinue) -match '(?m)^.*\bFAIL\b')
    $readyForReview = $hasHandoff -and -not $failed

    if (-not $readyForReview) {
      if (-not $failed) {
        Remove-TempFile "HANDOFF.md"
      }

      if ((Get-Date) -lt $CoderBlockedUntil) {
        $waitSec = [int]($CoderBlockedUntil - (Get-Date)).TotalSeconds
        if ($waitSec -gt 0) {
          Notify "$Coder tam het quota, cho $waitSec giay de hoi lai..."
          if (-not (Smart-Sleep $waitSec)) { Notify "Dung: thay file STOP"; break }
        }
        continue
      }

      $res = Run-Agent $CoderCmd "logs\$stamp-$($batch.Start)-$($batch.End)-$Coder.txt"
      if ($res -eq 'STOPPED') { Notify "Dung: thay file STOP"; break }
      if ($res -eq 'QUOTA') {
        $CoderBlockedUntil = (Get-Date).AddHours(5)
        Notify "$Coder het quota giua lo $($batch.Label), tam nghi 5h roi code tiep"
        continue
      }
      if ($res -ne 'OK') {
        $fails++
        Notify "$Coder loi ($res) o lo $($batch.Label). Cho 15 phut thu lai (lan $fails/3)"
        if ($fails -ge 3) { Notify "Dung: $Coder loi lien tuc o lo $($batch.Label)"; break }
        if (-not (Smart-Sleep 900)) { Notify "Dung: thay file STOP"; break }
        continue
      }
    } else {
      Notify "Da co HANDOFF.md cho lo $($batch.Label), chuyen thang sang Anti kiem tong quan"
    }

    # BƯỚC 2: ANTIGRAVITY KIỂM TỔNG QUAN CẢ PHẦN, BUILD, PLAYTEST, PUSH & DEPLOY
    $agyReviewCmd = ('agy -p "Doc prompts/agy.md va lam theo" ' + $AgyFlags).Trim()
    $res = Run-Agent $agyReviewCmd "logs\$stamp-$($batch.Start)-$($batch.End)-review.txt"
    if ($res -eq 'STOPPED') { Notify "Dung: thay file STOP"; break }
    if ($res -ne 'OK') {
      $fails++
      Notify "Anti kiem tra/deploy loi ($res) o lo $($batch.Label). Cho 15 phut thu lai (lan $fails/3)"
      if ($fails -ge 3) { Notify "Dung: Anti loi lien tuc o lo $($batch.Label)"; break }
      if (-not (Smart-Sleep 900)) { Notify "Dung: thay file STOP"; break }
      continue
    }

    if (Is-BatchDone $batch.Tasks) {
      $needCleanupPush = (Test-Path HANDOFF.md) -or (Test-Path BATCH_PLAN.md)
      Remove-TempFile "HANDOFF.md" "chore($($batch.Label)): don HANDOFF.md"
      Remove-TempFile "BATCH_PLAN.md" "chore($($batch.Label)): don BATCH_PLAN.md"
      if ($needCleanupPush) { git push origin demo-react 2>&1 | Out-Null }

      $batchesDone++
      $fails = 0
      $lastCommit = (git log -1 --pretty=%s)
      Notify "XONG LO $($batch.Label) [$($batch.Pha)] -> Da push & deploy ($lastCommit)"

      if ($StopAfter -and ($batch.Tasks -contains $StopAfter)) {
        Notify "Toi moc dung $StopAfter"
        break
      }
    } else {
      $fails++
      Notify "Lo $($batch.Label) chua dat sau khi Anti kiem tra (lan $fails/2)"
      if ($fails -ge 2) {
        Remove-TempFile "HANDOFF.md"
        Remove-TempFile "BATCH_PLAN.md"
        git stash push -u -m "failed-$($batch.Start)-$($batch.End)-$stamp" 2>&1 | Out-Null
        Notify "Dung: lo $($batch.Label) that bai 2 lan, code do da cat vao git stash"
        break
      }
    }
  }

  Notify "Ket thuc phien chay tu dong. Da hoan thanh $batchesDone lo cong viec."
}
finally {
  [PowerState]::Restore()
  Cleanup-OrphanPreview
}
