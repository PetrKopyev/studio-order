#!/bin/bash
# usage: run-review-wave1.sh sol|kimi N
set -u
who="$1"; n="$2"
focus=$(grep "^$n|" .tasks/review-foci.txt | cut -d'|' -f2-)
out=".tasks/review-wave1/$who-$n.md"
prompt="Ты независимый ревьюер готового проекта (тестовое задание MOX: интерактивное веб-приложение «Заказ в студию», Vue 3 + Vite + TS; функция в Яндекс Облаке: API Gateway → Cloud Functions, ключи в Lockbox, лимит в Upstash Redis; цепочка YandexGPT → готовый сценарий; демо https://d5du9k4dn801qhuiuj12.uvah0e6r.apigw.yandexcloud.net, репозиторий публичный). ТЗ — .tasks/tz.md.
Правила: ТОЛЬКО ЧИТАЙ. Ничего не создавай, не правь и не удаляй; не запускай npm run build и build:function (ведущий уже собрал: сборка ок); npm test можно. Не читай .env*, deploy/.env.deploy и любые ключи; не выводи значения секретов. К демо можно сделать не больше 3 запросов к /api/plan. Папки .tasks/ и AI_WORKLOG.md — журнал работы, их тоже можно читать как источник фактов.
ТВОЯ ОБЛАСТЬ (глубоко, не размазывайся по остальному): $focus
Ответ по-русски, только реальные находки, без воды: для каждой — уровень Критично / Важно / Мелочь, файл:строка, что не так, как воспроизвести, как исправить. Если по области всё хорошо — так и напиши и перечисли, что проверил. Весь итоговый отчёт помести между строками ===ОТЧЁТ=== и ===КОНЕЦ===."
start=$(date +%s)
if [ "$who" = sol ]; then
  codex exec -m gpt-6.1-sol -c 'model_reasoning_effort="high"' --sandbox read-only -o "$out.raw" "$prompt" </dev/null >".tasks/logs/wave1-$who-$n.log" 2>&1
  src="$out.raw"
else
  kimi -m kimi-code/k3.1-pro-highspeed -p "$prompt" </dev/null >".tasks/logs/wave1-$who-$n.log" 2>&1
  src=".tasks/logs/wave1-$who-$n.log"
fi
code=$?
awk '/^[•[:space:]]*===ОТЧЁТ===/{f=1;next} /===КОНЕЦ===/{f=0} f' "$src" > "$out"
[ -s "$out" ] || cp "$src" "$out"
rm -f "$out.raw"
echo "$who-$n exit=$code seconds=$(( $(date +%s) - start )) bytes=$(wc -c < "$out")"
