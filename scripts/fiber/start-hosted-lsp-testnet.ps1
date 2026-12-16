$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$fiberHome = Join-Path $env:USERPROFILE "fiber-hosted-lsp-testnet"
$fnn = Join-Path $fiberHome "fnn.exe"
$configDir = Join-Path $fiberHome "config\testnet"
$configPath = Join-Path $configDir "config.yml"
$templatePath = Join-Path $repoRoot "docs\fiber\hosted-lsp-testnet.example.yml"
$privateKey = Join-Path $fiberHome "biscuit-private.key"
$ckbKeyDir = Join-Path $fiberHome "ckb"
$ckbKeyPath = Join-Path $ckbKeyDir "key"
$readToken = Join-Path $fiberHome "lsp-status.token"
$writeToken = Join-Path $fiberHome "lsp-operator.token"
$stdout = Join-Path $fiberHome "hosted-lsp.stdout.log"
$stderr = Join-Path $fiberHome "hosted-lsp.stderr.log"

foreach ($path in @($fnn, $templatePath, $privateKey, $writeToken)) {
  if (-not (Test-Path $path -PathType Leaf)) { throw "Required file is missing: $path" }
}
if (-not (Test-Path $configDir -PathType Container)) { throw "Fiber testnet config directory not found: $configDir" }

foreach ($port in @(8327, 8328, 8329)) {
  $listener = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
  if ($listener) { throw "Port $port is already in use. No process was stopped and no config was changed." }
}

if (Test-Path $configPath) {
  $backup = "$configPath.before-hosted-lsp-$(Get-Date -Format 'yyyyMMdd-HHmmss').bak"
  Copy-Item $configPath $backup
  Write-Host "Existing config backed up to: $backup"
}

$yaml = Get-Content $templatePath -Raw
$keyPathForYaml = $privateKey.Replace("\", "/")
$ckbKeyDirForYaml = $ckbKeyDir.Replace("\", "/")
$yaml = $yaml.Replace("C:/Users/Marykimuyu/fiber-hosted-lsp-testnet/biscuit-private.key", $keyPathForYaml)
$yaml = $yaml.Replace("C:/Users/Marykimuyu/fiber-hosted-lsp-testnet/ckb", $ckbKeyDirForYaml)
Set-Content -Path $configPath -Value $yaml -Encoding utf8
Write-Host "Installed Hosted LSP testnet config: $configPath"

# FNN requires its own CKB funding key at <data-dir>\ckb\key.
# This is separate from the Biscuit key used to authorize LSP RPC calls.
if (-not (Test-Path $ckbKeyPath -PathType Leaf)) {
  New-Item -ItemType Directory -Path $ckbKeyDir -Force | Out-Null
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $randomKeyBytes = New-Object byte[] 32
  try {
    $rng.GetBytes($randomKeyBytes)
    $ckbPrivateKey = [BitConverter]::ToString($randomKeyBytes).Replace("-", "").ToLowerInvariant()
    [System.IO.File]::WriteAllText($ckbKeyPath, $ckbPrivateKey, [System.Text.Encoding]::ASCII)
  } finally {
    [Array]::Clear($randomKeyBytes, 0, $randomKeyBytes.Length)
    $rng.Dispose()
    $ckbPrivateKey = $null
  }
  Write-Host "Created a fresh local CKB testnet funding key at: $ckbKeyPath"
  Write-Host "CKB key file exists: $(Test-Path $ckbKeyPath -PathType Leaf)"
  Write-Host "Keep the entire Fiber data folder and its encryption password backed up securely."
} else {
  $existingCkbKey = (Get-Content $ckbKeyPath -Raw).Trim()
  if ($existingCkbKey -notmatch "^[0-9a-fA-F]{64}$") {
    throw "The existing CKB key file is not a 32-byte hex key. It was not changed."
  }
  Write-Host "Using the existing local CKB wallet key."
}

if (-not (Test-Path $readToken)) {
  Push-Location $repoRoot
  try {
    & npm.cmd run fiber:biscuit:token -- $privateKey read $readToken
    if ($LASTEXITCODE -ne 0) { throw "Could not create the read-only LSP status token." }
  } finally {
    Pop-Location
  }
}

$token = (Get-Content $readToken -Raw).Trim()
if (-not $token) { throw "The LSP status token file is empty." }

if (Test-Path $stdout) { Remove-Item $stdout -Force }
if (Test-Path $stderr) { Remove-Item $stderr -Force }

$securePassword = Read-Host "Enter a strong Fiber CKB wallet encryption password and keep it safe" -AsSecureString
if ($securePassword.Length -lt 12) { throw "Use a password of at least 12 characters." }
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
$previousPassword = $env:FIBER_SECRET_KEY_PASSWORD
$previousLog = $env:RUST_LOG

try {
  $env:FIBER_SECRET_KEY_PASSWORD = $password
  $env:RUST_LOG = "info"
  Write-Host "Starting FNN with explicit data directory: $fiberHome"
  Write-Host "Starting FNN with explicit CKB key directory: $ckbKeyDir"
  $process = Start-Process -FilePath $fnn -ArgumentList @("-c", $configPath, "-d", $fiberHome, "--ckb-base-dir", $ckbKeyDir) -WorkingDirectory $fiberHome -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
} finally {
  $env:FIBER_SECRET_KEY_PASSWORD = $previousPassword
  $env:RUST_LOG = $previousLog
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  $password = $null
  $securePassword.Dispose()
}
Write-Host "Started Fiber v0.11 Hosted LSP process. PID: $($process.Id)"

$ready = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
  Start-Sleep -Seconds 2
  $process.Refresh()
  if ($process.HasExited) {
    Write-Host "Fiber exited. Recent stderr:"
    if (Test-Path $stderr) { Get-Content $stderr -Tail 40 }
    throw "Fiber did not stay running. Your previous v0.10.1 node was not touched."
  }
  try {
    $result = Invoke-RestMethod -Uri "http://127.0.0.1:8327" -Method Post -ContentType "application/json" -Headers @{ Authorization = "Bearer $token" } -Body '{"jsonrpc":"2.0","id":1,"method":"lsp_get_status","params":[]}' -TimeoutSec 4
    if ($result.error) { throw ($result.error | ConvertTo-Json -Compress) }
    if ($null -ne $result.result) {
      $result.result | ConvertTo-Json -Depth 10
      $ready = $true
      break
    }
  } catch {
    Start-Sleep -Seconds 1
  }
}

if (-not $ready) {
  Write-Host "Fiber process is running, but LSP status did not verify within 60 seconds."
  Write-Host "Recent stderr:"
  if (Test-Path $stderr) { Get-Content $stderr -Tail 40 }
  throw "Hosted LSP verification failed. Do not register tenants or fund channels yet."
}

Write-Host "Hosted LSP RPC status verified on http://127.0.0.1:8327."
Write-Host "Operator write token remains local at: $writeToken"
Write-Host "Status read token remains local at: $readToken"
Write-Host "Node logs: $stdout and $stderr"
