# FitLife

FitLife is a fitness and wellness single-page application for workout planning, nutrition tracking, BMI and profile management, daily habits, water intake, progress, rewards, memberships, and workout music discovery.

## Tech stack

### Frontend

| Area | Technology | How it is used |
| --- | --- | --- |
| UI framework | React 19 | Component-based interface and feature pages |
| Language | JavaScript with JSX and ES modules | Application, domain, and utility code |
| Build tool and dev server | Vite 8 | Fast local development, code splitting, and production bundles |
| Routing | React Router 7 | Client-side routes, redirects, protected routes, lazy-loaded pages, and nested layout routes |
| Styling | Tailwind CSS v4 with `@tailwindcss/vite` | CSS processing and design-token support; feature-specific styles also live in CSS files |
| Charts | Recharts | Dashboard, progress, and fitness-tracker visualizations |
| Icons | Lucide React | Consistent UI icons |
| State management | React Context, hooks, and local component state | Authentication, application data, memberships, daily records, and UI state |
| Persistence | Browser `localStorage` | Account data, session state, profile, workout progress, nutrition data, tracker history, favorites, and rewards |
| Browser APIs | Web Crypto API and Geolocation API | Demo password hashing/IDs and optional GPS running sessions |

### Backend and data services

There is currently no backend project in this repository. FitLife does not use a REST or GraphQL API, server-side application, database, server-side authentication provider, payments service, or external data synchronization. The account system and all application data are local browser demo functionality, so it is not production-grade authentication or multi-device storage.

Nutrition reference data, workout plans, exercise information, membership content, and music categories are bundled in `src/data/`. The Music page creates user-initiated search links to Spotify, Apple Music, and YouTube Music; playback is handled by those services rather than by a FitLife backend.

### Tooling and quality

- `oxlint` for linting
- Node's built-in test runner through `node --test`
- React and DOM type packages for editor and tooling support
- Netlify-compatible SPA fallback through `public/_redirects`

## Architecture

The diagram below shows the current runtime and delivery architecture. The dashed backend area is intentionally empty: it documents a boundary that can be implemented later without implying that a backend already exists.

```mermaid
flowchart TB
    User([User])

    subgraph Delivery["Build and delivery"]
        Repo["Source repository"]
        Vite["Vite build\nReact plugin + Tailwind plugin"]
        StaticHost["Static hosting\nNetlify-compatible SPA fallback"]
        Repo --> Vite --> StaticHost
    end

    StaticHost --> Browser

    subgraph Browser["User browser"]
        Bootstrap["main.jsx\nStrictMode + BrowserRouter + AuthProvider"]

        subgraph AppShell["React frontend SPA"]
            Routing["App.jsx\nRoutes + lazy loading + Suspense"]
            Guard["Auth and profile guards"]
            Layout["AppLayout\nResponsive shell and navigation"]
            Pages["Feature pages\nDashboard · Workouts · Nutrition · Trackers\nProgress · Rewards · Membership · Music"]
            Components["Reusable components\nProfile setup · profile editor · avatar"]
            Contexts["React Context providers\nAuthContext · AppContext · MembershipContext"]
            Hooks["Custom hooks\nuseAuth · useAppData · useMembership\nuseDailyRecord · useSyncedLocalJson"]
            Domain["Domain and static data\nWorkouts · nutrition · calories · habits\nfitness · running · rewards · membership"]
            Utils["Utilities\nValidation · normalization · calculations\ncalendar records · migration · persistence"]
            Styling["Tailwind CSS v4 + CSS files\nDesign tokens and responsive styles"]
            Charts["Recharts"]
            Icons["Lucide React"]

            Bootstrap --> Routing --> Guard --> Layout --> Pages
            Pages --> Components
            Pages --> Hooks
            Pages --> Domain
            Pages --> Charts
            Pages --> Icons
            Guard --> Contexts
            Contexts --> Hooks
            Contexts --> Domain
            Hooks --> Utils
            Domain --> Utils
            Styling -. styles .-> Layout
            Styling -. styles .-> Pages
        end

        subgraph BrowserServices["Browser services"]
            Storage["localStorage\nGlobal accounts/session + user-scoped records"]
            Crypto["Web Crypto API\nSHA-256 password digest + randomUUID"]
            Geo["Geolocation API\nOptional GPS running sessions"]
            Events["Browser and custom events\nstorage · focus · pageshow · visibilitychange"]
        end

        Contexts --> Storage
        Hooks --> Storage
        Utils --> Storage
        Contexts --> Crypto
        Pages --> Geo
        Storage --> Events
        Events --> Hooks
    end

    Browser --> User

    subgraph External["External destinations"]
        Music["Spotify / Apple Music / YouTube Music\nOpened by user-initiated search links"]
    end
    Pages --> Music

    subgraph Backend["Backend / server-side services"]
        NoBackend["Not present in current project\nNo API · database · server auth · payments\nNo server-side synchronization"]
    end
    Browser -. no runtime backend dependency .- NoBackend
```

### Runtime data flow

1. `main.jsx` mounts the React tree and provides routing and authentication context.
2. `App.jsx` resolves public routes, protected routes, lazy-loaded screens, and the authenticated application layout.
3. Pages use contexts and custom hooks to read and update feature state.
4. Domain modules validate, normalize, calculate, and combine workout, nutrition, tracker, and reward data.
5. Persistence utilities serialize account-scoped records to `localStorage`. Custom events and browser lifecycle events refresh state when needed.
6. Recharts renders derived metrics; the optional Geolocation API supplies GPS points only during an active running session.

## Project structure

- `src/components/` - reusable interface components
- `src/layouts/` - responsive application shell
- `src/pages/` - route-level screens
- `src/assets/` - local visual assets
- `src/hooks/` - reusable React hooks
- `src/context/` - shared application state providers
- `src/utils/` - persistence, date, record, and progress helpers
- `src/data/` - static content, domain rules, normalization, and tests
- `src/*.css` and `src/pages/*.css` - global tokens and feature styles
- `public/_redirects` - SPA fallback for direct client-side route access

## Run locally

```bash
npm install
npm run dev
```

Create a production build, run linting, or execute the test suite with:

```bash
npm run build
npm run lint
npm test
```

## Current product stage

FitLife is a frontend-only local demo. Profile details, workout checkmarks, meal selections, daily water and habit records, memberships, earned badges, custom ingredients, saved recipes, food-intake logs, diet preferences, diet charts, and food prices are stored separately for each local demo account in browser storage. Membership and commission content is demonstration data only; there are no live product links, market prices, payments, affiliate tracking, partner verification, external synchronization, or backend services.
