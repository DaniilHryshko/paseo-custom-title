[English](README.md) · **Русский**

# paseo-custom-title

Плагин Paseo, который позволяет настроить промпт названий воркспейсов сразу для всех (включая папки без Git), используя модель из **Settings > Host > Metadata**.

## Возможности

- **Использует модель Metadata Generation из Paseo**: читает `metadataGeneration.providers` и запускает скрытого агента с автоархивом и JSON-схемой вывода. Отдельные API-ключи не нужны.
- **Редактор промпта в настройках Paseo**: промпт, лимит символов (8–80) и переключатели в **Settings > Plugins > Custom Title**.
- **Работает в папках без Git и в worktree**: защищает от перезаписи встроенным именованием, сохраняет автоназвание веток и при желании уступает инструкциям из `paseo.json`.
- **Переносит название на вкладку агента**, когда в воркспейсе один агент.
- **Переименование по запросу**: имя воркспейса `/ai` (или `/ai <подсказка>`), команда `/retitle [подсказка]` в поле ввода, **Regenerate custom workspace title** в Command Center (`Ctrl+K` / `Cmd+K`).
- Для других плагинов: `paseo-custom-title.retitleRequest` (`{ at, agentId?, hint? }`) через `workspace.setMetadata(...)`.

## Установка

Оригинал устанавливается с GitHub так:

```bash
paseo plugin add git:NightWatcher314/paseo-custom-title
```

## Другие плагины автора оригинала

[Tree Sidebar](https://github.com/NightWatcher314/paseo-tree-sidebar), [Reply Quote](https://github.com/NightWatcher314/paseo-reply-quote), [Live Browser](https://github.com/NightWatcher314/paseo-live-browser), [Usage Bridge](https://github.com/NightWatcher314/paseo-usage-bridge), [Paseo Loader](https://github.com/NightWatcher314/paseo-loader).

## Разработка

```bash
npm install
npm run typecheck
npm test
paseo plugin install /путь/к/paseo-custom-title
```

## Выпуск версии

1. Поднять `version` в `package.json` и `package-lock.json`, проверить `npm run typecheck` и `npm test`, отправить в `main`.
2. Поставить тег (`git tag -a v<версия> -m "Custom Title v<версия>" && git push origin v<версия>`) и опубликовать GitHub Release.
3. Каталог `getpaseo/plugins` не обновляется сам: новый тег подаётся через форму «Submit a plugin».

## Лицензия

MIT
