# Bookmarks

**Save. Organize. Find.**

A modern, production-ready personal bookmark manager powered directly by **Google Drive**.

Bookmarks provides a clean, fast dashboard to save, organize, search, and access your important website links from anywhere, with zero proprietary databases and complete privacy.

---

## Architecture: Data Storage in Google Drive

Unlike traditional bookmark managers that store your private browsing bookmarks on third-party databases, **Bookmarks uses your personal Google Drive as the permanent and single source of truth**.

### File Tree in Google Drive
```
My Drive
└── bookmarks/
    └── bookmarks.json
```

- When you sign in for the first time, Bookmarks creates a dedicated folder called **bookmarks** in the root of your Google Drive.
- Inside that folder, it initializes and manages **`bookmarks.json`**.
- Every bookmark addition, edit, deletion, category reassignment, tag change, and note update is safely synchronized to `bookmarks.json`.
- Zero proprietary databases or external services. 100% private to your Google account.

---

## Key Features

1. **Direct Google OAuth 2.0**:
   - Client-side authentication using the Google Identity Services (GIS) client.
   - Requests least-privilege Google Drive file access (`drive.file` scope) to manage only the files created by the application.
   - Never exposes client secrets in frontend code.

2. **Bookmark Management**:
   - **Add & Edit Bookmarks**: URL validation, automatic title suggestion from URL or domain name, category selection with inline category creation, customizable tag chips, and personal notes.
   - **Duplicate Detection**: Normalizes URLs and immediately alerts you if an existing bookmark already matches, providing options to view the existing bookmark or save anyway.
   - **Favorites & Pinned**: Star your favorite links and pin priority links to keep them front-and-center.
   - **Personal Notes**: Store markdown or text notes alongside bookmarks (useful for interview preparation, research, or snippets).
   - **Related Bookmarks**: View related bookmarks based on shared categories and tags.
   - **Safe Deletion**: Accessible modal confirmation dialogs prevent accidental data loss.

3. **Organization**:
   - **Categories**: Full categorization support with built-in categories (Development, Education, AI, Design, Tools, etc.) and custom category creation, renaming, and safe deletion with bookmark reassignment.
   - **Tags**: Multi-tag support with instant tag filtering and tag cloud statistics.
   - **Bulk Actions**: Select multiple bookmarks to delete, favorite/unfavorite, pin/unpin, move categories, or batch-add tags.

4. **Search, Filter & Sort**:
   - **Global Search**: Instant search across titles, URLs, descriptions, categories, tags, and notes with the `Cmd/Ctrl + K` shortcut.
   - **Multi-Filter**: Combine category, tag, favorites, and pinned filters with active filter chips and a "Clear filters" button.
   - **Sorting**: Sort by Recently Added, Oldest Added, Recently Updated, Alphabetical (A-Z, Z-A), and Recently Opened.

5. **Display & Views**:
   - **Grid & List Modes**: Switch effortlessly between a rich card grid and compact list rows.
   - **Favicons**: Automatic website favicon resolution with clean fallback icons.
   - **Statistics Dashboard**: Real-time calculated metrics: total bookmarks, favorites, pinned, category distribution progress bars, top tags, and top domains.
   - **Cleanup Tools**: Audit duplicate URLs, untitled bookmarks, uncategorized links, empty tags, and invalid URLs with review tables before applying changes.

6. **Import, Export & Backup**:
   - **Import**: Validate JSON files with statistics on valid, invalid, and duplicate links, plus options to skip or import duplicates.
   - **Export**: One-click download of `bookmarks.json` without any sensitive tokens or secrets.

7. **Theming & Responsiveness**:
   - Clean, professional design with **Light**, **Dark**, and **System** mode support.
   - Fully responsive on Desktop, Laptop, Tablet, and Mobile devices (with mobile navigation drawer).

---

## Tech Stack

- **React 19**
- **TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **Lucide React Icons**
- **Google Identity Services (GIS) & Google Drive REST API v3**

---

## Project Structure

```
├── .env.example                     # Environment variables template
├── index.html                       # HTML entry point with metadata & GIS script
├── metadata.json                    # Applet metadata configuration
├── package.json                     # Dependencies and scripts
├── tsconfig.json                    # TypeScript configuration
├── vite.config.ts                   # Vite configuration
└── src/
    ├── main.tsx                     # React application root
    ├── App.tsx                      # Dashboard orchestrator and views
    ├── index.css                    # Tailwind CSS configuration
    ├── types/
    │   └── bookmark.ts              # Core TypeScript interfaces & schemas
    ├── services/
    │   ├── googleAuth.ts            # Direct Google OAuth 2.0 (GIS) service
    │   └── googleDrive.ts           # Google Drive REST API v3 service
    ├── context/
    │   └── BookmarkContext.tsx      # Central application state & sync engine
    ├── utils/
    │   └── urlHelper.ts             # URL normalization, domain & favicon helpers
    ├── pages/
    │   ├── LoginPage.tsx            # Standalone Google OAuth landing page
    │   ├── CleanupPage.tsx          # Deduplication and audit tools
    │   ├── StatisticsPage.tsx       # Live analytics & metrics
    │   └── SettingsPage.tsx         # Preferences, Google Account & Drive info
    └── components/
        ├── common/
        │   ├── Header.tsx           # Global search, Drive status, Add button
        │   ├── Sidebar.tsx          # Navigation, categories, tools, profile
        │   ├── StatsCards.tsx       # Quick stat metric cards
        │   ├── EmptyState.tsx       # Contextual empty state illustrations
        │   └── Toast.tsx            # Accessible notifications
        ├── bookmarks/
        │   ├── BookmarkCard.tsx     # Rich grid card component
        │   ├── BookmarkRow.tsx      # Compact list row component
        │   ├── BookmarkModal.tsx    # Add / Edit form with duplicate check
        │   ├── BulkActionBar.tsx    # Multi-selection floating action toolbar
        │   ├── BookmarkNotesModal.tsx # Personal notes viewer and editor
        │   └── RelatedBookmarksModal.tsx # Related bookmarks recommendations
        └── modals/
            ├── ConfirmDialog.tsx    # Accessible confirmation modal
            ├── CategoryManagerModal.tsx # Manage & reassign categories
            ├── ImportModal.tsx      # JSON validation and import wizard
            ├── ExportModal.tsx      # Download and backup dialog
            └── ConflictDialog.tsx   # Drive sync conflict resolution dialog
```

---

## Google Cloud Setup Documentation

Follow these steps to configure your Google Cloud project for Google OAuth and Drive storage:

### 1. Create or Select a Google Cloud Project
1. Navigate to the [Google Cloud Console](https://console.cloud.google.com/).
2. Click **Select a project** > **New Project**.
3. Name your project (e.g. `Bookmarks App`) and click **Create**.

### 2. Enable Google Drive API
1. In the navigation menu, go to **APIs & Services** > **Library**.
2. Search for **Google Drive API**.
3. Click on **Google Drive API** and select **Enable**.

### 3. Configure OAuth Consent Screen
1. Go to **APIs & Services** > **OAuth consent screen**.
2. Select **External** (or **Internal** for Google Workspace orgs) and click **Create**.
3. Fill in:
   - **App name**: `Bookmarks`
   - **User support email**: Your email address
   - **Developer contact information**: Your email address
4. Click **Save and Continue**.
5. In the **Scopes** step, click **Add or Remove Scopes** and add:
   - `.../auth/drive.file` (Per-file Drive access)
   - `.../auth/userinfo.profile` (Display name & avatar)
   - `.../auth/userinfo.email` (User email)
6. If testing in "Testing" mode, add your Google account email under **Test users**.

### 4. Create OAuth Client Credentials
1. Go to **APIs & Services** > **Credentials**.
2. Click **Create Credentials** > **OAuth client ID**.
3. Select **Application type**: **Web application**.
4. Set **Name**: `Bookmarks Web Client`.
5. Under **Authorized JavaScript origins**, add your development or production URL:
   - Local development: `http://localhost:3000` or `http://localhost:5173`
   - Production / Hosted URL: `https://your-domain.com`
6. Click **Create**.
7. Copy your **Client ID** (it ends with `.apps.googleusercontent.com`). Note: A client secret is **not** used or needed in client-side OAuth.

### 5. Set Environment Variable
In your project root, create a `.env` file from `.env.example`:

```bash
VITE_GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
```

*(Note: You can also enter or paste your Client ID or Access Token directly on the login screen inside the app).*

---

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

3. **Build for production**:
   ```bash
   npm run build
   ```

---

## Security Notes

- **Zero Secrets in Frontend**: OAuth client secrets are never used in frontend browser code.
- **Principle of Least Privilege**: Bookmarks requests only the `drive.file` scope, meaning it can only see and access files created by the application itself (`bookmarks/bookmarks.json`), and has zero access to any other files in your Google Drive.
- **No Remote Databases**: No third-party servers, proprietary databases, or external services ever store your bookmark data.
- **Conflict Safety**: Remote modified timestamps are verified prior to syncing to prevent overwriting newer changes made in other tabs or devices.
