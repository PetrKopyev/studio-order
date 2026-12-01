#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
source deploy/.env.deploy
: "${YC_FOLDER_ID:?}" "${BUCKET:?}" "${FUNCTION_NAME:?}" "${SA_ID:?}" "${LOCKBOX_SECRET_ID:?}" "${GATEWAY_NAME:?}"
cli=("${YC:-yc}" --folder-id "$YC_FOLDER_ID")

npm run build
npm run build:function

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
done < <(find dist/ -type f ! -path 'dist/index.html' -print0)
"${cli[@]}" storage s3 cp dist/index.html "s3://$BUCKET/index.html" \
  --content-type 'text/html; charset=utf-8' --cache-control 'no-cache'

staging=$(mktemp -d "$PWD/build/deploy.XXXXXX")
trap 'rm -rf "$staging"' EXIT
(cd build/function && zip -qr "$staging/function.zip" .)

secrets=()
for key in GIGACHAT_AUTH_KEY YANDEX_API_KEY YANDEX_FOLDER_ID KV_REST_API_URL KV_REST_API_TOKEN; do
  secrets+=(--secret "environment-variable=$key,id=$LOCKBOX_SECRET_ID,key=$key")
done

FUNCTION_ID=$("${cli[@]}" serverless function version create \
  --function-name "$FUNCTION_NAME" \
  --source-path "$staging/function.zip" \
  --runtime nodejs22 \
  --entrypoint index.handler \
  --memory 256m \
  --execution-timeout 25s \
  --service-account-id "$SA_ID" \
  "${secrets[@]}" \
  --environment GIGACHAT_SCOPE=GIGACHAT_API_PERS \
  --format json | node -p "JSON.parse(require('fs').readFileSync(0, 'utf8')).function_id || ''")
: "${FUNCTION_ID:?В ответе создания версии отсутствует function_id}"
export BUCKET SA_ID FUNCTION_ID
envsubst '${BUCKET} ${FUNCTION_ID} ${SA_ID}' < deploy/gateway.yaml > "$staging/gateway.yaml"
"${cli[@]}" serverless api-gateway update --name "$GATEWAY_NAME" --spec "$staging/gateway.yaml"
