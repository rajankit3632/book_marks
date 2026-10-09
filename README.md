# Bookmarks

**Save. Organize. Find.**

Bookmarks is a personal bookmark manager designed to help you save, organize, and revisit useful links. It uses Google Sign-In for authentication and Google Drive to store bookmark data in your own Drive.

## Features

- **Google Sign-In** — authenticate with your Google account.
- **Google Drive storage** — keep bookmark data in your own Google Drive.
- **Bookmark management** — add, open, edit, and delete saved links, depending on the features enabled in the application.
- **Organization** — keep useful links organized for easier retrieval.
- **Search** — find saved bookmarks quickly, if enabled in the current build.
- **Dark and light themes** — switch the interface theme and remember the preference locally, if enabled in the current build.
- **Responsive interface** — use the application on desktop, tablet, or mobile.

> Feature availability depends on the current implementation in the repository. Update this list if a feature has not yet been implemented.

## Storage

The application is intended to use this Google Drive location:

```text
My Drive/
└── bookmarks/
    └── bookmark.json
```

Google Drive is the source of truth for bookmark data for signed-in users. The application should request only the Google permissions it needs.

**Important:** If you have an older data file, such as `bookmarks.json` or `placement-tracker.json`, do not delete it manually until you have confirmed that any existing bookmarks have been safely migrated to `bookmark.json`.

## Tech Stack

The exact stack depends on the project files. This project may use:

- React
- TypeScript
- Vite
- CSS / Tailwind CSS
- Google Identity Services (OAuth 2.0)
- Google Drive API

Check `package.json` for the dependencies and scripts used by the current repository.

## Getting Started

### Prerequisites

- Node.js and npm
- A Google account
- A Google Cloud project with the Google Drive API enabled
- An OAuth 2.0 Client ID configured for a web application

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd <YOUR_PROJECT_FOLDER>
```

Replace the placeholders with your repository URL and folder name.

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Google OAuth

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Select the Google Cloud project used by the application.
3. Enable the **Google Drive API**.
4. Configure the OAuth consent screen / Google Auth Platform as required.
5. Create an **OAuth 2.0 Client ID** with application type **Web application**.
6. Under **Authorized JavaScript origins**, add the exact origin used by your development or deployed application. Do not include a path.
7. Add authorized redirect URIs only if the app's OAuth flow actually uses redirect URIs.

For local Vite development, the origin is commonly:

```text
http://localhost:5173
```

Use the actual origin printed by your development server if it differs. For production, add the exact deployed origin, for example `https://your-domain.example`.

### 4. Set the environment variable

If the application reads the client ID from `VITE_GOOGLE_CLIENT_ID`, create a `.env.local` file in the project root:

```env
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_OAUTH_WEB_CLIENT_ID
```

Replace the placeholder with your OAuth **Client ID**. It typically ends in:

```text
.apps.googleusercontent.com
```

Do not put a client secret in a frontend environment variable. Any `VITE_*` variable is exposed to browser code, so it must never contain secrets.

If the app has a built-in configuration flow instead, follow the implementation already present in the repository.

### 5. Start the development server

```bash
npm run dev
```

Open the local URL printed in the terminal.

### 6. Build for production

```bash
npm run build
```

If the repository provides a preview script, you can test the production build with:

```bash
npm run preview
```

## Deploying

This project can be deployed to a static hosting platform such as Vercel, provided the current application is compatible with static deployment.

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure the required environment variable, such as `VITE_GOOGLE_CLIENT_ID`.
4. Add the deployed domain to the OAuth client's **Authorized JavaScript origins**.
5. Deploy and test Google Sign-In and Google Drive access on the deployed domain.

Use the actual production domain; OAuth origins must match the domain from which the app runs.

## Privacy and Security

- Bookmark data is intended to be stored in the user's own Google Drive.
- Google authentication and Drive permissions must be handled through the official Google authorization flow.
- Never commit `.env.local`, OAuth client secrets, access tokens, or other credentials.
- Keep `.env.local` in `.gitignore`.
- Do not claim that data is synced unless a real Google Drive operation succeeds.
- Review the OAuth scopes requested by the app and use the minimum permissions required.

## Troubleshooting

### Google Sign-In reports `origin_mismatch`

- Confirm the current page's origin, including protocol and port.
- Add that exact origin to **Authorized JavaScript origins** in Google Cloud Console.
- Do not add a URL path or trailing route.
- Save the OAuth configuration and allow time for changes to take effect.

### Google Sign-In reports `invalid_client`

- Confirm that the app uses the correct OAuth **Web Client ID**.
- Make sure the client ID belongs to the intended Google Cloud project.
- Verify that the environment variable is set correctly and restart the development server after changing it.

### Google Drive access fails

- Confirm that the Google Drive API is enabled.
- Verify the authorization scopes and consent-screen configuration.
- Check the browser console and network response for the actual error.
- Make sure the app does not report a successful sync when the Drive request fails.

### npm dependency installation fails

- Check the Node.js version and `package.json`.
- Use mutually compatible versions of Vite, its plugins, and related build dependencies.
- Resolve dependency conflicts instead of hiding them with `--force` or `--legacy-peer-deps`.

## Contributing

1. Create a branch for your change.
2. Make a focused update.
3. Run the project's build and any available tests.
4. Open a pull request with a short summary of the change.

## License

This project is licensed under the **MIT License**. See the [`LICENSE`](LICENSE) file for details.

---

**Bookmarks — Save. Organize. Find.**
