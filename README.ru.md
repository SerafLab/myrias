# Myrias

**Десять тысяч фильмов, одна картина.**

[English](README.md)

*Myrias* (греч. μυριάς — «десять тысяч») — сайт, который собирает надпись или градиент из постеров фильмов: издалека видно изображение, вблизи — отдельные постеры.

- Термины — [GLOSSARY.md](GLOSSARY.md)
- Решения — [docs/adr/](docs/adr/)
- Идеи на потом — [docs/ideas.md](docs/ideas.md)

## Разработка

```bash
npm ci
npm run dev
```

Библиотека — `public/library/index.json`, индекс TMDB в репозитории. Сборка и проверки обходятся без ключа TMDB. Пересобрать индекс:

1. Положить токен TMDB API Read Access Token в `.env.local` (файл не коммитится): `TMDB_TOKEN=...`.
2. Выполнить команду и закоммитить обновлённый индекс:

```bash
npm run library:tmdb
```

Деплой на GitHub Pages — автоматически при push в `main`.

Данные о фильмах и постеры — [TMDB](https://www.themoviedb.org/). Продукт использует TMDB API, но не одобрен и не сертифицирован TMDB.
