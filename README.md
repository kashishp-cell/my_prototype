# my_prototype

A React project-based invention workspace demo. It keeps ideas, research notes, design plans, build steps, user decisions and project history together. All AI worker results are static examples; this app does not connect to an AI service.

Live demo: https://kashishp-cell.github.io/my_prototype/

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`. The generated `dist/` folder is static and can be published with GitHub Pages or another static host. Vite uses relative asset paths for project Pages deployments.

## Demo behavior

- Demo projects and saved ideas are stored in this browser's local storage.
- Small TXT, Markdown, CSV and JSON files can be attached to a project; their text is stored in this browser (100 KB per file).
- AI workers show clearly labelled sample responses. No external AI calls are made.
- There is no account, cloud sync, payment flow or secret API key.
- Use **Safety & privacy** to review data behavior or clear local demo data.
- For student safety, physical builds involving risk should be planned with responsible adult supervision.

The frontend is kept separate from future service integrations. A production backend should keep provider credentials server-side (for example, in a Python/FastAPI service) and use an authenticated data store such as Supabase.
