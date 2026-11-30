#Requires -Version 5.1
$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Target = Join-Path $Root "docker\dify"
$RepoUrl = if ($env:DIFY_REPO_URL) { $env:DIFY_REPO_URL } else { "https://github.com/langgenius/dify.git" }
$Ref = if ($env:DIFY_GIT_REF) { $env:DIFY_GIT_REF } else { "main" }

New-Item -ItemType Directory -Force -Path (Join-Path $Root "docker") | Out-Null

function Invoke-DockerGit {
  param([string[]]$GitArgs)
  docker run --rm -v "${Root}/docker:/work" -w /work alpine/git:latest @GitArgs
  if ($LASTEXITCODE -ne 0) {
    throw "docker git failed: git $($GitArgs -join ' ')"
  }
}

if (Test-Path (Join-Path $Target ".git")) {
  Write-Host "Updating existing Dify checkout at $Target"
  Invoke-DockerGit @("-C", "dify", "fetch", "--depth", "1", "origin", $Ref)
  Invoke-DockerGit @("-C", "dify", "checkout", $Ref)
} else {
  Write-Host "Cloning Dify ($Ref) into $Target (via Docker, no local Git required)"
  if (Test-Path $Target) {
    Remove-Item -Recurse -Force $Target
  }
  Invoke-DockerGit @("clone", "--depth", "1", "--branch", $Ref, $RepoUrl, "dify")
}

$DockerDir = Join-Path $Target "docker"
$EnvFile = Join-Path $DockerDir ".env"
$EnvExample = Join-Path $DockerDir ".env.example"

if (-not (Test-Path $EnvFile)) {
  Copy-Item $EnvExample $EnvFile
  $bytes = New-Object byte[] 32
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $token = ($bytes | ForEach-Object { $_.ToString("x2") }) -join ""
  $content = Get-Content $EnvFile -Raw
  if ($content -match "DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN=") {
    $content = [regex]::Replace(
      $content,
      "(?m)^DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN=.*$",
      "DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN=$token"
    )
  } else {
    $content += "`nDIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN=$token`n"
  }
  Set-Content -Path $EnvFile -Value $content -NoNewline
  Write-Host "Generated DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN"
}

Write-Host ""
Write-Host "Dify docker files are ready."
Write-Host "Next:"
Write-Host "  1. cd docker\dify\docker"
Write-Host "  2. docker compose up -d"
Write-Host "  3. Open http://localhost/install"
Write-Host "  4. Add your LLM provider key in Dify Settings"
Write-Host "  5. Publish a Chatflow/Agent, copy the app API key into config\workflows.json"
Write-Host "  6. From repo root: docker compose up -d --build"
