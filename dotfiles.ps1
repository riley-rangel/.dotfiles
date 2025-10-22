# PowerShell wrapper script for dotfiles CLI
param([Parameter(ValueFromRemainingArguments)] $args)

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir

# Run the CLI via tsx
& npx --yes tsx src/index.ts @args
