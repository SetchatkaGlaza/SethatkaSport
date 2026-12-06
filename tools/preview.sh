#!/bin/bash
# Предпросмотр в браузере: копирует тестовые страницы в build/stage после ./build.sh
set -e
D="$(cd "$(dirname "$0")/.." && pwd)"
ST="$D/android/build/stage"
mkdir -p "$ST/www"
cp -r "$D/android/assets/www/"* "$ST/www/"
cp "$D/tools/preview/phone.html" "$ST/"
cp "$D/tools/preview/seed.html" "$D/tools/preview/clear.html" "$ST/www/"
echo "Готово: python3 -m http.server 8091 -d $ST  ->  http://localhost:8091/phone.html"
