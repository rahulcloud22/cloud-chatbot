import { useState, useEffect } from 'react'
import LoginPage from './pages/LoginPage'
import ChatPage from './pages/ChatPage'
import Callback from './pages/Callback'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check if we have tokens in localStorage (set by callback handler)
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser))
        setIsAuthenticated(true)
      } catch (e) {
        console.error('Error parsing saved user:', e)
        localStorage.removeItem('user')
      }
    }
    setIsLoading(false)
  }, [])

  const handleSignIn = () => {
    try {
      const clientId = import.meta.env.VITE_COGNITO_APP_CLIENT_ID
      const domain = import.meta.env.VITE_COGNITO_DOMAIN
      const redirectUri = import.meta.env.VITE_APP_REDIRECT_URI
      
      if (!clientId || !domain || !redirectUri) {
        console.error('Missing environment variables:', { clientId, domain, redirectUri })
        alert('Configuration error. Please check environment variables.')
        return
      }
      
      // Generate state for CSRF protection
      const state = Math.random().toString(36).substring(7)
      sessionStorage.setItem('oauth_state', state)
      
      // Build auth URL with proper encoding - use only configured scopes
      const params = new URLSearchParams({
        client_id: clientId,
        response_type: 'code',
        scope: 'openid email profile',
        redirect_uri: redirectUri,
        state: state
      })
      
      const authUrl = `${domain}/oauth2/authorize?${params.toString()}`
      console.log('Redirecting to:', authUrl)
      window.location.href = authUrl
    } catch (error) {
      console.error('Sign in error:', error)
      alert('Error initiating sign in. Check console.')
    }
  }

  const handleLogout = () => {
  const domain = import.meta.env.VITE_COGNITO_DOMAIN
  const clientId = import.meta.env.VITE_COGNITO_APP_CLIENT_ID
  const logoutUri = encodeURIComponent(import.meta.env.VITE_APP_LOGOUT_REDIRECT_URI)

  localStorage.removeItem("user")
  localStorage.removeItem("tokens")
  sessionStorage.removeItem("processed_code")
  setUser(null)
  setIsAuthenticated(false)

  window.location.href =
    `${domain}/logout?client_id=${clientId}&logout_uri=${logoutUri}`
}

  if (isLoading) {
    return <div className="loading-container"><p>Loading...</p></div>
  }

  const currentPath = window.location.pathname
  console.log('Current path:', currentPath, 'Auth status:', isAuthenticated)

  if (currentPath === '/callback') {
    return (
      <Callback 
        onAuthSuccess={(userData) => {
          console.log('Auth success callback:', userData)
          setUser(userData)
          setIsAuthenticated(true)
        }} 
      />
    )
  }

  if (currentPath === '/logout') {
    return <div className="loading-container"><p>You have been logged out</p></div>
  }

  return (
    <>
      {!isAuthenticated ? (
        <LoginPage onSignIn={handleSignIn} />
      ) : (
        <ChatPage currentUser={ user?.name || user?.email || user?.username} onLogout={handleLogout} />
      )}
    </>
  )
}

export default App
