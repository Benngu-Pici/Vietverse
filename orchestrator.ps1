param(
  [string]$StartAt = "",
  [string]$StopAfter = "",
  [int]$MaxTasks = 50,
  [int]$StepTimeoutMin = 60,
  [string]$NtfyTopic = ""
)
Set-Location "E:\Vietverse\Vietverse - demo"
New-Item -ItemType Directory -Force logs | Out-Null
$AgyFlags = ""   # dien co tu duyet quyen cua agy neu can (xem agy --help)
$QuotaRegex = '(?i)(usage limit|rate limit|quota|limit reached|too many requests|try again (at|in|later))'
$CodexBlockedUntil = Get-Date '2000-01-01'

function Notify($msg) {
  Add-Content -Path logs\orchestrator.log -Value ("{0} {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg)
  Write-Host $msg
  if ($NtfyTopic) {
    try { Invoke-RestMethod -Method Post -Uri "https://ntfy.sh/$NtfyTopic" -Body ([Text.Encoding]::UTF8.GetBytes($msg)) | Out-Null } catch {}
  }
}

function Run-Agent($cmd, $log) {
  $p = Start-Process -FilePath cmd.exe -ArgumentList "/c $cmd > `"$log`" 2>&1" -PassThru -WindowStyle Hidden
  $null = $p.Handle
  if (-not $p.WaitForExit($StepTimeoutMin * 60000)) { taskkill /PID $p.Id /T /F | Out-Null; return 'TIMEOUT' }
  if ($p.ExitCode -ne 0) {
    $tail = (Get-Content $log -Tail 40 -ErrorAction SilentlyContinue) -join "`n"
    if ($tail -match $QuotaRegex) { return 'QUOTA' }
    return 'ERROR'
  }
  return 'OK'
}

function Next-Task {
  $m = Select-String -Path TASKS.md -Pattern '^\s*-\s\[ \]\s+(T\d+)' | Select-Object -First 1
  if ($m) { $m.Matches[0].Groups[1].Value }
}
function Is-Done($t) { [bool](Select-String -Path TASKS.md -Pattern "^\s*-\s\[x\]\s+$t\b" -Quiet) }

if ($StartAt) {
  $t = [datetime]::ParseExact($StartAt, 'HH:mm', $null)
  if ($t -lt (Get-Date)) { $t = $t.AddDays(1) }
  Notify "Cho den $($t.ToString('HH:mm')) de bat dau"
  Start-Sleep -Seconds ([int]($t - (Get-Date)).TotalSeconds)
}
git checkout demo-react 2>&1 | Out-Null

$done = 0; $fails = 0; $lastTask = ''
while ($done -lt $MaxTasks) {
  git pull --ff-only 2>&1 | Out-Null
  if (Test-Path STOP) { Notify "Dung: thay file STOP"; break }
  $task = Next-Task
  if (-not $task) { Notify "Het task trong TASKS.md"; break }
  if ($task -ne $lastTask) { $fails = 0; $lastTask = $task }
  Notify "Bat dau $task (lan $($fails + 1))"
  $stamp = Get-Date -Format 'MMdd-HHmmss'

  # Buoc 1: viet code (bo qua neu da co code dang cho duyet)
  $dirty = [bool](git status --porcelain)
  $failed = (Test-Path HANDOFF.md) -and ((Get-Content HANDOFF.md -Raw) -match 'FAIL')
  if (-not ($dirty -and -not $failed)) {
    $res = 'SKIP'
    if ((Get-Date) -ge $CodexBlockedUntil) {
      $res = Run-Agent 'codex exec --full-auto "Doc prompts/codex.md va lam theo"' "logs\$stamp-$task-codex.txt"
      if ($res -eq 'QUOTA') { $CodexBlockedUntil = (Get-Date).AddHours(5); Notify "Codex het quota, agy viet code thay" }
    }
    if ($res -ne 'OK') {
      $res = Run-Agent ('agy -p "Doc prompts/agy-code.md va lam theo" ' + $AgyFlags) "logs\$stamp-$task-agycode.txt"
      if ($res -ne 'OK') {
        $fails++; Notify "Agy viet code loi: $res. Cho 30 phut"
        if ($fails -ge 3) { Notify "Dung: loi lien tuc"; break }
        Start-Sleep -Seconds 1800; continue
      }
    }
  }

  # Buoc 2: agy duyet, build, commit, push
  $res = Run-Agent ('agy -p "Doc prompts/agy.md va lam theo" ' + $AgyFlags) "logs\$stamp-$task-review.txt"
  if ($res -ne 'OK') {
    $fails++; Notify "Agy duyet loi: $res. Cho 30 phut"
    if ($fails -ge 3) { Notify "Dung: loi lien tuc"; break }
    Start-Sleep -Seconds 1800; continue
  }

  if (Is-Done $task) {
    $done++; $fails = 0
    $unpushed = git log origin/demo-react..HEAD --oneline
    if ($unpushed) { Notify "XONG $task nhung CHUA push duoc, kiem tra git" } else { Notify "XONG $task va da push: $(git log -1 --pretty=%s)" }
    if ($StopAfter -and $task -eq $StopAfter) { Notify "Toi moc dung $StopAfter"; break }
  } else {
    $fails++
    Notify "$task chua dat (lan $fails)"
    if ($fails -ge 2) {
      git stash push -u -m "failed-$task-$stamp" 2>&1 | Out-Null
      Remove-Item HANDOFF.md -ErrorAction SilentlyContinue
      Notify "Dung: $task that bai 2 lan, code do cat vao git stash"
      break
    }
  }
}
Notify "Ket thuc. Da xong $done task."
