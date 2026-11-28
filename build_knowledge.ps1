param(
  [string]$Wikis = "ruwiki,azwiki,enwiki",
  [int]$MaxPages = 0,
  [int]$ShardMiB = 32
)

$ErrorActionPreference = "Stop"
$script = Join-Path $PSScriptRoot "scripts/build_local_knowledge.py"

if (-not (Test-Path $script)) {
  throw "Не найден сборщик: $script"
}

$python = Get-Command py -ErrorAction SilentlyContinue
if ($python) {
  & py -3 $script --wiki $Wikis --max-pages $MaxPages --shard-mb $ShardMiB
} else {
  $python = Get-Command python -ErrorAction SilentlyContinue
  if (-not $python) {
    throw "Установи Python 3.10 или новее и повтори запуск."
  }
  & python $script --wiki $Wikis --max-pages $MaxPages --shard-mb $ShardMiB
}

if ($LASTEXITCODE -ne 0) {
  throw "Сборщик завершился с кодом $LASTEXITCODE."
}

Write-Host ""
Write-Host "Готово. Локальные файлы находятся в data/knowledge."
Write-Host "В приложении открой «База знаний» и импортируй нужные JSONL-фрагменты."
