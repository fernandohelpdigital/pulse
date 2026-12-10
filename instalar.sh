#!/usr/bin/env bash
set -euo pipefail
echo "Instalando HelpClinic..."
npm install
npm run build
echo "Pronto! Inicie com: npm start (http://127.0.0.1:4320)"
