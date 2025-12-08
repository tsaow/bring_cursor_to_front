@echo off
REM Installation script for bring_cursor_to_front
REM Windows version

setlocal enabledelayedexpansion

echo.
echo === Installing bring_cursor_to_front ===
echo.

set "SCRIPT_DIR=%~dp0"
set "CURSOR_DIR=%USERPROFILE%\.cursor"
set "SCRIPTS_DIR=%CURSOR_DIR%\scripts"
set "HOOKS_FILE=%CURSOR_DIR%\hooks.json"

echo Detected: Windows
echo.

REM Create scripts directory if it doesn't exist
if not exist "%SCRIPTS_DIR%" (
    mkdir "%SCRIPTS_DIR%"
)

REM Copy the scripts
copy /Y "%SCRIPT_DIR%bring_cursor_to_front.ps1" "%SCRIPTS_DIR%\" >nul
copy /Y "%SCRIPT_DIR%bring_cursor_to_front.bat" "%SCRIPTS_DIR%\" >nul

echo [OK] Scripts installed to: %SCRIPTS_DIR%

REM Handle hooks.json
if exist "%HOOKS_FILE%" (
    echo.
    echo [!] hooks.json already exists at: %HOOKS_FILE%
    echo.
    echo Please manually add the following to your existing hooks.json:
    echo.
    echo   "stop": [
    echo     {
    echo       "command": "%SCRIPTS_DIR:\=/%/bring_cursor_to_front.bat"
    echo     }
    echo   ]
    echo.
) else (
    REM Create hooks.json with Windows path
    echo { > "%HOOKS_FILE%"
    echo   "version": 1, >> "%HOOKS_FILE%"
    echo   "hooks": { >> "%HOOKS_FILE%"
    echo     "stop": [ >> "%HOOKS_FILE%"
    echo       { >> "%HOOKS_FILE%"
    echo         "command": "%SCRIPTS_DIR:\=\\%\\bring_cursor_to_front.bat" >> "%HOOKS_FILE%"
    echo       } >> "%HOOKS_FILE%"
    echo     ] >> "%HOOKS_FILE%"
    echo   } >> "%HOOKS_FILE%"
    echo } >> "%HOOKS_FILE%"
    echo [OK] hooks.json installed to: %HOOKS_FILE%
)

echo.
echo === Installation complete! ===
echo.
echo Restart Cursor for changes to take effect.
echo Cursor will now come to the front when the AI finishes responding.
echo.
pause

