#!/usr/bin/env bash
# Set up SSH push for PayalJakhar02072003 (alternative if tokens keep failing)
set -e

PUBKEY="$HOME/.ssh/id_ed25519.pub"
REPO="${1:-PayalJakhar02072003/plagchecker}"

if [ ! -f "$PUBKEY" ]; then
  echo "Generating SSH key..."
  ssh-keygen -t ed25519 -C "plagcheck-github" -f "$HOME/.ssh/id_ed25519" -N ""
fi

ssh-keyscan github.com >> "$HOME/.ssh/known_hosts" 2>/dev/null

echo ""
echo "=== Add this SSH key to GitHub ==="
echo "1. Log in as PayalJakhar02072003"
echo "2. Open: https://github.com/settings/ssh/new"
echo "3. Title: MacBook PlagCheck"
echo "4. Paste this key:"
echo ""
cat "$PUBKEY"
echo ""
read -rsp "Press Enter after adding the key on GitHub..."

cd "$(dirname "$0")/.."
git remote set-url origin "git@github.com:${REPO}.git"

echo "Testing SSH..."
ssh -T git@github.com 2>&1 | head -3

echo "Pushing..."
git push -u origin main

echo "✅ Push complete → https://github.com/${REPO}"
