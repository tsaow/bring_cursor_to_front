import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const HOOKS_FILE = 'hooks.json';
const SCRIPTS_DIR = 'scripts';
const SCRIPT_NAME_SH = 'bring_cursor_to_front.sh';
const SCRIPT_NAME_PS1 = 'bring_cursor_to_front.ps1';
const SCRIPT_NAME_BAT = 'bring_cursor_to_front.bat';

let statusBarItem: vscode.StatusBarItem;

// Platform-specific scripts embedded in the extension
const SCRIPT_SH = `#!/bin/bash
# Brings Cursor app to the front when executed
# Cross-platform: macOS, Linux, and WSL

# Check if running in WSL
is_wsl() {
    if grep -qiE "(microsoft|wsl)" /proc/version 2>/dev/null; then
        return 0
    fi
    return 1
}

bring_to_front_windows() {
    # Use PowerShell to bring Cursor to front on Windows/WSL
    powershell.exe -NoProfile -Command '
        Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool IsIconic(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]
    public static extern bool BringWindowToTop(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, IntPtr ProcessId);
    [DllImport("kernel32.dll")]
    public static extern uint GetCurrentThreadId();
}
"@
        $procs = Get-Process -Name "Cursor" -ErrorAction SilentlyContinue
        foreach ($p in $procs) {
            if ($p.MainWindowHandle -ne [IntPtr]::Zero) {
                $hwnd = $p.MainWindowHandle
                $fgThread = [Win32]::GetWindowThreadProcessId([Win32]::GetForegroundWindow(), [IntPtr]::Zero)
                $curThread = [Win32]::GetCurrentThreadId()
                [Win32]::AttachThreadInput($fgThread, $curThread, $true)
                if ([Win32]::IsIconic($hwnd)) { [Win32]::ShowWindow($hwnd, 9) }
                [Win32]::BringWindowToTop($hwnd)
                [Win32]::SetForegroundWindow($hwnd)
                [Win32]::AttachThreadInput($fgThread, $curThread, $false)
                break
            }
        }
    ' 2>/dev/null
}

case "$(uname -s)" in
    Darwin)
        # macOS - use AppleScript
        osascript -e 'tell application "Cursor" to activate'
        ;;
    Linux)
        if is_wsl; then
            # WSL - use PowerShell to control Windows
            bring_to_front_windows
        elif command -v wmctrl &> /dev/null; then
            wmctrl -a "Cursor"
        elif command -v xdotool &> /dev/null; then
            xdotool search --name "Cursor" windowactivate
        else
            echo "Error: Neither wmctrl nor xdotool found. Please install one:"
            echo "  Ubuntu/Debian: sudo apt install wmctrl"
            exit 1
        fi
        ;;
    CYGWIN*|MINGW*|MSYS*)
        # Git Bash or Cygwin on Windows
        bring_to_front_windows
        ;;
    *)
        echo "Unsupported OS: $(uname -s)"
        exit 1
        ;;
esac
`;

const SCRIPT_PS1 = `# Brings Cursor app to the front when executed
# Windows PowerShell script - uses thread input attachment for reliable focus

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
    
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();
    
    [DllImport("user32.dll")]
    public static extern bool BringWindowToTop(IntPtr hWnd);
    
    [DllImport("user32.dll")]
    public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
    
    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, IntPtr ProcessId);
    
    [DllImport("kernel32.dll")]
    public static extern uint GetCurrentThreadId();
    
    [DllImport("user32.dll")]
    public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
}
"@

# Find Cursor process with a valid window handle
$procs = Get-Process -Name "Cursor" -ErrorAction SilentlyContinue
foreach ($process in $procs) {
    if ($process.MainWindowHandle -ne [IntPtr]::Zero) {
        $hwnd = $process.MainWindowHandle
        
        # Get foreground window thread and current thread
        $foregroundThread = [WindowHelper]::GetWindowThreadProcessId([WindowHelper]::GetForegroundWindow(), [IntPtr]::Zero)
        $currentThread = [WindowHelper]::GetCurrentThreadId()
        
        # Attach to foreground thread to gain focus permission
        [WindowHelper]::AttachThreadInput($foregroundThread, $currentThread, $true) | Out-Null
        
        # If window is minimized, restore it
        if ([WindowHelper]::IsIconic($hwnd)) {
            [WindowHelper]::ShowWindow($hwnd, 9) | Out-Null  # SW_RESTORE
        }
        
        # Bring window to front using multiple methods for reliability
        [WindowHelper]::BringWindowToTop($hwnd) | Out-Null
        [WindowHelper]::SetForegroundWindow($hwnd) | Out-Null
        [WindowHelper]::ShowWindowAsync($hwnd, 5) | Out-Null  # SW_SHOW
        
        # Detach from foreground thread
        [WindowHelper]::AttachThreadInput($foregroundThread, $currentThread, $false) | Out-Null
        
        break
    }
}
`;

const SCRIPT_BAT = `@echo off
powershell -ExecutionPolicy Bypass -File "%~dp0bring_cursor_to_front.ps1"
`;

interface HooksConfig {
    version: number;
    hooks: {
        stop?: Array<{ command: string }>;
        start?: Array<{ command: string }>;
        [key: string]: unknown;
    };
}

function getCursorDir(): string {
    return path.join(os.homedir(), '.cursor');
}

function getScriptsDir(): string {
    return path.join(getCursorDir(), SCRIPTS_DIR);
}

function getHooksFilePath(): string {
    return path.join(getCursorDir(), HOOKS_FILE);
}

function getScriptCommand(): string {
    if (process.platform === 'win32') {
        const scriptsDir = getScriptsDir();
        return path.join(scriptsDir, SCRIPT_NAME_BAT);
    } else {
        return `~/.cursor/${SCRIPTS_DIR}/${SCRIPT_NAME_SH}`;
    }
}

function readHooksConfig(): HooksConfig | null {
    const hooksPath = getHooksFilePath();
    if (!fs.existsSync(hooksPath)) {
        return null;
    }
    try {
        const content = fs.readFileSync(hooksPath, 'utf-8');
        return JSON.parse(content);
    } catch {
        return null;
    }
}

function writeHooksConfig(config: HooksConfig): void {
    const hooksPath = getHooksFilePath();
    const cursorDir = getCursorDir();
    
    if (!fs.existsSync(cursorDir)) {
        fs.mkdirSync(cursorDir, { recursive: true });
    }
    
    fs.writeFileSync(hooksPath, JSON.stringify(config, null, 2) + '\n');
}

function installScripts(): void {
    const scriptsDir = getScriptsDir();
    
    if (!fs.existsSync(scriptsDir)) {
        fs.mkdirSync(scriptsDir, { recursive: true });
    }
    
    if (process.platform === 'win32') {
        // Windows: install PowerShell and BAT scripts
        fs.writeFileSync(path.join(scriptsDir, SCRIPT_NAME_PS1), SCRIPT_PS1);
        fs.writeFileSync(path.join(scriptsDir, SCRIPT_NAME_BAT), SCRIPT_BAT);
    } else {
        // macOS/Linux: install shell script
        const scriptPath = path.join(scriptsDir, SCRIPT_NAME_SH);
        fs.writeFileSync(scriptPath, SCRIPT_SH);
        fs.chmodSync(scriptPath, '755');
    }
}

function removeScripts(): void {
    const scriptsDir = getScriptsDir();
    
    const filesToRemove = [
        path.join(scriptsDir, SCRIPT_NAME_SH),
        path.join(scriptsDir, SCRIPT_NAME_PS1),
        path.join(scriptsDir, SCRIPT_NAME_BAT)
    ];
    
    for (const file of filesToRemove) {
        if (fs.existsSync(file)) {
            fs.unlinkSync(file);
        }
    }
}

function isHookInstalled(): boolean {
    const config = readHooksConfig();
    if (!config?.hooks?.stop) {
        return false;
    }
    
    const scriptCommand = getScriptCommand();
    return config.hooks.stop.some(hook => 
        hook.command === scriptCommand || 
        hook.command.includes('bring_cursor_to_front')
    );
}

function addHook(): void {
    let config = readHooksConfig();
    
    if (!config) {
        config = {
            version: 1,
            hooks: {}
        };
    }
    
    if (!config.hooks) {
        config.hooks = {};
    }
    
    if (!config.hooks.stop) {
        config.hooks.stop = [];
    }
    
    const scriptCommand = getScriptCommand();
    
    // Check if hook already exists
    const existingIndex = config.hooks.stop.findIndex(hook => 
        hook.command === scriptCommand || 
        hook.command.includes('bring_cursor_to_front')
    );
    
    if (existingIndex === -1) {
        config.hooks.stop.push({ command: scriptCommand });
    } else {
        // Update existing hook
        config.hooks.stop[existingIndex] = { command: scriptCommand };
    }
    
    writeHooksConfig(config);
}

function removeHook(): void {
    const config = readHooksConfig();
    
    if (!config?.hooks?.stop) {
        return;
    }
    
    config.hooks.stop = config.hooks.stop.filter(hook => 
        !hook.command.includes('bring_cursor_to_front')
    );
    
    // Clean up empty arrays
    if (config.hooks.stop.length === 0) {
        delete config.hooks.stop;
    }
    
    // If hooks object is empty, remove it too
    if (Object.keys(config.hooks).length === 0) {
        delete (config as { hooks?: unknown }).hooks;
    }
    
    writeHooksConfig(config);
}

function updateStatusBarItem(): void {
    const config = vscode.workspace.getConfiguration('bringCursorToFront');
    const enabled = config.get<boolean>('enabled', true);
    const hookInstalled = isHookInstalled();
    
    if (enabled && hookInstalled) {
        statusBarItem.text = '$(bell) Bring to Front: ON';
        statusBarItem.tooltip = 'Click to disable - Cursor will come to front when AI finishes';
        statusBarItem.backgroundColor = undefined;
    } else {
        statusBarItem.text = '$(bell-slash) Bring to Front: OFF';
        statusBarItem.tooltip = 'Click to enable - Cursor will come to front when AI finishes';
        statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    }
    
    statusBarItem.show();
}

async function enable(): Promise<void> {
    try {
        installScripts();
        addHook();
        
        const config = vscode.workspace.getConfiguration('bringCursorToFront');
        await config.update('enabled', true, vscode.ConfigurationTarget.Global);
        
        updateStatusBarItem();
        vscode.window.showInformationMessage(
            'Bring Cursor to Front: Enabled! Restart Cursor for changes to take effect.',
            'OK'
        );
    } catch (error) {
        vscode.window.showErrorMessage(
            `Failed to enable Bring Cursor to Front: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
    }
}

async function disable(): Promise<void> {
    try {
        removeHook();
        removeScripts();
        
        const config = vscode.workspace.getConfiguration('bringCursorToFront');
        await config.update('enabled', false, vscode.ConfigurationTarget.Global);
        
        updateStatusBarItem();
        vscode.window.showInformationMessage(
            'Bring Cursor to Front: Disabled. Restart Cursor for changes to take effect.',
            'OK'
        );
    } catch (error) {
        vscode.window.showErrorMessage(
            `Failed to disable Bring Cursor to Front: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
    }
}

async function toggle(): Promise<void> {
    const hookInstalled = isHookInstalled();
    
    if (hookInstalled) {
        await disable();
    } else {
        await enable();
    }
}

export function activate(context: vscode.ExtensionContext): void {
    // Create status bar item
    statusBarItem = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment.Right,
        100
    );
    statusBarItem.command = 'bringCursorToFront.toggle';
    context.subscriptions.push(statusBarItem);
    
    // Register commands
    context.subscriptions.push(
        vscode.commands.registerCommand('bringCursorToFront.toggle', toggle),
        vscode.commands.registerCommand('bringCursorToFront.enable', enable),
        vscode.commands.registerCommand('bringCursorToFront.disable', disable)
    );
    
    // Listen for configuration changes
    context.subscriptions.push(
        vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration('bringCursorToFront')) {
                updateStatusBarItem();
            }
        })
    );
    
    // Check if this is first activation and auto-enable if configured
    const config = vscode.workspace.getConfiguration('bringCursorToFront');
    const enabled = config.get<boolean>('enabled', true);
    
    if (enabled && !isHookInstalled()) {
        // First time activation with enabled=true, install hooks
        installScripts();
        addHook();
    }
    
    // Update status bar
    updateStatusBarItem();
}

export function deactivate(): void {
    // Status bar item is disposed automatically via subscriptions
}

