param(
  [Parameter(Mandatory=$true)][string]$Tag,
  [Parameter(Mandatory=$true)][string]$OutputDirectory
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$config = Get-Content -LiteralPath (Join-Path $root 'app.config.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($Tag -cnotmatch '^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$' -or $Tag -cne "v$($config.version)") {
  throw 'Release tag does not match the stable version in app.config.json.'
}
$destination = New-Item -Path $OutputDirectory -ItemType Directory
$stem = "htmlapps-large-print-tiler-$Tag"
$readable = Join-Path $destination.FullName "$stem.html"
$selfExtract = Join-Path $destination.FullName "$stem.self-extract.html"
$archive = Join-Path $destination.FullName "$stem.zip"
Copy-Item -LiteralPath (Join-Path $root 'dist/index.html') -Destination $readable
Copy-Item -LiteralPath (Join-Path $root 'dist/index.self-extract.html') -Destination $selfExtract
$staging = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString('N')))
try {
  $dist = New-Item -ItemType Directory -Path (Join-Path $staging.FullName 'dist')
  $imageDirectory = New-Item -ItemType Directory -Path (Join-Path $staging.FullName 'assets')
  foreach ($name in @('screenshot.png', 'screenshot-en.png')) {
    Copy-Item -LiteralPath (Join-Path (Join-Path $root 'assets') $name) -Destination $imageDirectory.FullName
  }
  foreach ($name in @('README.md', 'README.ja.md', 'APP_SPEC.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'app.config.json', 'dependencies.json')) {
    Copy-Item -LiteralPath (Join-Path $root $name) -Destination $staging.FullName
  }
  foreach ($name in @('index.html', 'index.self-extract.html', 'dependency-manifest.json', 'self-extract-manifest.json')) {
    Copy-Item -LiteralPath (Join-Path (Join-Path $root 'dist') $name) -Destination $dist.FullName
  }
  Compress-Archive -Path (Join-Path $staging.FullName '*') -DestinationPath $archive -CompressionLevel Optimal
} finally { Remove-Item -Recurse -Force -LiteralPath $staging.FullName }
$sha256 = [Security.Cryptography.SHA256]::Create()
try {
  $checksums = foreach ($file in @($readable, $selfExtract, $archive)) {
    $stream = [IO.File]::OpenRead($file)
    try {
      $hash = ([BitConverter]::ToString($sha256.ComputeHash($stream))).Replace('-', '').ToLowerInvariant()
      "$hash  $([IO.Path]::GetFileName($file))"
    } finally { $stream.Dispose() }
  }
  [IO.File]::WriteAllText((Join-Path $destination.FullName 'SHA256SUMS.txt'), ($checksums -join "`n") + "`n", [Text.Encoding]::ASCII)
} finally { $sha256.Dispose() }
