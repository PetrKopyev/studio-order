#!/bin/bash
set -u
task="$1"
log=".tasks/logs/$(basename "$task" .md)-codex-$(date +%H%M).log"
prompt="Ты пишешь код по заданию в текущей папке. Правила: трогай только названные в задании файлы; не читай и не выводи .env, ключи, токены и пароли; не коммить и не пушь; не устанавливай пакеты и не деплой; ничего не удаляй вне текущей папки; процессы завершай только по PID. В конце коротко перечисли, что изменил по файлам.

ЗАДАНИЕ:
$(cat "$task")"
start=$(date +%s)
codex exec -m gpt-6.2-astra -c "model_reasoning_effort=\"${CODEX_EFFORT:-medium}\"" --sandbox workspace-write "$prompt" </dev/null >"$log" 2>&1
code=$?
echo "exit=$code seconds=$(( $(date +%s) - start )) log=$log"
tail -30 "$log"
