# my_prototype

my_prototype is a project-based workspace for organising ideas, project notes, plans and progress. AI assistance is not connected yet. The creation engines save only notes written by the user; they do not generate answers, search the web or verify information.

## Run locally

```sh
npm install
npm run dev
```

Create a static production build with `npm run build`. The `dist/` folder can be hosted on GitHub Pages or another static host. Vite uses relative asset paths for project Pages deployments.

## Data and privacy

- Projects and small text attachments are stored in the browser's local storage; there is no account or cloud sync.
- Anyone with access to the same browser profile may be able to access its saved project data. Do not store sensitive or personally identifying information.
- No AI provider keys or external AI service calls are included in this frontend.
- Physical projects involving risk should be planned with responsible adult supervision.

Future AI integration should use a backend such as Python/FastAPI, keep provider credentials server-side, and use an authenticated data store such as Supabase.

## Android

The Android wrapper uses Capacitor. See [`ANDROID_PUBLISHING.md`](ANDROID_PUBLISHING.md) for build steps, Play Console requirements and signing guidance. The Google Play release bundle must be signed with a private upload key before submission.
