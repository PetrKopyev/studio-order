# 12b. Выкладка падает на флаге региона

Ведущий запустил `deploy/deploy.sh` на настоящем облаке: сборка прошла, первая команда `yc storage s3 cp` упала:
`ERROR: execute command: run command: failed to initialize SDK: cloud API endpoint is not configured for region "ru-central1"`.
Глобальный флаг `--region` у `yc` значит не зону размещения, а регион API (у владельца в профиле `region: ru`).

Сделать: в `deploy/deploy.sh` убрать `--region ru-central1` из `cli=(...)`. Больше ничего не менять.
Проверка: `bash -n deploy/deploy.sh`.
