#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .build dist/server dist/.openai
java -m jdk.compiler/com.sun.tools.javac.Main -g:none -d .build WebAudit.java
node scripts/assemble.mjs
if [[ -f .openai/hosting.json ]]; then cp .openai/hosting.json dist/.openai/hosting.json; else echo "{}" > dist/.openai/hosting.json; fi
