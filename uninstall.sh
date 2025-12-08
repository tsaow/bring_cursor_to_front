#!/bin/bash
# Uninstallation script for bring_cursor_to_front
# Cross-platform: macOS and Linux

set -e

CURSOR_DIR="$HOME/.cursor"
SCRIPTS_DIR="$CURSOR_DIR/scripts"
SCRIPT_FILE="$SCRIPTS_DIR/bring_cursor_to_front.sh"
HOOKS_FILE="$CURSOR_DIR/hooks.json"

echo "🗑️  Uninstalling bring_cursor_to_front..."

# Remove the script
if [ -f "$SCRIPT_FILE" ]; then
    rm "$SCRIPT_FILE"
    echo "✅ Removed: $SCRIPT_FILE"
else
    echo "ℹ️  Script not found: $SCRIPT_FILE"
fi

echo ""
echo "⚠️  Note: You may want to manually edit or remove $HOOKS_FILE"
echo "   to remove the 'stop' hook configuration."
echo ""
echo "🎉 Uninstallation complete!"
echo "Restart Cursor for changes to take effect."
