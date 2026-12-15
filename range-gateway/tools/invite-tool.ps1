# 招待コードの作成・一覧・無効化（「招待コード.cmd」から起動されます）
$ErrorActionPreference = 'Continue'   # docker writes notices to stderr; check exit codes instead
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$OutputEncoding = [Text.Encoding]::UTF8
Set-Location (Split-Path -Parent $PSScriptRoot)   # range-gateway フォルダ

function Invoke-Invites([string[]]$InviteArgs) {
  $out = & docker compose exec -T gateway node src/invites.mjs @InviteArgs 2>&1 | ForEach-Object { "$_" }
  return @{ ok = ($LASTEXITCODE -eq 0); text = ($out -join "`n") }
}

function Read-Number([string]$Prompt, [int]$Default, [int]$Max) {
  while ($true) {
    $v = Read-Host "$Prompt（Enter で $Default）"
    if ([string]::IsNullOrWhiteSpace($v)) { return $Default }
    $n = 0
    if ([int]::TryParse($v.Trim(), [ref]$n) -and $n -ge 1 -and $n -le $Max) { return $n }
    Write-Host "  1〜$Max の数字を入力してください" -ForegroundColor Yellow
  }
}

# 事前確認：Docker と中継サーバーが動いているか
& docker info *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host 'Docker が起動していません。Docker Desktop を起動してから、もう一度開いてください。' -ForegroundColor Red
  exit 1
}
$running = & docker compose ps --status running --services 2>$null
if (-not ($running -contains 'gateway')) {
  Write-Host '中継サーバーが動いていません。range-gateway フォルダで次を実行してから、もう一度開いてください：' -ForegroundColor Red
  Write-Host '  docker compose -f docker-compose.yml -f docker-compose.tunnel.yml up -d'
  exit 1
}

while ($true) {
  Write-Host ''
  Write-Host '==== 招待コード ====' -ForegroundColor Cyan
  Write-Host '  1. 招待コードを作る'
  Write-Host '  2. 一覧を見る'
  Write-Host '  3. 招待コードを無効にする'
  Write-Host '  0. 終了'
  $choice = Read-Host '番号を入力'

  switch ($choice.Trim()) {
    '1' {
      $max = Read-Number '使える演習の数' 10 1000
      $hours = Read-Number '有効期限（時間）' 48 720
      $note = (Read-Host 'メモ（例：3年A組。空欄でも可）').Trim() -replace '"', ''
      $createArgs = @('create', '--max-exercises', "$max", '--hours', "$hours")
      if ($note) { $createArgs += @('--note', $note) }
      $r = Invoke-Invites $createArgs
      if (-not $r.ok) { Write-Host $r.text -ForegroundColor Red; break }
      $code = [regex]::Match($r.text, '[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}').Value
      Write-Host ''
      Write-Host "  招待コード:  $code" -ForegroundColor Green
      ($r.text -split "`n" | Select-Object -Skip 1) | ForEach-Object { Write-Host $_ }
      if ($code) {
        try { Set-Clipboard -Value $code; Write-Host '  （クリップボードにコピーしました）' -ForegroundColor DarkGray } catch {}
      }
    }
    '2' {
      $r = Invoke-Invites @('list')
      Write-Host ''
      if ($r.text.Trim()) { Write-Host $r.text } else { Write-Host '  招待コードはまだありません' }
    }
    '3' {
      $r = Invoke-Invites @('list')
      Write-Host ''
      Write-Host $r.text
      $id = (Read-Host '無効にするコードの ID（左端の8文字。空欄で戻る）').Trim().ToLower()
      if (-not $id) { break }
      if ($id -notmatch '^[0-9a-f]{8}$') { Write-Host '  ID は 8 文字の英数字です（例：5a98b407）' -ForegroundColor Yellow; break }
      $ok = Read-Host "  $id を無効にします。よろしいですか？ (y/n)"
      if ($ok.Trim().ToLower() -ne 'y') { Write-Host '  取りやめました'; break }
      $r = Invoke-Invites @('revoke', $id)
      Write-Host $r.text -ForegroundColor ($(if ($r.ok) { 'Green' } else { 'Red' }))
    }
    '0' { exit 0 }
    default { Write-Host '  0〜3 の番号を入力してください' -ForegroundColor Yellow }
  }
}
