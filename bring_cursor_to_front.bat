@echo off
REM Wrapper script to run the PowerShell script
REM This allows hooks.json to call a .bat file which then runs PowerShell

powershell -ExecutionPolicy Bypass -File "%~dp0bring_cursor_to_front.ps1"

