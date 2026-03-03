import { useState, useCallback, useEffect } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || '/api'

// Team logo URL mapping
function getTeamLogoUrl(teamName) {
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
    'Fnatic': 'https://cdn.rdy.gg/assets/teams/icons/fnatic.png',
    'Complexity': 'https://cdn.rdy.gg/assets/teams/icons/complexity.png',
    'Liquid': 'https://cdn.rdy.gg/assets/teams/icons/liquid.png',
    'FURIA': 'https://cdn.rdy.gg/assets/teams/icons/furia.png',
    'MIBR': 'https://cdn.rdy.gg/assets/teams/icons/mibr.png',
    'paiN': 'https://cdn.rdy.gg/assets/teams/icons/pain.png',
    'Eternal Fire': 'https://cdn.rdy.gg/assets/teams/icons/ef.png',
    'GamerLegion': 'https://cdn.rdy.gg/assets/teams/icons/gl.png',
    '9 Pandas': 'https://cdn.rdy.gg/assets/teams/icons/9pandas.png',
    'BetBoom': 'https://cdn.rdy.gg/assets/teams/icons/betboom.png',
    'Falcons': 'https://cdn.rdy.gg/assets/teams/icons/falcons.png',
    'Imperial': 'https://cdn.rdy.gg/assets/teams/icons/imperial.png',
    'Legacy': 'https://cdn.rdy.gg/assets/teams/icons/legacy.png',
    'RED': 'https://cdn.rdy.gg/assets/teams/icons/red.png',
    '00 Nation': 'https://cdn.rdy.gg/assets/teams/icons/00nation.png',
    'AMKAL': 'https://cdn.rdy.gg/assets/teams/icons/amkal.png',
    'HOTU': 'https://cdn.rdy.gg/assets/teams/icons/hotu.png'
  };
  return teamLogos[teamName] || '';
}

function App() {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [selectedPlayer, setSelectedPlayer] = useState(null)
  const [playerData, setPlayerData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [colorVariant, setColorVariant] = useState('red')
  const [activeTab, setActiveTab] = useState('image')
  const [copied, setCopied] = useState(false)
  const [includeLink, setIncludeLink] = useState(true)
  const [widgetHtml, setWidgetHtml] = useState('')

  // Debounced search
  const searchPlayers = useCallback(async (query) => {
    if (query.length < 2) {
      setSearchResults([])
      return
    }

    try {
      const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`)
      const data = await res.json()
      setSearchResults(data.players)
    } catch (err) {
      console.error('Search error:', err)
    }
  }, [])

  const handleSearchChange = (e) => {
    const value = e.target.value
    setSearchQuery(value)
    setPlayerData(null)
    setSelectedPlayer(null)
    setError(null)
    setWidgetHtml('')
    searchPlayers(value)
  }

  const selectPlayer = async (player) => {
    setSelectedPlayer(player)
    setSearchResults([])
    setSearchQuery('')
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`${API_BASE}/player/${player.id}`)
      const data = await res.json()
      
      if (data.error || data.name === '404') {
        throw new Error(`Player "${player.name}" not found on rdy.gg. The player ID may have changed.`)
      }
      
      // Check if we have any stats
      if (!data.stats.kd && !data.stats.adr && !data.stats.headshot) {
        throw new Error(`No stats available for "${player.name}". The player profile may be incomplete.`)
      }
      
      setPlayerData(data)
    } catch (err) {
      setError(err.message)
      setPlayerData(null)
    } finally {
      setLoading(false)
    }
  }

  // Fetch widget HTML when player or color changes
  useEffect(() => {
    if (!selectedPlayer) return

    const fetchWidgetHtml = async () => {
      try {
        const res = await fetch(`${API_BASE}/widget/${selectedPlayer.id}?color=${colorVariant}`)
        const html = await res.text()
        setWidgetHtml(html)
      } catch (err) {
        console.error('Error fetching widget HTML:', err)
      }
    }

    fetchWidgetHtml()
  }, [selectedPlayer, colorVariant])

  const getEmbedCode = () => {
    if (!selectedPlayer) return ''

    const profileUrl = playerData?.url || `https://rdy.gg/en/cs2/players/${selectedPlayer.id}`
    const imageUrl = `${window.location.origin}/img/${selectedPlayer.id}_${colorVariant}.webp`
    const widgetUrl = `${window.location.origin}/api/widget/${selectedPlayer.id}?color=${colorVariant}`

    if (activeTab === 'image') {
      const img = `<img src="${imageUrl}" alt="${selectedPlayer.name} Stats Widget">`
      return includeLink ? `<a href="${profileUrl}" target="_blank">${img}</a>` : img
    } else if (activeTab === 'url') {
      return imageUrl
    } else if (activeTab === 'iframe') {
      const iframe = `<iframe src="${widgetUrl}" width="580" height="380" frameborder="0" allowfullscreen></iframe>`
      return includeLink ? `<a href="${profileUrl}" target="_blank">${iframe}</a>` : iframe
    }
    return ''
  }

  const copyToClipboard = async () => {
    const code = getEmbedCode()
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadImage = async () => {
    if (!selectedPlayer) return

    try {
      const res = await fetch(`${API_BASE}/widget/${selectedPlayer.id}/image?color=${colorVariant}`)
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${selectedPlayer.name}-widget-${colorVariant}.webp`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Download error:', err)
    }
  }

  const regenerateImage = async () => {
    if (!selectedPlayer) return

    try {
      setLoading(true)
      await fetch(`${API_BASE}/widget/${selectedPlayer.id}/image?color=${colorVariant}&regenerate=true`)
      setLoading(false)
    } catch (err) {
      console.error('Regenerate error:', err)
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🎮 RDY.GG Widget Generator</h1>
        <p>Create embeddable CS2 player stats widgets for your articles</p>
      </header>

      <section className="search-section">
        <div className="search-box">
          <input
            type="text"
            className="search-input"
            placeholder="Search for a player (e.g., ZywOo, s1mple, NiKo, Brollan)..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
          <span className="search-icon">🔍</span>
        </div>

        {searchResults.length > 0 && (
          <div className="search-results">
            {searchResults.map(player => (
              <div
                key={player.id}
                className="search-result-item"
                onClick={() => selectPlayer(player)}
              >
                <div className="player-avatar-small">
                  {player.name.charAt(0)}
                </div>
                <div className="player-info">
                  <div className="player-name">{player.name}</div>
                  <div className="player-team">{player.team}</div>
                  {player.fullName && player.fullName !== player.name && (
                    <div className="player-fullname">{player.fullName}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading player data...</p>
        </div>
      )}

      {error && (
        <div className="error">
          <p>⚠️ {error}</p>
        </div>
      )}

      {playerData && selectedPlayer && (
        <section className="widget-section">
          <div className="widget-header">
            <h2>Widget Preview</h2>
            <div className="widget-actions">
              <div className="color-variant-selector">
                <button
                  className={`color-btn ${colorVariant === 'red' ? 'active' : ''}`}
                  onClick={() => setColorVariant('red')}
                  style={{ background: '#dc2626' }}
                  title="Red"
                ></button>
                <button
                  className={`color-btn ${colorVariant === 'green' ? 'active' : ''}`}
                  onClick={() => setColorVariant('green')}
                  style={{ background: '#22c55e' }}
                  title="Green"
                ></button>
                <button
                  className={`color-btn ${colorVariant === 'grey' ? 'active' : ''}`}
                  onClick={() => setColorVariant('grey')}
                  style={{ background: '#6b7280' }}
                  title="Grey"
                ></button>
              </div>
              <button className="btn btn-secondary" onClick={regenerateImage}>
                🔄 Regenerate
              </button>
              <button className="btn btn-success" onClick={downloadImage}>
                📥 Download WebP
              </button>
            </div>
          </div>

          {/* NEW WIDGET DESIGN - Matching reference image */}
          <div className="widget-preview" style={{ padding: 0, background: 'transparent', border: 'none' }}>
            <div className="new-widget-container">
              <div className={`new-widget color-${colorVariant}`}>
                <div className="new-widget-content">
                  {/* Player Photo Section */}
                  <div className="new-player-section">
                    <div className="new-player-photo-container">
                      <img
                        src={playerData.photo}
                        alt={playerData.name}
                        className="new-player-photo"
                        onError={(e) => {
                          e.target.src = `data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 300 400%22><rect fill=%22%232a2a2a%22 width=%22300%22 height=%22400%22/><text x=%22150%22 y=%22200%22 text-anchor=%22middle%22 fill=%22%23dc2626%22 font-size=%2280%22 font-weight=%22bold%22>${playerData.name.charAt(0).toUpperCase()}</text></svg>`
                        }}
                      />
                    </div>
                  </div>
                  
                  {/* Info Section */}
                  <div className="new-info-section">
                    {/* Player Header */}
                    <div className="new-player-header">
                      <div className="new-team-info">
                        <img
                          src={playerData.teamLogo || getTeamLogoUrl(playerData.team)}
                          alt={playerData.team}
                          className="new-team-logo"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                        {playerData.team && playerData.team !== 'Unknown' && (
                          <div className="new-team-name">{playerData.team}</div>
                        )}
                      </div>
                      <div className="new-player-names">
                        <div className="new-player-nickname">
                          {playerData.name.includes("'") 
                            ? playerData.name.split("'")[0] + <span>'</span> + playerData.name.split("'")[1]
                            : playerData.name}
                        </div>
                        {playerData.fullName && (
                          <div className="new-player-fullname">{playerData.fullName}</div>
                        )}
                      </div>
                      <img 
                        src={`https://flagcdn.com/32x24/${playerData.countryCode || 'us'}.png`} 
                        alt="Flag" 
                        className="new-country-flag"
                        onError={(e) => { e.target.style.display = 'none' }}
                      />
                    </div>
                    
                    {/* Stats Section */}
                    <div className="new-stats-section">
                      <div className="new-stat-item">
                        <div className="new-stat-label">K/D</div>
                        <div className="new-stat-value">{playerData.stats.kd || 'N/A'}</div>
                      </div>
                      <div className="new-stat-item">
                        <div className="new-stat-label">ADR</div>
                        <div className="new-stat-value">{playerData.stats.adr || 'N/A'}</div>
                      </div>
                      <div className="new-stat-item">
                        <div className="new-stat-label">HS</div>
                        <div className="new-stat-value">{playerData.stats.headshot ? playerData.stats.headshot + '%' : 'N/A'}</div>
                      </div>
                    </div>
                    
                    {/* Form Section */}
                    {playerData.form && playerData.form.length > 0 && (
                      <div className="new-form-section">
                        <span className="new-form-label">FORM</span>
                        <div className="new-form-results">
                          {playerData.form.map((result, i) => (
                            <div
                              key={i}
                              className={`new-form-result ${result === 'W' ? 'win' : 'loss'}`}
                            >
                              {result}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* CTA Button */}
                    <a href={playerData.url} target="_blank" rel="noopener noreferrer" className="new-cta-button">
                      View full profile on rdy.gg
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Embed Code Section */}
          <div className="embed-section">
            <h3>📋 Embed Code</h3>
            
            <div className="code-tabs">
              <button
                className={`code-tab ${activeTab === 'image' ? 'active' : ''}`}
                onClick={() => setActiveTab('image')}
              >
                Image
              </button>
              <button
                className={`code-tab ${activeTab === 'url' ? 'active' : ''}`}
                onClick={() => setActiveTab('url')}
              >
                URL
              </button>
              <button
                className={`code-tab ${activeTab === 'iframe' ? 'active' : ''}`}
                onClick={() => setActiveTab('iframe')}
              >
                iframe
              </button>
              <div className="embed-actions">
                {activeTab !== 'url' && (
                  <label className="link-toggle">
                    <input
                      type="checkbox"
                      checked={includeLink}
                      onChange={(e) => setIncludeLink(e.target.checked)}
                    />
                    <span>Include link</span>
                  </label>
                )}
                <button className="copy-btn-small" onClick={copyToClipboard}>
                  {copied ? '✓ Copied!' : '📋 Copy'}
                </button>
              </div>
            </div>

            <div className="code-block">
              <pre><code>{getEmbedCode()}</code></pre>
            </div>
          </div>
        </section>
      )}

      {!playerData && !loading && (
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '60px' }}>
          <p style={{ fontSize: '18px' }}>👆 Search for a player to generate a widget</p>
          <p style={{ marginTop: '8px', fontSize: '14px' }}>
            Try: ZywOo, s1mple, NiKo, donk, m0NESY
          </p>
        </div>
      )}
    </div>
  )
}

export default App
