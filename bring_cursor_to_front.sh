#!/bin/bash
# Brings Cursor app to the front when executed
# Cross-platform: macOS and Linux

case "$(uname -s)" in
    Darwin)
        # macOS - use AppleScript
        osascript -e 'tell application "Cursor" to activate'
        ;;
    Linux)
        # Linux - try multiple methods
        if command -v wmctrl &> /dev/null; then
            wmctrl -a "Cursor"
        elif command -v xdotool &> /dev/null; then
            xdotool search --name "Cursor" windowactivate
        else
            echo "Error: Neither wmctrl nor xdotool found. Please install one:"
            echo "  Ubuntu/Debian: sudo apt install wmctrl"
            echo "  Fedora: sudo dnf install wmctrl"
            echo "  Arch: sudo pacman -S wmctrl"
            exit 1
        fi
        ;;
    *)
        echo "Unsupported OS: $(uname -s)"
        exit 1
        ;;
esac
