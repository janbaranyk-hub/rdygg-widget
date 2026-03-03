import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import puppeteer from 'puppeteer';
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, 'public')));
app.use('/img', express.static(join(__dirname, 'img')));

// Cache for player data (in-memory, expires after 5 minutes)
const playerCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

// Known player database (for search functionality)
const knownPlayers = [
  { id: 108, name: 'ZYWOO', fullName: 'Mathieu Herbaut', team: 'Team Vitality' },
  { id: 64, name: 's1mple', fullName: 'Oleksandr Kostyliev', team: 'Natus Vincere' },
  { id: 7296, name: 'NiKo', fullName: 'Nikola Kovač', team: 'G2 Esports' },
  { id: 9067, name: 'm0NESY', fullName: 'Ilya Osipov', team: 'G2 Esports' },
  { id: 668, name: 'device', fullName: 'Nicolai Reedtz', team: 'Astralis' },
  { id: 8498, name: 'sh1ro', fullName: 'Dmitry Sokolov', team: 'Team Spirit' },
  { id: 7998, name: 'donk', fullName: 'Danil Kryshkovets', team: 'Team Spirit' },
  { id: 2250, name: 'rain', fullName: 'Håvard Nygaard', team: 'FaZe Clan' },
  { id: 4923, name: 'ropz', fullName: 'Robin Kool', team: 'FaZe Clan' },
  { id: 6476, name: 'broky', fullName: 'Helvijs Saukants', team: 'FaZe Clan' },
  { id: 1004, name: 'karrigan', fullName: 'Finn Andersen', team: 'FaZe Clan' },
  { id: 7402, name: 'jks', fullName: 'Justin Savage', team: 'MOUZ' },
  { id: 8045, name: 'xertioN', fullName: 'Nemanja Babić', team: 'MOUZ' },
  { id: 469, name: 'torzsi', fullName: 'Ádám Torzsás', team: 'MOUZ' },
  { id: 7185, name: 'frozen', fullName: 'David Čerňanský', team: 'MOUZ' },
  { id: 7391, name: 'siuhy', fullName: 'Simon Darquennes', team: 'MOUZ' },
  { id: 1055, name: 'Snappi', fullName: 'Marco Pfeiffer', team: 'MOUZ' },
  { id: 8605, name: 'Nexa', fullName: 'Nemanja Isaković', team: 'G2 Esports' },
  { id: 6516, name: 'huNter-', fullName: 'Nemanja Kovač', team: 'G2 Esports' },
  { id: 8801, name: 'malbsMd', fullName: 'Mario Samayoa', team: 'G2 Esports' },
  { id: 7889, name: 'miky', fullName: 'Mikey J', team: 'G2 Esports' },
  { id: 6663, name: 'apEX', fullName: 'Dan Madesclaire', team: 'Natus Vincere' },
  { id: 7551, name: 'b1t', fullName: 'Valeriy Vakhovskiy', team: 'Natus Vincere' },
  { id: 8133, name: 'iM', fullName: 'Mihai-Vlad Anghelina', team: 'Natus Vincere' },
  { id: 8663, name: 'jL', fullName: 'Justinas Lekavicius', team: 'Natus Vincere' },
  { id: 7777, name: 'Aleksib', fullName: 'Aleksi Virolainen', team: 'Natus Vincere' },
  { id: 41, name: 'Spinx', fullName: 'Lotan Giladi', team: 'Team Vitality' },
  { id: 7770, name: 'flameZ', fullName: 'Shahar Shushan', team: 'Team Vitality' },
  { id: 6515, name: 'apEX', fullName: 'Dan Madesclaire', team: 'Team Vitality' },
  { id: 7552, name: 'Mezii', fullName: 'William Merriman', team: 'Team Vitality' },
  { id: 6513, name: 'dupreeh', fullName: 'Peter Rasmussen', team: 'Team Vitality' },
  { id: 703, name: 'Brollan', fullName: 'Fredrik Sterner', team: 'Ninjas in Pyjamas' },
  { id: 685, name: 'REZ', fullName: 'Fredrik Åhman', team: 'Ninjas in Pyjamas' },
  { id: 710, name: 'hampus', fullName: 'Hampus Poser', team: 'Ninjas in Pyjamas' },
  { id: 794, name: 'isak', fullName: 'Isak Fahlén', team: 'Ninjas in Pyjamas' },
  { id: 890, name: 'headtr1ck', fullName: 'Daniel Makhrov', team: 'Ninjas in Pyjamas' },
  { id: 599, name: 'JW', fullName: 'Jesper Wecksell', team: 'Retired' },
  { id: 12, name: 'KRIMZ', fullName: 'Freddy Johansson', team: 'Retired' },
  { id: 499, name: 'olofmeister', fullName: 'Olof Kajbjer', team: 'Retired' },
  { id: 14, name: 'f0rest', fullName: 'Patrik Lindberg', team: 'Retired' },
  { id: 20, name: 'GeT_RiGhT', fullName: 'Christopher Alesund', team: 'Retired' },
  { id: 600, name: 'Xizt', fullName: 'Richard Landström', team: 'Retired' },
  { id: 595, name: 'allu', fullName: 'Aleksi Jalli', team: 'Retired' },
  { id: 1000, name: 'k0nfig', fullName: 'Kristian Wienecke', team: 'Complexity' },
  { id: 1001, name: 'blameF', fullName: 'Benjamin Bremer', team: 'Complexity' },
  { id: 1002, name: 'jabbi', fullName: 'Jakob Nygaard', team: 'Complexity' },
  { id: 1003, name: 'Snappi', fullName: 'Marco Pfeiffer', team: 'Complexity' },
  { id: 1005, name: 'spinato', fullName: 'Charlie Spinato', team: 'Complexity' },
];

/**
 * Search for players by name - Uses expanded database for fast reliable search
 */
app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  
  if (!q || q.length < 2) {
    return res.json({ players: [] });
  }
  
  const searchLower = q.toLowerCase();
  
  // Search expanded known players database (fast, reliable)
  const results = knownPlayers.filter(p => 
    p.name.toLowerCase().includes(searchLower) || 
    p.fullName.toLowerCase().includes(searchLower) ||
    p.team.toLowerCase().includes(searchLower)
  ).slice(0, 10);
  
  if (results.length > 0) {
    return res.json({ players: results });
  }
  
  // If not found in database, try dynamic search on rdy.gg
  try {
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    
    await page.goto('https://rdy.gg/en/cs2/results', { 
      waitUntil: 'domcontentloaded', 
      timeout: 20000 
    });
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    const foundPlayers = [];
    const seenIds = new Set();
    
    $('a[href*="/cs2/players/"]').each((i, el) => {
      const href = $(el).attr('href');
      const name = $(el).text().trim();
      
      if (!name) return;
      
      const idMatch = href.match(/\/players\/(\d+)/);
      if (!idMatch) return;
      
      const playerId = idMatch[1];
      
      if (name.toLowerCase().includes(searchLower) && !seenIds.has(playerId)) {
        seenIds.add(playerId);
        foundPlayers.push({
          id: parseInt(playerId),
          name: name,
          fullName: name,
          team: 'Unknown'
        });
      }
    });
    
    await browser.close();
    res.json({ players: foundPlayers.slice(0, 10) });
    
  } catch (error) {
    console.error('Search error:', error.message);
    res.json({ players: [] });
  }
});

/**
 * Get player data by ID
 */
app.get('/api/player/:id', async (req, res) => {
  const { id } = req.params;
  
  // Check cache first
  const cached = playerCache.get(id);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return res.json(cached.data);
  }
  
  try {
    const playerData = await fetchPlayerData(id);
    
    // Cache the result
    playerCache.set(id, {
      data: playerData,
      timestamp: Date.now()
    });
    
    // Trigger background image generation (non-blocking)
    triggerBackgroundImageGeneration(id);
    
    res.json(playerData);
  } catch (error) {
    console.error('Error fetching player data:', error);
    res.status(500).json({ error: 'Failed to fetch player data' });
  }
});

/**
 * Fetch player data from rdy.gg
 */
async function fetchPlayerData(playerId) {
  const url = `https://rdy.gg/en/cs2/players/${playerId}`;

  // Use puppeteer for JavaScript-rendered content
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1920, height: 1080 });

    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

    // Wait for specific elements to load
    try {
      await page.waitForSelector('h1', { timeout: 10000 });
    } catch (e) {
      console.log('Waiting for elements timed out, continuing anyway...');
    }

    // Additional wait for dynamic content
    await new Promise(resolve => setTimeout(resolve, 3000));

    const html = await page.content();
    const $ = cheerio.load(html);

    // Extract player data
    const playerData = {
      id: playerId,
      name: extractPlayerName($),
      fullName: extractFullName($),
      team: extractTeam($),
      teamLogo: extractTeamLogo($),
      photo: extractPhoto($, playerId),
      stats: extractStats($),
      mapStats: extractMapStats($),
      form: extractForm($),
      recentMatches: await extractRecentMatches(page, $),
      url: url,
      countryCode: null
    };

    // Detect country code based on player data
    playerData.countryCode = detectCountryCode(playerData);

    await browser.close();
    return playerData;
  } catch (error) {
    console.error('Error fetching player data:', error.message);
    await browser.close().catch(() => {});
    throw error;
  }
}

function extractPlayerName($) {
  // Look for h1 with player name
  const h1 = $('h1').first();
  if (h1.length) {
    const text = h1.text().trim();
    // Clean up any extra whitespace
    return text.split('\n').map(s => s.trim()).filter(s => s).pop() || text;
  }
  return 'Unknown';
}

function extractFullName($) {
  // Look for "Full name: Ádám Torzsás" in h2 elements
  let fullName = '';
  $('h2').each((i, el) => {
    const text = $(el).text();
    if (text.includes('Full name')) {
      const match = text.match(/Full name[:\s]*(.+)/i);
      if (match) fullName = match[1].trim();
    }
  });
  return fullName;
}

function detectCountryCode(player) {
  const playerCountries = {
    'Brollan': 'se',
    'REZ': 'se',
    'hampus': 'se',
    'isak': 'se',
    'headtr1ck': 'ru',
    'ZYWOO': 'fr',
    's1mple': 'ua',
    'NiKo': 'ba',
    'm0NESY': 'ua',
    'device': 'dk',
    'sh1ro': 'ru',
    'donk': 'ru',
    'rain': 'no',
    'ropz': 'ee',
    'broky': 'lv',
    'karrigan': 'dk',
    'torzsi': 'hu',
    'frozen': 'sk',
    'siuhy': 'be',
    'Snappi': 'dk',
    'Spinx': 'il',
    'flameZ': 'il',
    'dupreeh': 'dk',
    'apEX': 'fr',
    'b1t': 'ua',
    'k0nfig': 'dk',
    'blameF': 'dk',
    'jabbi': 'dk',
    'JW': 'se',
    'KRIMZ': 'se',
    'olofmeister': 'se',
    'f0rest': 'se',
    'GeT_RiGhT': 'se',
    'Xizt': 'se',
    'allu': 'fi'
  };

  const teamCountries = {
    'Team Vitality': 'fr',
    'Natus Vincere': 'ua',
    'G2 Esports': 'eu',
    'FaZe Clan': 'eu',
    'Team Spirit': 'ru',
    'Astralis': 'dk',
    'MOUZ': 'eu',
    'Ninjas in Pyjamas': 'se',
    'Fnatic': 'se',
    'Complexity': 'us',
    'Liquid': 'us',
    'FURIA': 'br',
    'MIBR': 'br',
    'paiN': 'br',
    'Eternal Fire': 'tr',
    'Virtus.pro': 'ru',
    'Cloud9': 'us',
    'ENCE': 'fi',
    'BIG': 'de',
    'Heroic': 'dk'
  };

  if (playerCountries[player.name]) {
    return playerCountries[player.name];
  }
  
  if (teamCountries[player.team]) {
    return teamCountries[player.team];
  }
  
  if (player.fullName) {
    const nameLower = player.fullName.toLowerCase();
    if (nameLower.includes('ö') || nameLower.includes('ä') || nameLower.includes('å')) {
      return 'se';
    }
    if (nameLower.includes('ø') || nameLower.includes('æ')) {
      return 'dk';
    }
    if (nameLower.includes('š') || nameLower.includes('ć') || nameLower.includes('ž')) {
      return 'rs';
    }
    if (nameLower.includes('č') || nameLower.includes('ř')) {
      return 'cz';
    }
  }
  
  return 'us';
}

function extractTeam($) {
  // Look for team name - it appears after the team logo image
  let team = '';
  
  // Find team by looking for heading after team logo
  $('img[src*="teams/icons"]').each((i, el) => {
    const $img = $(el);
    // Look for nearby text that could be team name
    const parent = $img.closest('div');
    const teamName = parent.siblings().find('[class*="heading"]').first().text().trim() ||
                     parent.parent().find('[class*="heading-2"], [class*="heading-3"]').first().text().trim();
    if (teamName && teamName.length > 2 && teamName.length < 25) {
      team = teamName;
    }
  });
  
  // Alternative: look for team link with specific href pattern
  if (!team) {
    $('a[href*="/teams/"]').each((i, el) => {
      const text = $(el).text().trim();
      if (text && text.length > 2 && text.length < 25) {
        team = text;
      }
    });
  }
  
  return team || 'Unknown';
}

function extractTeamLogo($) {
  let logoUrl = '';
  
  $('img[src*="teams/icons"]').each((i, el) => {
    const src = $(el).attr('src');
    if (src) {
      // Remove query parameters
      const cleanUrl = src.split('?')[0];
      if (cleanUrl.includes('teams/icons')) {
        logoUrl = cleanUrl;
        return false; // break
      }
    }
  });
  
  return logoUrl;
}

function extractPhoto($, playerId) {
  // Look for player image with fill layout - rdy.gg uses Next.js image CDN
  const img = $('img[alt*="photo"]').first();
  if (img.length) {
    let src = img.attr('src');
    if (src) {
      // Make relative URLs absolute
      if (src.startsWith('/_next')) {
        return 'https://rdy.gg' + src;
      }
      if (src.includes('cdn.rdy.gg')) {
        return src;
      }
    }
  }
  // Fallback: try Next.js image endpoint
  return `https://rdy.gg/_next/image?url=https%3A%2F%2Fcdn.rdy.gg%2Fassets%2Fplayers%2F${playerId}.webp&w=640&q=75`;
}

function extractStats($) {
  const stats = {};
  const pageText = $('body').text();
  
  // Extract using text patterns - rdy.gg uses specific patterns
  // K/D pattern - "K/D Ratio 1.4"
  const kdMatch = pageText.match(/K\/D Ratio\s+([0-9.]+)/i);
  if (kdMatch) stats.kd = kdMatch[1];
  
  // ADR pattern
  const adrMatch = pageText.match(/\bADR\s+([0-9.]+)/i);
  if (adrMatch) stats.adr = adrMatch[1];
  
  // Headshot pattern - "Headshot % 34" or "Headshot %** 34"
  const hsMatch = pageText.match(/Headshot\s*%\*?\s+([0-9]+)/i);
  if (hsMatch) stats.headshot = hsMatch[1];
  
  // Maps played
  const mapsMatch = pageText.match(/Maps played\s+([0-9]+)/i);
  if (mapsMatch) stats.maps = mapsMatch[1];
  
  // Kill participation
  const kpMatch = pageText.match(/Kill participation\s+([0-9]+)%?/i);
  if (kpMatch) stats.killParticipation = kpMatch[1];
  
  // Kills per round
  const kprMatch = pageText.match(/Kills per round\s+([0-9.]+)/i);
  if (kprMatch) stats.kpr = kprMatch[1];
  
  // Deaths per round
  const dprMatch = pageText.match(/Deaths per round\s+([0-9.]+)/i);
  if (dprMatch) stats.dpr = dprMatch[1];
  
  // Assists per round
  const aprMatch = pageText.match(/Assists per round\s+([0-9.]+)/i);
  if (aprMatch) stats.apr = aprMatch[1];
  
  // Opening kills
  const okMatch = pageText.match(/Opening kills\s+([0-9.]+)/i);
  if (okMatch) stats.openingKills = okMatch[1];
  
  // Multi kills
  const mkMatch = pageText.match(/Multi Kills\s+([0-9.]+)/i);
  if (mkMatch) stats.multiKills = mkMatch[1];
  
  // AWP kills per round
  const awpMatch = pageText.match(/AWP kills per round\s+([0-9.]+)/i);
  if (awpMatch) stats.awpKpr = awpMatch[1];
  
  // Utility damage
  const udMatch = pageText.match(/Utility damage per round\s+([0-9.]+)/i);
  if (udMatch) stats.utilityDamage = udMatch[1];

  return {
    kd: stats.kd || '',
    adr: stats.adr || '',
    headshot: stats.headshot || '',
    killParticipation: stats.killParticipation || '',
    mapsPlayed: stats.maps || '',
    kpr: stats.kpr || '',
    apr: stats.apr || '',
    dpr: stats.dpr || '',
    openingKills: stats.openingKills || '',
    multiKills: stats.multiKills || '',
    awpKpr: stats.awpKpr || '',
    utilityDamage: stats.utilityDamage || ''
  };
}

function extractMapStats($) {
  const mapStats = [];
  const mapNames = ['INFERNO', 'OVERPASS', 'ANUBIS', 'MIRAGE', 'NUKE', 'DUST2', 'ANCIENT', 'VERTIGO'];
  
  // Look for map cards by data attribute
  $('[data-map]').each((i, el) => {
    const $el = $(el);
    const mapName = $el.attr('data-map');
    
    if (!mapName || !mapNames.includes(mapName.toUpperCase())) return;
    
    const mapData = {
      name: mapName.charAt(0).toUpperCase() + mapName.slice(1).toLowerCase(),
      kd: '',
      adr: '',
      kpr: '',
      utilityDmg: '',
      apr: '',
      fa: ''
    };
    
    // Extract stats from this map card
    const text = $el.text();
    
    // K/D
    const kdMatch = text.match(/K\/D\s+([0-9.]+)/i);
    if (kdMatch) mapData.kd = kdMatch[1];
    
    // ADR
    const adrMatch = text.match(/ADR\s+([0-9.]+)/i);
    if (adrMatch) mapData.adr = adrMatch[1];
    
    // KPR
    const kprMatch = text.match(/KPR\s+([0-9.]+)/i);
    if (kprMatch) mapData.kpr = kprMatch[1];
    
    // Utility DMG
    const udMatch = text.match(/Utility DMG\s+([0-9.]+)/i);
    if (udMatch) mapData.utilityDmg = udMatch[1];
    
    // APR
    const aprMatch = text.match(/APR\s+([0-9.]+)/i);
    if (aprMatch) mapData.apr = aprMatch[1];
    
    // FA
    const faMatch = text.match(/\bFA\s+([0-9.]+)/i);
    if (faMatch) mapData.fa = faMatch[1];
    
    // Only add if we have some stats
    if (mapData.kd || mapData.adr) {
      mapStats.push(mapData);
    }
  });
  
  return mapStats.slice(0, 7);
}

function extractForm($) {
  const form = [];
  
  // Look for form results - they have WON/LOST titles
  $('[title="WON"], [title="LOST"]').each((i, el) => {
    const title = $(el).attr('title');
    if (title === 'WON') form.push('W');
    else if (title === 'LOST') form.push('L');
  });
  
  return form.slice(0, 5);
}

async function extractRecentMatches(page, $) {
  const matches = [];
  // For now, return empty - this would require more complex extraction
  return matches;
}

/**
 * Generate widget HTML for embedding
 */
app.get('/api/widget/:id', async (req, res) => {
  const { id } = req.params;
  const { theme = 'dark', color = 'red', link = 'true' } = req.query;
  
  try {
    const playerData = await fetchPlayerData(id);
    const widgetHtml = generateWidgetHtml(playerData, theme, color, link === 'true');
    res.send(widgetHtml);
  } catch (error) {
    console.error('Error generating widget:', error);
    res.status(500).send('<div class="rdy-widget-error">Failed to load player data</div>');
  }
});

/**
 * Generate and cache WebP image of widget
 */
app.get('/api/widget/:id/image', async (req, res) => {
  const { id } = req.params;
  const { color = 'red', regenerate = 'false' } = req.query;

  const imgDir = join(__dirname, 'img');
  const imagePath = join(imgDir, `${id}_${color}.webp`);

  // Check if cached image exists
  if (fs.existsSync(imagePath) && regenerate !== 'true') {
    res.set('Content-Type', 'image/webp');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.sendFile(imagePath);
  }

  try {
    const playerData = await fetchPlayerData(id);
    await generateAndSaveWidgetImage(playerData, color);

    res.set('Content-Type', 'image/webp');
    res.set('Cache-Control', 'public, max-age=86400');
    res.sendFile(imagePath);
  } catch (error) {
    console.error('Error generating widget image:', error);
    res.status(500).send('Failed to generate widget image');
  }
});

/**
 * Generate and save widget image (non-blocking)
 */
async function generateAndSaveWidgetImage(player, colorVariant = 'red') {
  const imgDir = join(__dirname, 'img');
  const imagePath = join(imgDir, `${player.id}_${colorVariant}.webp`);

  if (fs.existsSync(imagePath)) {
    return;
  }

  const widgetHtml = generateWidgetHtml(player, 'dark', colorVariant, false);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 580, height: 380 });
  await page.setContent(widgetHtml);

  await new Promise(resolve => setTimeout(resolve, 2000));

  const screenshot = await page.screenshot({ 
    type: 'webp',
    omitBackground: true
  });
  await browser.close();

  const optimized = await sharp(screenshot)
    .webp({ quality: 80, effort: 6 })
    .toBuffer();

  if (!fs.existsSync(imgDir)) {
    fs.mkdirSync(imgDir, { recursive: true });
  }

  fs.writeFileSync(imagePath, optimized);
  console.log(`Generated image: ${imagePath}`);
}

/**
 * Trigger background image generation for all color variants
 */
function triggerBackgroundImageGeneration(playerId) {
  const colors = ['red', 'green', 'grey'];
  
  colors.forEach(async (color) => {
    try {
      const imgDir = join(__dirname, 'img');
      const imagePath = join(imgDir, `${playerId}_${color}.webp`);
      
      if (fs.existsSync(imagePath)) {
        return;
      }
      
      const playerData = await fetchPlayerData(playerId);
      await generateAndSaveWidgetImage(playerData, color);
    } catch (err) {
      console.error(`Background image generation failed for ${playerId} (${color}):`, err.message);
    }
  });
}

function generateWidgetHtml(player, theme = 'dark', colorVariant = 'red', includeLink = true) {
  // Color variants
  const colorSchemes = {
    red: {
      primary: '#dc2626',
      primaryDark: '#b91c1c',
      gradient: 'rgba(220, 38, 38, 0.15)',
      glow: 'rgba(220, 38, 38, 0.3)',
      accent: '#dc2626'
    },
    green: {
      primary: '#22c55e',
      primaryDark: '#16a34a',
      gradient: 'rgba(34, 197, 94, 0.15)',
      glow: 'rgba(34, 197, 94, 0.3)',
      accent: '#22c55e'
    },
    grey: {
      primary: '#6b7280',
      primaryDark: '#4b5563',
      gradient: 'rgba(107, 114, 128, 0.15)',
      glow: 'rgba(107, 114, 128, 0.3)',
      accent: '#6b7280'
    }
  };
  
  const colors = colorSchemes[colorVariant] || colorSchemes.red;
  
  // Team logos mapping
  const teamLogos = {
    'MOUZ': 'https://cdn.rdy.gg/assets/teams/icons/mouz_1705449107673.png',
    'Team Vitality': 'https://cdn.rdy.gg/assets/teams/icons/team_vitality_1747645796139.png',
    'G2 Esports': 'https://cdn.rdy.gg/assets/teams/icons/g2.png',
    'Natus Vincere': 'https://cdn.rdy.gg/assets/teams/icons/navi.png',
    'FaZe Clan': 'https://cdn.rdy.gg/assets/teams/icons/faze.png',
    'Team Spirit': 'https://cdn.rdy.gg/assets/teams/icons/spirit.png',
    'Astralis': 'https://cdn.rdy.gg/assets/teams/icons/astralis.png',
    'Virtus.pro': 'https://cdn.rdy.gg/assets/teams/icons/virtuspro.png',
    'Cloud9': 'https://cdn.rdy.gg/assets/teams/icons/cloud9.png',
    'ENCE': 'https://cdn.rdy.gg/assets/teams/icons/ence.png',
    'BIG': 'https://cdn.rdy.gg/assets/teams/icons/big.png',
    'Heroic': 'https://cdn.rdy.gg/assets/teams/icons/heroic.png',
    'Ninjas in Pyjamas': 'https://cdn.rdy.gg/assets/teams/icons/nip.png',
    'Fnatic': 'https://cdn.rdy.gg/assets/teams/icons/fnatic.png',
    'Complexity': 'https://cdn.rdy.gg/assets/teams/icons/complexity.png',
    'Liquid': 'https://cdn.rdy.gg/assets/teams/icons/liquid.png',
    'NaVi': 'https://cdn.rdy.gg/assets/teams/icons/navi.png',
    'Falcons': 'https://cdn.rdy.gg/assets/teams/icons/falcons.png',
    'Eternal Fire': 'https://cdn.rdy.gg/assets/teams/icons/ef.png',
    'GamerLegion': 'https://cdn.rdy.gg/assets/teams/icons/gl.png',
    '9 Pandas': 'https://cdn.rdy.gg/assets/teams/icons/9pandas.png',
    'BetBoom': 'https://cdn.rdy.gg/assets/teams/icons/betboom.png',
    'AMKAL': 'https://cdn.rdy.gg/assets/teams/icons/amkal.png',
    'HOTU': 'https://cdn.rdy.gg/assets/teams/icons/hotu.png',
    'Imperial': 'https://cdn.rdy.gg/assets/teams/icons/imperial.png',
    'FURIA': 'https://cdn.rdy.gg/assets/teams/icons/furia.png',
    'MIBR': 'https://cdn.rdy.gg/assets/teams/icons/mibr.png',
    'paiN': 'https://cdn.rdy.gg/assets/teams/icons/pain.png',
    'Legacy': 'https://cdn.rdy.gg/assets/teams/icons/legacy.png',
    'RED': 'https://cdn.rdy.gg/assets/teams/icons/red.png',
    '00 Nation': 'https://cdn.rdy.gg/assets/teams/icons/00nation.png'
  };
  
  // Country flag images (using flagcdn.com)
  const countryFlagMap = {
    'HU': 'hu',
    'FR': 'fr',
    'UA': 'ua',
    'RS': 'rs',
    'DK': 'dk',
    'FI': 'fi',
    'SE': 'se',
    'NO': 'no',
    'GB': 'gb',
    'DE': 'de',
    'PL': 'pl',
    'CZ': 'cz',
    'SK': 'sk',
    'RU': 'ru',
    'BY': 'by',
    'KZ': 'kz',
    'US': 'us',
    'CA': 'ca',
    'BR': 'br',
    'AR': 'ar',
    'CL': 'cl',
    'AU': 'au',
    'NL': 'nl',
    'BE': 'be',
    'AT': 'at',
    'CH': 'ch',
    'ES': 'es',
    'PT': 'pt',
    'IT': 'it',
    'TR': 'tr',
    'IL': 'il',
    'CN': 'cn',
    'JP': 'jp',
    'KR': 'kr',
    'SG': 'sg',
    'MY': 'my',
    'PH': 'ph',
    'ID': 'id',
    'TH': 'th',
    'VN': 'vn',
    'IN': 'in',
    'NZ': 'nz',
    'MX': 'mx',
    'CO': 'co',
    'PE': 'pe',
    'UY': 'uy',
    'VE': 've',
    'EC': 'ec',
    'ZA': 'za',
    'EG': 'eg',
    'MA': 'ma',
    'DZ': 'dz',
    'TN': 'tn',
    'NG': 'ng',
    'KE': 'ke',
    'GH': 'gh',
    'SN': 'sn',
    'CM': 'cm',
    'CI': 'ci',
    'ML': 'ml',
    'BF': 'bf',
    'NE': 'ne',
    'TD': 'td',
    'CF': 'cf',
    'CG': 'cg',
    'CD': 'cd',
    'AO': 'ao',
    'ZM': 'zm',
    'ZW': 'zw',
    'BW': 'bw',
    'NA': 'na',
    'SZ': 'sz',
    'LS': 'ls',
    'MG': 'mg',
    'MU': 'mu',
    'SC': 'sc',
    'KM': 'km',
    'DJ': 'dj',
    'SO': 'so',
    'ET': 'et',
    'ER': 'er',
    'SD': 'sd',
    'SS': 'ss',
    'UG': 'ug',
    'RW': 'rw',
    'BI': 'bi',
    'TZ': 'tz',
    'MW': 'mw',
    'MZ': 'mz'
  };
  
  const countryCode = player.countryCode || 'us';
  
  const teamLogo = player.teamLogo || teamLogos[player.team] || '';
  const flagUrl = `https://flagcdn.com/32x24/${countryCode}.png`;
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${player.name} - Player Stats</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: transparent;
      padding: 16px;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }
    .widget {
      width: 580px;
      background: linear-gradient(135deg, #1a1a1a 0%, #0d0d0d 100%);
      border-radius: 12px;
      padding: 16px;
      border: 2px solid ${colors.primary};
      box-shadow: 0 8px 32px ${colors.glow}, inset 0 0 60px ${colors.gradient};
      position: relative;
      overflow: hidden;
    }
    .widget::before {
      content: '';
      position: absolute;
      top: -50%;
      left: -50%;
      width: 200%;
      height: 200%;
      background: radial-gradient(circle, ${colors.gradient} 0%, transparent 70%);
      pointer-events: none;
    }
    .content {
      position: relative;
      z-index: 1;
      display: flex;
      gap: 16px;
      align-items: flex-start;
    }
    .player-section {
      flex-shrink: 0;
      width: 140px;
    }
    .player-photo-container {
      width: 100%;
      aspect-ratio: 3/4;
      border-radius: 10px;
      overflow: hidden;
      background: linear-gradient(180deg, #2a2a2a 0%, #1a1a1a 100%);
      position: relative;
    }
    .player-photo {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center top;
    }
    .info-section {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .player-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-bottom: 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    .team-info {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    .team-logo {
      width: 32px;
      height: 32px;
      object-fit: contain;
      filter: drop-shadow(0 0 6px ${colors.primary});
    }
    .team-name {
      font-size: 9px;
      font-weight: 600;
      color: ${colors.primary};
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .player-names {
      flex: 1;
      text-align: center;
    }
    .player-nickname {
      font-size: 20px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: 0.3px;
      line-height: 1.2;
    }
    .player-nickname span {
      color: ${colors.primary};
    }
    .player-fullname {
      font-size: 13px;
      font-weight: 500;
      color: #a1a1aa;
      margin-top: 1px;
    }
    .country-flag {
      width: 28px;
      height: 21px;
      object-fit: cover;
      border-radius: 3px;
      box-shadow: 0 0 8px rgba(255,255,255,0.3);
    }
    .stats-section {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      padding: 12px;
      background: rgba(255, 255, 255, 0.03);
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }
    .stat-item {
      text-align: center;
      padding: 6px 4px;
      border-right: 1px solid rgba(255, 255, 255, 0.1);
    }
    .stat-item:last-child {
      border-right: none;
    }
    .stat-label {
      font-size: 11px;
      font-weight: 500;
      color: #a1a1aa;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      margin-bottom: 3px;
    }
    .stat-value {
      font-size: 24px;
      font-weight: 800;
      color: #ffffff;
      text-shadow: 0 0 16px ${colors.glow};
    }
    .form-section {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px;
      background: rgba(255, 255, 255, 0.03);
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }
    .form-label {
      font-size: 10px;
      font-weight: 700;
      color: ${colors.primary};
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .form-results {
      display: flex;
      gap: 6px;
    }
    .form-result {
      width: 40px;
      height: 36px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 16px;
      flex-shrink: 0;
      box-shadow: 0 3px 10px rgba(0,0,0,0.3);
    }
    .form-result.win {
      background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
      color: white;
    }
    .form-result.loss {
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
      color: white;
    }
    .cta-button {
      margin-top: 6px;
      padding: 10px 18px;
      background: linear-gradient(135deg, ${colors.gradient} 0%, rgba(255,255,255,0.05) 100%);
      border: 1px solid ${colors.primary};
      border-radius: 24px;
      text-align: center;
      font-size: 13px;
      font-weight: 600;
      color: #ffffff;
      text-decoration: none;
      display: block;
      transition: all 0.3s ease;
      box-shadow: 0 3px 10px ${colors.glow};
    }
    .cta-button:hover {
      background: linear-gradient(135deg, ${colors.gradient} 0%, rgba(255,255,255,0.1) 100%);
      border-color: ${colors.primary};
      box-shadow: 0 4px 16px ${colors.glow};
    }
    .footer-branding {
      margin-top: 8px;
      text-align: center;
      font-size: 9px;
      color: rgba(255, 255, 255, 0.3);
      letter-spacing: 1px;
    }
  </style>
</head>
<body>
  <div class="widget">
    <div class="content">
      <div class="player-section">
        <div class="player-photo-container">
          <img src="${player.photo}" alt="${player.name}" class="player-photo" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 300 400%22><rect fill=%22%232a2a2a%22 width=%22300%22 height=%22400%22/><text x=%22150%22 y=%22200%22 text-anchor=%22middle%22 fill=%22${colors.primary.replace('#', '%23')}%22 font-size=%2280%22 font-weight=%22bold%22>${player.name.charAt(0).toUpperCase()}</text></svg>'">
        </div>
      </div>
      
      <div class="info-section">
        <div class="player-header">
          <div class="team-info">
            ${teamLogo ? `<img src="${teamLogo}" alt="${player.team}" class="team-logo">` : ''}
            ${player.team && player.team !== 'Unknown' ? `<div class="team-name">${player.team}</div>` : ''}
          </div>
          <div class="player-names">
            <div class="player-nickname">${player.name.includes("'") ? player.name.replace("'", "<span>'</span>") : player.name}</div>
            ${player.fullName ? `<div class="player-fullname">${player.fullName}</div>` : ''}
          </div>
          <img src="${flagUrl}" alt="${countryCode.toUpperCase()}" class="country-flag" onerror="this.style.display='none'">
        </div>
        
        <div class="stats-section">
          <div class="stat-item">
            <div class="stat-label">K/D</div>
            <div class="stat-value">${player.stats.kd || 'N/A'}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">ADR</div>
            <div class="stat-value">${player.stats.adr || 'N/A'}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">HS</div>
            <div class="stat-value">${player.stats.headshot ? player.stats.headshot + '%' : 'N/A'}</div>
          </div>
        </div>
        
        ${player.form && player.form.length > 0 ? `
        <div class="form-section">
          <span class="form-label">FORM</span>
          <div class="form-results">
            ${player.form.map(r => `
              <div class="form-result ${r === 'W' ? 'win' : 'loss'}">${r}</div>
            `).join('')}
          </div>
        </div>
        ` : ''}
        
        ${includeLink ? `<a href="${player.url}" target="_blank" class="cta-button">View full profile on rdy.gg</a>` : ''}
      </div>
    </div>
  </div>
</body>
</html>`;
}

// Serve the frontend app
app.get('*', (req, res) => {
  const frontendPath = join(__dirname, '../frontend/dist/index.html');
  if (fs.existsSync(frontendPath)) {
    res.sendFile(frontendPath);
  } else {
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>RDY.GG Widget Generator</title>
          <style>
            body { 
              font-family: system-ui, -apple-system, sans-serif; 
              background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
              color: white;
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              margin: 0;
            }
            .container { text-align: center; padding: 40px; }
            h1 { font-size: 48px; margin-bottom: 16px; }
            p { opacity: 0.8; font-size: 18px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🎮 RDY.GG Widget Generator</h1>
            <p>Create embeddable CS2 player stats widgets</p>
            <p style="margin-top: 20px;">Backend API running on port ${PORT}</p>
          </div>
        </body>
      </html>
    `);
  }
});

app.listen(PORT, () => {
  console.log(`🚀 RDY.GG Widget API running on http://localhost:${PORT}`);
  console.log(`📊 API endpoints:`);
  console.log(`   GET /api/search?q=player_name`);
  console.log(`   GET /api/player/:id`);
  console.log(`   GET /api/widget/:id`);
  console.log(`   GET /api/widget/:id/image`);
});
