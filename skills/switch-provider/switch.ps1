# Starts Claude Code against Anthropic ("claude") or DeepSeek ("deepseek").
# Variables are set for the started process only, never for the Windows user,
# so a plain `claude` in any other terminal is unaffected.
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0)]
    [ValidateSet('claude', 'deepseek')]
    [string]$Provider,
    [string]$SessionId,                      # conversation to copy into the new session
    [string]$Model = 'deepseek-flash[1m]',   # DeepSeek main model
    [string[]]$ExtraArgs = @(),              # passed on to claude, e.g. --continue
    [switch]$NewWindow,                     # open a new terminal window
    [switch]$ResetKey                        # ask for the DeepSeek key again
)

$ErrorActionPreference = 'Stop'
$claudeHome = Join-Path $env:USERPROFILE '.claude'
$keyFile = Join-Path $claudeHome 'deepseek-key.xml'

if ($SessionId -and $SessionId -notmatch '^[0-9a-fA-F-]{36}$') { throw "Invalid session id: $SessionId" }

if ($NewWindow) {
    # A conversation can only be resumed from the folder it was started in.
    $dir = (Get-Location).ProviderPath
    if ($SessionId) {
        $log = Get-ChildItem (Join-Path $claudeHome "projects\*\$SessionId.jsonl") | Select-Object -First 1
        if (-not $log) { throw "No saved conversation found for session $SessionId" }
        foreach ($line in [IO.File]::ReadLines($log.FullName)) {
            if ($line -match '"cwd":("(?:[^"\\]|\\.)*")') {
                $dir = ConvertFrom-Json $Matches[1]
                break
            }
        }
    }
    $argList = @('-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"", $Provider, '-Model', "`"$Model`"")
    if ($SessionId) { $argList += @('-SessionId', $SessionId) }
    if ($ResetKey) { $argList += '-ResetKey' }
    Start-Process powershell.exe -ArgumentList $argList -WorkingDirectory $dir
    Write-Output "Opened a new window for $Provider in $dir"
    return
}

$providerVars = @(
    'ANTHROPIC_BASE_URL', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_MODEL',
    'ANTHROPIC_DEFAULT_OPUS_MODEL', 'ANTHROPIC_DEFAULT_SONNET_MODEL', 'ANTHROPIC_DEFAULT_HAIKU_MODEL',
    'CLAUDE_CODE_SUBAGENT_MODEL', 'CLAUDE_CODE_EFFORT_LEVEL', 'CLAUDE_CODE_AUTO_COMPACT_WINDOW'
)
# Set by a running Claude Code session; a new top-level session must not inherit them.
$sessionVars = @(
    'CLAUDECODE', 'CLAUDE_PID', 'CLAUDE_CODE_CHILD_NOTES_DIR', 'CLAUDE_CODE_CHILD_SESSION',
    'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_MESSAGING_SOCKET', 'CLAUDE_CODE_MESSAGING_TOKEN',
    'CLAUDE_CODE_SESSION_ATTENDED', 'CLAUDE_CODE_SESSION_ID', 'CLAUDE_CODE_STARTER_READS_FOLDER_SETTINGS'
)

$newVars = @{}
$claudeArgs = @()
$clear = $providerVars + $sessionVars

if ($Provider -eq 'deepseek') {
    if ($ResetKey -or -not (Test-Path $keyFile)) {
        $secure = Read-Host 'DeepSeek API key (stored encrypted for your Windows account)' -AsSecureString
        if ($secure.Length -eq 0) { throw 'No key entered.' }
        $secure | Export-Clixml $keyFile
    }
    $key = (New-Object Management.Automation.PSCredential 'x', (Import-Clixml $keyFile)).GetNetworkCredential().Password
    $small = 'deepseek-flash'
    $newVars = @{
        ANTHROPIC_BASE_URL              = 'https://api.deepseek.com/anthropic'
        ANTHROPIC_AUTH_TOKEN            = $key
        ANTHROPIC_MODEL                 = $Model
        ANTHROPIC_DEFAULT_OPUS_MODEL    = $Model
        ANTHROPIC_DEFAULT_SONNET_MODEL  = $Model
        ANTHROPIC_DEFAULT_HAIKU_MODEL   = $small
        CLAUDE_CODE_SUBAGENT_MODEL      = $small
        CLAUDE_CODE_EFFORT_LEVEL        = 'max'
        CLAUDE_CODE_AUTO_COMPACT_WINDOW = '786432'
    }
    # An Anthropic key must never be sent to DeepSeek.
    $clear += 'ANTHROPIC_API_KEY'
    $claudeArgs += @('--model', $Model)
}
elseif ($SessionId) {
    # A resumed DeepSeek conversation may remember a DeepSeek model name.
    $claudeModel = 'opus'
    $settingsFile = Join-Path $claudeHome 'settings.json'
    if (Test-Path $settingsFile) {
        $saved = (Get-Content $settingsFile -Raw | ConvertFrom-Json).model
        if ($saved -and $saved -notlike 'deepseek*') { $claudeModel = $saved }
    }
    $claudeArgs += @('--model', $claudeModel)
}
# Fork, so the old window and the new one never write to the same conversation.
if ($SessionId) { $claudeArgs += @('--resume', $SessionId, '--fork-session') }
$claudeArgs += $ExtraArgs

$before = @{}
foreach ($name in $clear) { $before[$name] = [Environment]::GetEnvironmentVariable($name) }
try {
    foreach ($name in $clear) { [Environment]::SetEnvironmentVariable($name, $null) }
    foreach ($name in $newVars.Keys) { [Environment]::SetEnvironmentVariable($name, $newVars[$name]) }
    Write-Host "Starting Claude Code with provider: $Provider"
    & claude @claudeArgs
}
finally {
    foreach ($name in $clear) { [Environment]::SetEnvironmentVariable($name, $before[$name]) }
}
