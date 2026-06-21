# Backend

The API runs locally with Node and stores MVP data in a local JSON file.

Optional `.env` value:

```text
LOCAL_DATA_FILE=storage/app-data.json
```

Optional runtime environment:

```text
API_PORT=8787
APP_ORIGIN=http://127.0.0.1:5173
```

Commands:

```bash
npm run dev:api
npm run dev
npm run storage:check
```

The browser app can call `/api/*`; Vite proxies those requests to `http://127.0.0.1:8787`.

By default, data is written to `storage/app-data.json`. The `storage/` directory is ignored by Git.
