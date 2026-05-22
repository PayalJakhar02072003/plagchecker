#!/usr/bin/env bash
#hello
# Fix GitHub push — must use classic token OR browser login (NOT fine-grained github_pat_)
set -e
cd "$(dirname "$0")/.."

REPO="PayalJakhar02072003/plagchecker"
git remote set-url origin "https://github.com/${REPO}.git"

echo "============================================"
echo "  GitHub Push Fix"
echo "  Repo: ${REPO}"
echo "============================================"
echo ""

# Detect broken fine-grained token (github_pat_ without write access)
if gh auth status &>/dev/null; then
  TOKEN_PREFIX=$(gh auth token 2>/dev/null | cut -c1-10)
  if [[ "$TOKEN_PREFIX" == github_pat* ]]; then
    WRITE_TEST=$(gh api -X PUT "repos/${REPO}/contents/.write-test" \
      -f message="test" -f content="dGVzdA==" 2>&1 || true)
    if echo "$WRITE_TEST" | grep -q "Resource not accessible"; then
      echo "❌ Current token is FINE-GRAINED and CANNOT push."
      echo "   Logging out broken token..."
      gh auth logout -h github.com 2>/dev/null || true
    fi
  fi
fi

if ! gh auth status &>/dev/null; then
  echo "Choose login method:"
  echo ""
  echo "  [1] Browser login (EASIEST — recommended)"
  echo "  [2] Paste classic token (starts with ghp_)"
  echo ""
  read -rp "Choice [1/2]: " CHOICE

  if [ "$CHOICE" = "2" ]; then
    echo ""
    echo "Create CLASSIC token (NOT fine-grained):"
    echo "  https://github.com/settings/tokens/new"
    echo "  → 'Generate new token (classic)'"
    echo "  → Check ✅ repo"
    echo ""
    read -rsp "Paste token (must start with ghp_): " TOKEN
    echo ""
    TOKEN=$(echo "$TOKEN" | tr -d '[:space:]')

    if [[ ! "$TOKEN" == ghp_* ]]; then
      echo ""
      echo "❌ WRONG TOKEN TYPE."
      echo "   You pasted a fine-grained token (github_pat_...)."
      echo "   It CANNOT push code."
      echo ""
      echo "   Go to: https://github.com/settings/tokens/new"
      echo "   Click 'Generate new token (classic)' ← NOT fine-grained"
      echo "   Check ✅ repo → Generate → copy ghp_... token"
      exit 1
    fi

    echo "$TOKEN" | gh auth login --with-token
  else
    echo ""
    echo "Opening browser — log in as PayalJakhar02072003 and click Authorize..."
    gh auth login -h github.com -p https -w -s repo
  fi
fi

echo ""
echo "Logged in as: $(gh api user --jq .login)"
gh auth setup-git

echo ""
echo "Pushing..."
git push -u origin main

echo ""
echo "✅ SUCCESS → https://github.com/${REPO}"
