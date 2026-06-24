<#
.SYNOPSIS
  Install the apigee-proxy-builder skill for Claude Code and/or Codex.

.EXAMPLE
  ./skill/install.ps1            # both Claude and Codex (user-level)
  ./skill/install.ps1 claude     # Claude Code only
  ./skill/install.ps1 codex      # Codex only
#>
param(
  [ValidateSet('all', 'claude', 'codex')]
  [string]$Target = 'all'
)

$ErrorActionPreference = 'Stop'
$RepoRoot = Split-Path -Parent $PSScriptRoot

function Install-Claude {
  $dest = Join-Path $HOME '.claude\skills\apigee-proxy-builder'
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  Copy-Item (Join-Path $RepoRoot '.claude\skills\apigee-proxy-builder\SKILL.md') (Join-Path $dest 'SKILL.md') -Force
  Write-Host "OK  Claude skill installed -> $dest\SKILL.md"
}

function Install-Codex {
  $dest = Join-Path $HOME '.codex\prompts'
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  Copy-Item (Join-Path $RepoRoot '.codex\prompts\apigee-proxy-builder.md') (Join-Path $dest 'apigee-proxy-builder.md') -Force
  Write-Host "OK  Codex prompt installed -> $dest\apigee-proxy-builder.md"
}

switch ($Target) {
  'claude' { Install-Claude }
  'codex'  { Install-Codex }
  'all'    { Install-Claude; Install-Codex }
}

Write-Host ''
Write-Host 'Tip: point the skill at this kit so the validator/schemas are found:'
Write-Host "  setx APIGEE_SCHEMAS `"$RepoRoot`""
Write-Host '(open a new terminal afterwards so the variable takes effect).'
