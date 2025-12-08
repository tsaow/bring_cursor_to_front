#!/bin/bash
# Installation script for bring_cursor_to_front
# Cross-platform: macOS and Linux

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CURSOR_DIR="$HOME/.cursor"
SCRIPTS_DIR="$CURSOR_DIR/scripts"
HOOKS_FILE="$CURSOR_DIR/hooks.json"

echo "🚀 Installing bring_cursor_to_front..."

# Check OS and dependencies
case "$(uname -s)" in
    Darwin)
        echo "📍 Detected: macOS"
        ;;
    Linux)
        echo "📍 Detected: Linux"
        if ! command -v wmctrl &> /dev/null && ! command -v xdotool &> /dev/null; then
            echo ""
            echo "⚠️  Warning: Neither wmctrl nor xdotool found."
            echo "   Please install one for the script to work:"
            echo "     Ubuntu/Debian: sudo apt install wmctrl"
            echo "     Fedora: sudo dnf install wmctrl"
            echo "     Arch: sudo pacman -S wmctrl"
            echo ""
        fi
        ;;
    *)
        echo "❌ Unsupported OS: $(uname -s)"
        echo "   For Windows, please run install.bat instead."
        exit 1
        ;;
esac

# Create scripts directory if it doesn't exist
mkdir -p "$SCRIPTS_DIR"

# Copy the script
cp "$SCRIPT_DIR/bring_cursor_to_front.sh" "$SCRIPTS_DIR/"
chmod +x "$SCRIPTS_DIR/bring_cursor_to_front.sh"

echo "✅ Script installed to: $SCRIPTS_DIR/bring_cursor_to_front.sh"

# Handle hooks.json
if [ -f "$HOOKS_FILE" ]; then
    echo ""
    echo "⚠️  hooks.json already exists at: $HOOKS_FILE"
    echo ""
    echo "Please manually add the following to your existing hooks.json:"
    echo ""
    echo '  "stop": ['
    echo '    {'
    echo '      "command": "~/.cursor/scripts/bring_cursor_to_front.sh"'
    echo '    }'
    echo '  ]'
    echo ""
    echo "Or backup your existing hooks.json and run:"
    echo "  cp $SCRIPT_DIR/hooks.json $HOOKS_FILE"
else
    cp "$SCRIPT_DIR/hooks.json" "$HOOKS_FILE"
    echo "✅ hooks.json installed to: $HOOKS_FILE"
fi

echo ""
echo "🎉 Installation complete!"
echo ""
echo "Restart Cursor for changes to take effect."
echo "Cursor will now come to the front when the AI finishes responding."
