#!/bin/bash
# usage: run-review-wave2.sh NAME "areas"
set -u
name="$1"; areas="$2"
out=".tasks/review-wave2/astra-$name.md"
list=""; for n in $areas; do list="$list
- область $n: $(grep "^$n|" .tasks/review-foci.txt | cut -d'|' -f2- | cut -c1-120)… — отчёты .tasks/review-wave1/sol-$n.md и .tasks/review-wave1/kimi-$n.md"; done
prompt="Ты проверяющий второй волны ревью проекта (тестовое MOX «Заказ в студию»; ТЗ — .tasks/tz.md; демо https://d5du9k4dn801qhuiuj12.uvah0e6r.apigw.yandexcloud.net). Первая волна — по два независимых ревьюера (Codex gpt-6.1-sol и Kimi k3.1-pro) на каждую область. Твои области и их отчёты:$list

Задача: проверить КАЖДУЮ находку из этих отчётов по коду самостоятельно и вынести вердикт: ПОДТВЕРЖДЕНО / ЛОЖНАЯ / ПРЕУВЕЛИЧЕНА (с верным уровнем). Слить дубли между двумя ревьюерами. Отметить, что оба пропустили в твоих областях, если заметишь сам.
Правила: ТОЛЬКО ЧИТАЙ, ничего не правь и не создавай; не запускай npm run build; npm test можно; не читай .env*, deploy/.env.deploy и ключи.
Ответ по-русски: таблица «находка (кратко) — кто нашёл (sol/kimi/оба) — вердикт — итоговый уровень Критично/Важно/Мелочь — файл:строка — почему». Затем «Пропущено». Затем строка «ИТОГ ОБЛАСТЕЙ: ...» одной фразой. Весь отчёт — между строками ===ОТЧЁТ=== и ===КОНЕЦ===."
start=$(date +%s)
codex exec -m gpt-6.2-astra -c 'model_reasoning_effort="high"' --sandbox read-only -o "$out.raw" "$prompt" </dev/null >".tasks/logs/wave2-$name.log" 2>&1
code=$?
awk '/===ОТЧЁТ===/{f=1;next} /===КОНЕЦ===/{f=0} f' "$out.raw" > "$out"; [ -s "$out" ] || cp "$out.raw" "$out"; rm -f "$out.raw"
echo "astra-$name exit=$code seconds=$(( $(date +%s) - start )) bytes=$(wc -c < "$out")"
