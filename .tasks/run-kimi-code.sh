#!/bin/bash
set -u
task="$1"
log=".tasks/logs/$(basename "$task" .md)-kimi-code-$(date +%H%M).log"
prompt="Ты пишешь код по заданию в текущей папке. Правила: трогай только названные в задании файлы; не читай и не выводи .env, deploy/.env.deploy, ключи, токены и пароли; не коммить и не пушь; не устанавливай пакеты и не деплой; не запускай yc; ничего не удаляй вне текущей папки; процессы завершай только по PID. В конце коротко перечисли, что изменил по файлам, и результат проверок.

ЗАДАНИЕ:
$(cat "$task")"
start=$(date +%s)
kimi -m kimi-code/k3.1-pro-highspeed -p "$prompt" </dev/null >"$log" 2>&1
echo "exit=$? seconds=$(( $(date +%s) - start )) log=$log"
tail -25 "$log"
