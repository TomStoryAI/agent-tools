# Behind the `deepseek` command (~/.local/bin/deepseek.cmd).
# No param block, so every option reaches claude.
& "$PSScriptRoot\switch.ps1" deepseek -ExtraArgs $args
exit $LASTEXITCODE
