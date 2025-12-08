@echo off
REM Uninstallation script for bring_cursor_to_front
REM Windows version

echo.
echo === Uninstalling bring_cursor_to_front ===
echo.

set "CURSOR_DIR=%USERPROFILE%\.cursor"
set "SCRIPTS_DIR=%CURSOR_DIR%\scripts"
set "HOOKS_FILE=%CURSOR_DIR%\hooks.json"

REM Remove the scripts
if exist "%SCRIPTS_DIR%\bring_cursor_to_front.ps1" (
    del "%SCRIPTS_DIR%\bring_cursor_to_front.ps1"
    echo [OK] Removed: %SCRIPTS_DIR%\bring_cursor_to_front.ps1
) else (
    echo [i] Script not found: %SCRIPTS_DIR%\bring_cursor_to_front.ps1
)

if exist "%SCRIPTS_DIR%\bring_cursor_to_front.bat" (
    del "%SCRIPTS_DIR%\bring_cursor_to_front.bat"
    echo [OK] Removed: %SCRIPTS_DIR%\bring_cursor_to_front.bat
) else (
    echo [i] Script not found: %SCRIPTS_DIR%\bring_cursor_to_front.bat
)

echo.
echo [!] Note: You may want to manually edit or remove %HOOKS_FILE%
echo     to remove the 'stop' hook configuration.
echo.
echo === Uninstallation complete! ===
echo Restart Cursor for changes to take effect.
echo.
pause

