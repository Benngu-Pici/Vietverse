# ============================================================================
# Hen gio cho 4 agent tu chay bang Windows Task Scheduler (tai khoan hien tai, khong can admin).
#
#   .\schedule-autopilot.ps1 -At 22:00 -EndAt 06:00          # moi ngay 22h chay, 6h sang dung nhan lo moi
#   .\schedule-autopilot.ps1 -At 13:30 -Once                 # chi chay 1 lan hom nay/ngay mai luc 13:30
#   .\schedule-autopilot.ps1 -At 22:00 -NoDeploy -StopAfter T22
#   .\schedule-autopilot.ps1 -Status                         # xem lich + lan chay gan nhat
#   .\schedule-autopilot.ps1 -RunNow                         # chay ngay bay gio (an, chay nen)
#   .\schedule-autopilot.ps1 -Remove                         # xoa lich
#
# Dung giua chung: tao file STOP o thu muc du an (New-Item STOP). Xoa STOP truoc lan chay sau.
# Thong bao dien thoai: cai app ntfy, dang ky chu de "vv-k8f3q92xz".
# Luu y: may phai BAT (co the dang khoa man hinh). Lich co WakeToRun de danh thuc khi Sleep,
# nhung khong bat duoc may da tat han.
# ============================================================================
param(
  [string]$At = "",
  [string]$EndAt = "",
  [string]$StopAfter = "",
  [switch]$NoDeploy,
  [switch]$Once,
  [string]$NtfyTopic = "vv-k8f3q92xz",
  [switch]$Status,
  [switch]$RunNow,
  [switch]$Remove
)

$TaskName = "Vietverse Autopilot"
$Root = "E:\Vietverse\Vietverse - demo"

if ($Remove) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
  Write-Host "Da xoa lich '$TaskName'."
  exit 0
}

if ($Status) {
  $t = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
  if (-not $t) { Write-Host "Chua co lich."; exit 0 }
  $i = Get-ScheduledTaskInfo -TaskName $TaskName
  Write-Host "Trang thai : $($t.State)"
  Write-Host "Lan toi    : $($i.NextRunTime)"
  Write-Host "Lan truoc  : $($i.LastRunTime) (ma ket qua $($i.LastTaskResult))"
  Write-Host "Lenh       : $($t.Actions[0].Arguments)"
  if (Test-Path "$Root\logs\orchestrator.log") {
    Write-Host "`n--- 10 dong cuoi logs\orchestrator.log ---"
    Get-Content "$Root\logs\orchestrator.log" -Tail 10
  }
  exit 0
}

if ($RunNow) {
  Start-ScheduledTask -TaskName $TaskName
  Write-Host "Da chay '$TaskName'. Xem tien do: .\schedule-autopilot.ps1 -Status"
  exit 0
}

if (-not $At) { Write-Host "Can -At HH:mm (vd -At 22:00). Xem huong dan o dau file."; exit 1 }
$time = [datetime]::ParseExact($At, 'HH:mm', $null)
if ($Once -and $time -lt (Get-Date)) { $time = $time.AddDays(1) }

$orchArgs = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Minimized -File `"$Root\orchestrator.ps1`" -NtfyTopic `"$NtfyTopic`" -WaitIfBusy"
if ($EndAt)     { $orchArgs += " -EndAt $EndAt" }
if ($StopAfter) { $orchArgs += " -StopAfter $StopAfter" }
if ($NoDeploy)  { $orchArgs += " -NoDeploy" }

$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument $orchArgs -WorkingDirectory $Root
$trigger = if ($Once) { New-ScheduledTaskTrigger -Once -At $time } else { New-ScheduledTaskTrigger -Daily -At $time }
$settings = New-ScheduledTaskSettingsSet -WakeToRun -StartWhenAvailable -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 20)
# Interactive: chay trong phien dang nhap cua ban -> dung duoc dang nhap claude/agy/firebase san co
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings `
  -Principal $principal -Description "4 agent Vietverse tu lam TASKS.md (orchestrator.ps1)" -Force | Out-Null

$kind = if ($Once) { "mot lan luc $($time.ToString('dd/MM HH:mm'))" } else { "moi ngay luc $At" }
Write-Host "Da hen '$TaskName' chay $kind."
if ($EndAt) { Write-Host "Sau $EndAt se khong nhan lo moi (lo dang lam van lam cho xong)." }
Write-Host "Xem: .\schedule-autopilot.ps1 -Status   |   Dung: New-Item STOP   |   Xoa lich: .\schedule-autopilot.ps1 -Remove"
