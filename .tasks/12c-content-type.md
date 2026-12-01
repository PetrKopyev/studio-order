# 12c. Статика отдаётся с неверным типом

На новом адресе `/assets/index-*.js` отдаётся как `text/plain` — браузер не запустит модульный скрипт (строгая проверка MIME). `yc storage s3 cp --recursive` не определяет тип по расширению.

Сделать в `deploy/deploy.sh`: загружать статику с явным `--content-type` по расширению: `.js` → `text/javascript; charset=utf-8`, `.css` → `text/css; charset=utf-8`, `.svg` → `image/svg+xml`, `.png` → `image/png`, `.ico` → `image/x-icon`, `.json`/`.webmanifest` → `application/json`, `.html` → `text/html; charset=utf-8`. Кеш как сейчас: `assets/` — долгий immutable, `index.html` — no-cache, остальное — без особого кеша. Проще всего — цикл по файлам `dist/` с `yc storage s3 cp` на каждый файл (файлов мало). Неизвестное расширение — `application/octet-stream`.
Больше ничего не менять. Проверка: `bash -n deploy/deploy.sh`.
