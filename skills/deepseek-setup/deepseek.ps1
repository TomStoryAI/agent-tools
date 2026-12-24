# Starts Claude Code with DeepSeek. Installed as ~/.claude/deepseek.ps1.
# Runs in its own process, so nothing here changes the terminal or the plain `claude` command.
# No param block, so every option reaches claude.
$ErrorActionPreference = 'Stop'
$keyFile = Join-Path $env:USERPROFILE '.claude\deepseek-key.xml'
if (-not (Test-Path $keyFile)) {
    $secure = Read-Host 'DeepSeek API key (stored encrypted for your Windows account)' -AsSecureString
    if ($secure.Length -eq 0) { throw 'No key entered.' }
    $secure | Export-Clixml $keyFile
}
# Leftovers of a surrounding Claude Code session, and the Anthropic key, which DeepSeek must not get.
Get-ChildItem env: |
    Where-Object Name -match '^(ANTHROPIC_|CLAUDECODE$|CLAUDE_PID$|CLAUDE_CODE_(SESSION|CHILD|MESSAGING|ENTRYPOINT|STARTER))' |
    ForEach-Object { Remove-Item "env:$($_.Name)" }
$model = 'deepseek-flash[1m]'
$env:ANTHROPIC_BASE_URL = 'https://api.deepseek.com/anthropic'
$env:ANTHROPIC_AUTH_TOKEN = (New-Object Management.Automation.PSCredential 'x', (Import-Clixml $keyFile)).GetNetworkCredential().Password
$env:ANTHROPIC_MODEL = $model
$env:ANTHROPIC_DEFAULT_OPUS_MODEL = $model
$env:ANTHROPIC_DEFAULT_SONNET_MODEL = $model
$env:ANTHROPIC_DEFAULT_HAIKU_MODEL = 'deepseek-flash'
$env:CLAUDE_CODE_SUBAGENT_MODEL = 'deepseek-flash'
$env:CLAUDE_CODE_EFFORT_LEVEL = 'max'
$env:CLAUDE_CODE_AUTO_COMPACT_WINDOW = '786432'
& claude --model $model @args
exit $LASTEXITCODE
