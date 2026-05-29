Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Set-Location $PSScriptRoot

# OneDrive can reject uv's default hardlink mode.
$env:UV_LINK_MODE = "copy"

uv run uvicorn main:app --reload --host 127.0.0.1 --port 8000
