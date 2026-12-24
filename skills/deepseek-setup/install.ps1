# Installs the `deepseek` command for PowerShell, Command Prompt and Git Bash, checks it,
# then deletes this skill folder.
$ErrorActionPreference = 'Stop'
$claudeHome = Join-Path $env:USERPROFILE '.claude'
$bin = Join-Path $env:USERPROFILE '.local\bin'
$keyFile = Join-Path $claudeHome 'deepseek-key.xml'

New-Item -ItemType Directory -Force $bin, $claudeHome | Out-Null
Copy-Item "$PSScriptRoot\deepseek.ps1" "$claudeHome\deepseek.ps1"
Copy-Item "$PSScriptRoot\deepseek.cmd" "$bin\deepseek.cmd"
Copy-Item "$PSScriptRoot\deepseek-gitbash" "$bin\deepseek"

$found = (Get-Command deepseek -ErrorAction SilentlyContinue).Source
if ($found -ne "$bin\deepseek.cmd") {
    Write-Host "Not finished: add $bin to your PATH, open a new terminal and run this again."
    exit 1
}

$hadKey = Test-Path $keyFile
Write-Host 'Checking that DeepSeek answers ...'
$answer = & "$bin\deepseek.cmd" -p 'Reply with exactly: OK' | Out-String
if ($LASTEXITCODE -ne 0 -or $answer -notmatch '(?m)^\W*OK\W*$') {
    # Ask again next time instead of keeping a key that may be wrong.
    if (-not $hadKey -and (Test-Path $keyFile)) { Remove-Item $keyFile }
    Write-Host $answer
    Write-Host "Not finished: DeepSeek did not answer. The skill stays, so you can run this again."
    Write-Host "To enter another key, delete $keyFile first."
    exit 1
}

# Delete only the installed skill, never a checkout or a linked folder.
$skill = Join-Path $claudeHome 'skills\deepseek-setup'
# Compare short paths: the same folder can be written as C:\Users\RUNNER~1 or C:\Users\runneradmin.
$fso = New-Object -ComObject Scripting.FileSystemObject
if ((Test-Path $skill) -and
    $fso.GetFolder($PSScriptRoot).ShortPath -eq $fso.GetFolder($skill).ShortPath -and
    -not ((Get-Item $skill).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    Set-Location $env:USERPROFILE
    Remove-Item $skill -Recurse -Force
    Write-Host 'The setup skill has deleted itself.'
}
Write-Host 'Done. Type "claude" for Claude or "deepseek" for DeepSeek.'
exit 0
