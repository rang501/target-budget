# TargetBudget

A target-based budgeting and goal planning app built with Nuxt 4, Nuxt UI, and SQLite.

## Features

- **Monthly budgeting** - Configure income sources and fixed spending categories, then plan each month's budget
- **Spending category groups** - Organize spending categories under groups with custom icons
- **Savings & credit card accounts** - Track planned contributions and balances month-to-month
- **Goal planning** - Create goals with budgets, deadlines, and sub-goals in a tree structure
- **Goal images** - Attach images to goals for visual motivation
- **Account funding for goals** - Link goals to accounts to track where money is allocated
- **Dashboard** - Overview of upcoming months with a donut chart breakdown of spending, goals, accounts, and remaining budget
- **Google OAuth** - Authentication with role-based access (admin/user) and approval flow
- **Copy from previous month** - Quickly set up a new month based on last month's values

## Tech Stack

- [Nuxt 4](https://nuxt.com) with Vue 3 Composition API
- [Nuxt UI v4](https://ui.nuxt.com) (Tailwind CSS v4)
- [Drizzle ORM](https://orm.drizzle.team) with SQLite (better-sqlite3)
- [nuxt-auth-utils](https://github.com/atinux/nuxt-auth-utils) for Google OAuth
- TypeScript

## Setup

### Prerequisites

- Node.js 18+
- pnpm

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy the example env file and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `NUXT_SESSION_PASSWORD` | Session encryption key (at least 32 characters) |
| `NUXT_OAUTH_GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `NUXT_OAUTH_GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `NUXT_DATABASE_PATH` | Path to SQLite database file (default: `./data/flexbudget.db`) |

To obtain Google OAuth credentials, create a project in the [Google Cloud Console](https://console.cloud.google.com/apis/credentials), enable the Google+ API, and create an OAuth 2.0 Client ID with `http://localhost:3000/auth/google` as an authorized redirect URI.

### 3. Set up the database

Generate and apply the database schema:

```bash
npx drizzle-kit push
```

### 4. Start the dev server

```bash
pnpm dev
```

The app will be available at `http://localhost:3000`.

## Production

Build for production:

```bash
pnpm build
```

Preview the production build locally:

```bash
pnpm preview
```

See the [Nuxt deployment docs](https://nuxt.com/docs/getting-started/deployment) for more information.

## Project Structure

```
app/
  components/       # Vue components (charts, managers, pickers)
  composables/      # Shared state & logic (useGoals, useMonthFunds, etc.)
  layouts/          # App layout with navigation
  pages/            # Route pages (dashboard, monthly funds, goals, settings)
server/
  api/              # API routes (fund-sources, spending-categories, goals, accounts, etc.)
  database/
    schema.ts       # Drizzle ORM schema
    migrations/     # Generated migrations
  utils/            # Server utilities (db connection, balance computation)
```

## License

[MIT](LICENSE)
