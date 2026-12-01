#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
source deploy/.env.deploy
: "${YC_FOLDER_ID:?}" "${BUCKET:?}" "${FUNCTION_NAME:?}" "${GATEWAY_SA_ID:?}" "${FUNCTION_SA_ID:?}" "${LOCKBOX_SECRET_ID:?}" "${GATEWAY_NAME:?}"
cli=("${YC:-yc}" --folder-id "$YC_FOLDER_ID")

for tool in "${cli[0]}" zip envsubst node; do
  if ! command -v "$tool" >/dev/null; then
    echo "Не найдена команда $tool" >&2
    exit 1
  fi
done

lock=build/deploy.lock
if ! mkdir "$lock"; then
  echo "Другая выкладка уже выполняется" >&2
  exit 1
fi
staging=''
trap 'rm -rf "$staging" "$lock"' EXIT

npm run build
npm run build:function

staging=$(mktemp -d "$PWD/build/deploy.XXXXXX")
(cd build/function && zip -qr "$staging/function.zip" .)

test -f dist/index.html
find dist/ -type f ! -path 'dist/index.html' -print0 > "$staging/static-files"

FUNCTION_ID=$("${cli[@]}" serverless function get --name "$FUNCTION_NAME" --format json |
  node -p "JSON.parse(require('fs').readFileSync(0, 'utf8')).id || ''")
: "${FUNCTION_ID:?В ответе отсутствует ID функции}"
export BUCKET GATEWAY_SA_ID FUNCTION_ID
envsubst '${BUCKET} ${FUNCTION_ID} ${GATEWAY_SA_ID}' < deploy/gateway.yaml > "$staging/gateway.yaml"

secrets=()
for key in YANDEX_API_KEY YANDEX_FOLDER_ID KV_REST_API_URL KV_REST_API_TOKEN; do
  secrets+=(--secret "environment-variable=$key,id=$LOCKBOX_SECRET_ID,key=$key")
done

"${cli[@]}" serverless function version create \
  --function-id "$FUNCTION_ID" \
  --source-path "$staging/function.zip" \
  --runtime nodejs22 \
  --entrypoint index.handler \
  --memory 256m \
  --execution-timeout 20s \
  --service-account-id "$FUNCTION_SA_ID" \
  "${secrets[@]}" \
  --format json | node -e "let input=''; process.stdin.on('data', chunk => input += chunk); process.stdin.on('end', () => { process.stdout.write(JSON.parse(input).id || '') })" > "$staging/version-id"
VERSION_ID=$(<"$staging/version-id")
: "${VERSION_ID:?В ответе отсутствует ID версии}"
"${cli[@]}" serverless api-gateway update --name "$GATEWAY_NAME" --spec "$staging/gateway.yaml"

while IFS= read -r -d '' file; do
  key=${file#dist/}
  case "$key" in
    *.js)                content_type='text/javascript; charset=utf-8' ;;
    *.css)               content_type='text/css; charset=utf-8' ;;
    *.svg)               content_type='image/svg+xml' ;;
    *.png)               content_type='image/png' ;;
    *.ico)               content_type='image/x-icon' ;;
    *.json|*.webmanifest) content_type='application/json' ;;
    *.html)              content_type='text/html; charset=utf-8' ;;
    *)                   content_type='application/octet-stream' ;;
  esac
  options=(--content-type "$content_type")
  if [[ $key == assets/* ]]; then
    options+=(--cache-control 'public, max-age=31536000, immutable')
  fi
  "${cli[@]}" storage s3 cp "$file" "s3://$BUCKET/$key" "${options[@]}"
done < "$staging/static-files"
"${cli[@]}" serverless function version set-tag --id "$VERSION_ID" --tag prod
"${cli[@]}" storage s3 cp dist/index.html "s3://$BUCKET/index.html" \
  --content-type 'text/html; charset=utf-8' --cache-control 'no-cache'
