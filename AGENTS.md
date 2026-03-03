# AGENTS.md

Coding agent instructions for the RDY.GG Widget Generator project.

## Project Overview

A CS2 player statistics widget generator with a React frontend (Vite) and Express.js backend. The application scrapes player data from rdy.gg and generates embeddable widgets.

## Project Structure

```
rdygg/
├── frontend/          # React + Vite frontend (port 3000)
│   ├── src/
│   │   ├── App.jsx    # Main React component
│   │   ├── main.jsx   # React entry point
│   │   └── index.css  # Global styles + widget styles
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── backend/           # Express.js API server (port 3001)
│   ├── server.js      # Main server file with all routes
│   └── package.json
└── README.md
```

## Build Commands

### Frontend

```bash
cd frontend

# Development server with hot reload (port 3000)
npm run dev

# Production build (outputs to frontend/dist/)
npm run build

# Preview production build locally
npm run preview
```

### Backend

```bash
cd backend

# Start server (port 3001)
npm start

# Development with file watching
npm run dev
```

### Full Application

```bash
# Terminal 1: Start backend
cd backend && npm start

# Terminal 2: Start frontend dev server
cd frontend && npm run dev

# Access at http://localhost:3000
```

## Testing

No automated tests are currently configured. When adding tests:

- Frontend: Consider Vitest (Vite-native) or Jest
- Backend: Consider Jest or Mocha with supertest
- Run single test file: `npm test -- path/to/test.file.js`

## Linting & Type Checking

No linter or type checker is currently configured. Recommended setup:

```bash
# If adding ESLint
npm install -D eslint
npx eslint src/ --fix

# If adding TypeScript checking
npx tsc --noEmit
```

## Code Style Guidelines

### General

- Use ESM modules (`import`/`export`) - both packages have `"type": "module"`
- Use semicolons at end of statements
- Use single quotes for strings, double quotes only when necessary
- Maximum line length: 100 characters
- Use 2-space indentation
- Add blank line before `return` statements in multi-line functions

### Imports

Order imports as follows, separated by blank lines:

1. External dependencies (React, Express, etc.)
2. Internal modules
3. Types/interfaces (if applicable)

```javascript
// External
import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';

// Built-in
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
```

### Naming Conventions

- **Variables/Functions**: camelCase (`searchQuery`, `fetchPlayerData`)
- **React Components**: PascalCase (`App`, `PlayerWidget`)
- **Constants**: UPPER_SNAKE_CASE for true constants (`CACHE_TTL`, `PORT`), camelCase for config objects
- **CSS Classes**: kebab-case (`.player-header`, `.new-widget-container`)
- **CSS Custom Properties**: kebab-case (`--widget-primary`, `--bg-card`)
- **API Endpoints**: kebab-case (`/api/player/:id`, `/api/search`)

### React Components

- Use functional components with hooks
- Destructure props in function signature
- Use `useState` for local state, `useCallback` for memoized callbacks
- Handle loading and error states explicitly

```jsx
function PlayerWidget({ playerId, theme = 'dark' }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Component logic...

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} />;
  
  return (
    // JSX
  );
}
```

### Backend Patterns

- Use async/await for asynchronous operations
- Wrap async route handlers in try/catch
- Use descriptive error messages
- Log errors to console with context

```javascript
app.get('/api/player/:id', async (req, res) => {
  const { id } = req.params;
  
  try {
    const data = await fetchPlayerData(id);
    res.json(data);
  } catch (error) {
    console.error('Error fetching player data:', error);
    res.status(500).json({ error: 'Failed to fetch player data' });
  }
});
```

### Error Handling

- Always use try/catch with async operations
- Return meaningful HTTP status codes:
  - 200: Success
  - 400: Bad request (missing params)
  - 404: Not found
  - 500: Server error
- Include error message in JSON response: `{ error: 'Message' }`
- Log errors server-side with `console.error()`

### CSS Conventions

- Use CSS custom properties for theming in `:root`
- Group related styles with comment headers
- Use BEM-lite naming: `.component-element`, `.component--modifier`
- Mobile-first responsive design with `@media (max-width: ...)` breakpoints
- Widget styles use `--widget-*` custom properties for color variants

```css
:root {
  --primary: #4f46e5;
  --bg-card: #1a1a2e;
  --text-primary: #ffffff;
}

.widget {
  /* Styles */
}

.widget--dark {
  --widget-primary: #dc2626;
}
```

### API Response Format

All API endpoints should return JSON:

```javascript
// Success
{ players: [...] }
{ id: 108, name: 'ZYWOO', stats: {...} }

// Error
{ error: 'Failed to fetch player data' }
{ players: [] }  // Empty array for search with no results
```

## Key Dependencies

### Frontend
- React 18
- Vite 5
- No UI framework (custom CSS)

### Backend
- Express 4
- Puppeteer (web scraping)
- Cheerio (HTML parsing)
- Sharp (image processing)
- node-fetch (HTTP requests)

## Common Tasks

### Adding a new API endpoint

1. Add route handler in `backend/server.js`
2. Include error handling with try/catch
3. Add endpoint documentation to README.md
4. Update frontend if needed

### Adding a new widget color variant

1. Add color scheme object in `generateWidgetHtml()` function
2. Add CSS class in `index.css` under `.new-widget.color-*`
3. Add button in color selector in `App.jsx`

### Modifying widget HTML

The widget HTML is generated server-side in `backend/server.js` in the `generateWidgetHtml()` function. Changes must be made there for both iframe and image generation.

## Environment

- Node.js 18+ required
- No environment variables currently required
- Ports: Frontend 3000, Backend 3001

## Notes

- Backend caches player data for 5 minutes (CACHE_TTL)
- Puppeteer requires `--no-sandbox` flag in containerized environments
- Widget images default to WebP format for better compression
