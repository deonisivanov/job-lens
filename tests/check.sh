#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
for file in *.js; do node --check "$file"; done
for suite in tests/*-check.js; do
  case "$suite" in
    *conditions-check*) modules="salary.js conditions.js" ;;
    *roles-check*) modules=smart.js ;;
    *) modules=$(basename "$suite" -check.js).js ;;
  esac
  echo "Checking $suite"
  cat $modules "$suite" | node
done
