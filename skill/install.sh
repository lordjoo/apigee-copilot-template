#!/usr/bin/env bash
# Install the apigee-proxy-builder skill for Claude Code and/or Codex.
#
# Usage:
#   ./skill/install.sh             # install for both Claude and Codex (user-level)
#   ./skill/install.sh claude      # Claude Code only
#   ./skill/install.sh codex       # Codex only
#
# Run from anywhere; the script resolves the repo root itself.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET="${1:-all}"

install_claude() {
  local dest="$HOME/.claude/skills/apigee-proxy-builder"
  mkdir -p "$dest"
  cp "$REPO_ROOT/.claude/skills/apigee-proxy-builder/SKILL.md" "$dest/SKILL.md"
  echo "✓ Claude skill installed -> $dest/SKILL.md"
}

install_codex() {
  local dest="$HOME/.codex/prompts"
  mkdir -p "$dest"
  cp "$REPO_ROOT/.codex/prompts/apigee-proxy-builder.md" "$dest/apigee-proxy-builder.md"
  echo "✓ Codex prompt installed -> $dest/apigee-proxy-builder.md"
}

case "$TARGET" in
  claude) install_claude ;;
  codex)  install_codex ;;
  all)    install_claude; install_codex ;;
  *) echo "Unknown target: $TARGET (use: claude | codex | all)"; exit 1 ;;
esac

echo
echo "Tip: point the skill at this kit so the validator/schemas are found:"
echo "  export APIGEE_SCHEMAS=\"$REPO_ROOT\""
echo "(add that line to your shell profile to make it permanent)."
