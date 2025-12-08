# Brings Cursor app to the front when executed
# Windows PowerShell script

Add-Type @"
using System;
using System.Runtime.InteropServices;

public class WindowHelper {
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    
    [DllImport("user32.dll")]
    public static extern bool IsIconic(IntPtr hWnd);
}
"@

$process = Get-Process -Name "Cursor" -ErrorAction SilentlyContinue | Select-Object -First 1

if ($process -and $process.MainWindowHandle -ne [IntPtr]::Zero) {
    $hwnd = $process.MainWindowHandle
    
    # If window is minimized, restore it first
    if ([WindowHelper]::IsIconic($hwnd)) {
        [WindowHelper]::ShowWindow($hwnd, 9)  # SW_RESTORE
    }
    
    [WindowHelper]::SetForegroundWindow($hwnd)
}

