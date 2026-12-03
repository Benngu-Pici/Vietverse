# ============================================================================
# Chay TAY tung agent (khong qua orchestrator).
#
#   .\agent.ps1 architect                      -> mo phien chat voi Architect
#   .\agent.ps1 architect "Len ke hoach cho T19"   -> chay 1 lenh roi thoat (ghi log)
#   .\agent.ps1 builder "Lam T19 theo docs/specs/T19.md"
#   .\agent.ps1 qa "MODE: WRITE-TESTS T19"
#   .\agent.ps1 qa "MODE: VERIFY T19"
#   .\agent.ps1 reviewer "Review thay doi cua T19"
#
# Cung quyen han nhu khi chay tu dong: khong agent nao duoc git commit/push hay deploy.
# Commit/push/deploy ban tu lam, hoac de orchestrator.ps1 lam.
# ============================================================================
param(
  [Parameter(Mandatory = $true, Position = 0)]
  [ValidateSet('architect', 'builder', 'qa', 'reviewer')]
  [string]$Agent,
  [Parameter(Position = 1)]
  [string]$Prompt = "",
  [string]$Model = ""
)

$Root = "E:\Vietverse\Vietverse - demo"
Set-Location $Root
New-Item -ItemType Directory -Force logs | Out-Null

$deny = @('Bash(git *)', 'Bash(git:*)', 'Bash(firebase *)', 'Bash(firebase:*)',
          'Bash(npm install*)', 'Bash(npm i *)', 'Bash(npm --prefix frontend install*)')
$allowArchitect = @('Bash(graphify *)', 'Bash(graphify:*)')
$allowBuilder = $allowArchitect + @('Bash(npm --prefix frontend run build)', 'Bash(npm --prefix frontend run build:*)',
                                    'Bash(node --test:*)', 'Bash(node --test *)', 'Bash(node scripts/*)', 'Bash(node scripts:*)')

$exe = ""
$args2 = @()
switch ($Agent) {
  'architect' { $exe = 'claude'; $args2 = @('--agent', 'architect', '--permission-mode', 'acceptEdits', '--allowedTools') + $allowArchitect + @('--disallowedTools') + $deny }
  'builder'   { $exe = 'claude'; $args2 = @('--agent', 'builder', '--permission-mode', 'acceptEdits', '--allowedTools') + $allowBuilder + @('--disallowedTools') + $deny }
  'qa'        { $m = if ($Model) { $Model } else { 'gemini-pro-orchestrator-neon' }; $exe = 'agy'; $args2 = @('--agent', 'qa-tester', '--model', $m, '--settings', (Join-Path $Root 'agy-settings.json')) }
  'reviewer'  { $m = if ($Model) { $Model } else { 'gemini-4-hydrogen-high' }; $exe = 'agy'; $args2 = @('--agent', 'reviewer', '--model', $m, '--settings', (Join-Path $Root 'agy-settings-review.json')) }
}
if ($Model -and $exe -eq 'claude') { $args2 += @('--model', $Model) }

if (-not $Prompt) {
  Write-Host "Mo phien chat voi $Agent ($exe). Go /exit hoac Ctrl+C de thoat." -ForegroundColor Cyan
  & $exe @args2
  exit $LASTEXITCODE
}

$log = "logs\{0}-manual-{1}.txt" -f (Get-Date -Format 'MMdd-HHmmss'), $Agent
Write-Host "Chay $Agent mot lan, log: $log" -ForegroundColor Cyan
& $exe -p $Prompt @args2 2>&1 | Tee-Object -FilePath $log
exit $LASTEXITCODE
