#!/usr/bin/env just --justfile

# Show all available commands
@default:
    just --list

# Everything CI checks
check: hooks test

# Pre-commit hooks on all files
hooks:
    prek run --all-files

# Install dependencies and the test browser
setup:
    pnpm install --frozen-lockfile
    pnpm exec playwright install chromium

# Parse the list with Brave's engine and run it against the feed fixtures
test *args:
    pnpm exec playwright test {{args}}

# Move the newest snapshot download (scripts/snapshot.js) to tests/fixtures/<name>.html
fixture name:
    #!/usr/bin/env bash
    set -euo pipefail
    src=$(ls -t ~/Downloads/ig-snapshot*.html 2>/dev/null | head -1)
    if [ -z "$src" ]; then echo "no ~/Downloads/ig-snapshot*.html; run scripts/snapshot.js first" >&2; exit 1; fi
    mv "$src" tests/fixtures/{{name}}.html
    echo "posts: $(grep -o 'data-expect="[a-z]*"' tests/fixtures/{{name}}.html | sort | uniq -c | tr -s ' \n' ' ')"
