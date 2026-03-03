# 🎮 RDY.GG Widget Generator

Create beautiful, embeddable CS2 player statistics widgets for your articles, blogs, and websites.

## Features

- 🔍 **Player Search** - Find any CS2 player from the rdy.gg database
- 📊 **Live Stats** - K/D ratio, ADR, headshot %, KPR, and more
- 🗺️ **Map Performance** - Individual map statistics
- 📈 **Recent Form** - Win/loss streak visualization
- 🎨 **Theme Options** - Dark and light themes
- 🖼️ **Multiple Embed Formats** - iframe, PNG image, or JavaScript
- ⚡ **Fast & Lightweight** - Optimized for web performance

## Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies  
cd ../frontend
npm install
```

### Running the Application

```bash
# Terminal 1: Start the backend API
cd backend
npm start

# Terminal 2: Start the frontend dev server
cd frontend
npm run dev
```

Open http://localhost:3000 in your browser.

### Production Build

```bash
# Build frontend
cd frontend
npm run build

# The backend will serve the built files
cd ../backend
npm start
```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/search?q=name` | Search for players by name |
| `GET /api/player/:id` | Get full player data by ID |
| `GET /api/widget/:id` | Get widget HTML for embedding |
| `GET /api/widget/:id/image` | Get PNG image of widget |

## Embed Options

### 1. iframe Embed (Recommended)

The iframe embed provides a live, interactive widget that updates automatically.

```html
<iframe 
  src="https://your-domain.com/api/widget/108?theme=dark" 
  width="600" 
  height="450" 
  frameborder="0"
  style="border-radius: 16px; box-shadow: 0 8px 32px rgba(0,0,0,0.2);"
  allowfullscreen>
</iframe>
```

**Pros:**
- Always shows latest stats
- Interactive elements work
- No image generation needed
- Smaller page load

**Cons:**
- Requires external connection to your server

### 2. PNG Image Embed

Static image that can be hosted anywhere (CDN, S3, etc.).

```html
<img 
  src="https://your-domain.com/api/widget/108/image?theme=dark&width=600&height=400" 
  alt="Player Stats Widget"
  style="border-radius: 16px; box-shadow: 0 8px 32px rgba(0,0,0,0.2); max-width: 100%;"
/>
```

**Pros:**
- Works offline once loaded
- Can be cached on CDN
- No external requests after load
- Works in email newsletters

**Cons:**
- Static data (won't update)
- Larger file size
- Requires image generation

### 3. JavaScript Embed

Fetches and injects widget HTML dynamically.

```html
<div id="rdy-widget-108"></div>
<script>
  (function() {
    const container = document.getElementById('rdy-widget-108');
    fetch('https://your-domain.com/api/widget/108?theme=dark')
      .then(res => res.text())
      .then(html => {
        container.innerHTML = html;
      });
  })();
</script>
```

**Pros:**
- Full control over styling
- Can modify widget after load
- No iframe restrictions

**Cons:**
- Requires JavaScript enabled
- More complex setup

## Widget Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `theme` | string | `dark` | Widget theme (`dark` or `light`) |
| `width` | number | `600` | Widget width in pixels (image only) |
| `height` | number | `400` | Widget height in pixels (image only) |

## Example Usage in Articles

### WordPress/Gutenberg

```html
<!-- wp:html -->
<iframe 
  src="https://your-domain.com/api/widget/108?theme=dark" 
  width="600" 
  height="450" 
  style="border-radius: 16px;"
></iframe>
<!-- /wp:html -->
```

### Medium

Use the "Embed" option and paste the widget URL:
```
https://your-domain.com/api/widget/108?theme=dark
```

### Custom CMS

```php
<?php
function render_player_widget($player_id, $theme = 'dark') {
    return sprintf(
        '<iframe src="https://your-domain.com/api/widget/%d?theme=%s" 
                  width="600" height="450" frameborder="0"
                  style="border-radius: 16px; box-shadow: 0 8px 32px rgba(0,0,0,0.2);"></iframe>',
        $player_id,
        $theme
    );
}

echo render_player_widget(108, 'dark'); // ZywOo widget
?>
```

### React Component

```jsx
function PlayerWidget({ playerId, theme = 'dark' }) {
  return (
    <iframe
      src={`https://your-domain.com/api/widget/${playerId}?theme=${theme}`}
      width="600"
      height="450"
      frameBorder="0"
      style={{
        borderRadius: '16px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)'
      }}
    />
  );
}

// Usage
<PlayerWidget playerId={108} theme="dark" />
```

## Known Players (Sample IDs)

| Player | ID | Team |
|--------|-----|------|
| ZYWOO | 108 | Team Vitality |
| s1mple | 5258 | Natus Vincere |
| NiKo | 7296 | G2 Esports |
| m0NESY | 9067 | G2 Esports |
| donk | 7998 | Team Spirit |
| device | 668 | Astralis |
| sh1ro | 8498 | Team Spirit |

## Customization

### Styling the Widget

The widget uses CSS custom properties. You can override them in the iframe:

```css
:root {
  --primary: #4f46e5;      /* Main accent color */
  --bg-dark: #0f0f1a;      /* Dark background */
  --bg-card: #1a1a2e;      /* Card background */
  --text-primary: #ffffff; /* Primary text */
  --text-secondary: #a1a1aa; /* Secondary text */
}
```

### Adding Custom Stats

Modify the `generateWidgetHtml()` function in `backend/server.js` to include additional statistics.

## Data Source

All player statistics are fetched from [rdy.gg](https://rdy.gg). The data is cached for 5 minutes to reduce API load.

## Deployment to Vercel

### Frontend Only (Recommended)

The frontend can be deployed to Vercel. The backend requires Puppeteer which doesn't work in serverless environments.

1. **Deploy Frontend to Vercel:**
   ```bash
   npm i -g vercel
   vercel
   ```

2. **Set Environment Variable:**
   In Vercel project settings, add:
   - `VITE_API_BASE` = Your backend URL (e.g., `https://your-backend.herokuapp.com`)

3. **Host Backend Separately:**
   Deploy the backend to Railway, Render, or Heroku:
   ```bash
   cd backend
   npm install
   npm start
   ```

### Note on Backend

The backend uses Puppeteer (headless Chrome) for web scraping, which doesn't work in Vercel serverless functions. You must host the backend separately.

## License

MIT License - feel free to use in your projects!

## Acknowledgments

- Stats provided by [rdy.gg](https://rdy.gg)
- Built with React, Express, and Puppeteer
