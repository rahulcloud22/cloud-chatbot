import { useEffect, useState } from 'react'

function Callback({ onAuthSuccess }) {
  const [error, setError] = useState(null)
  const [status, setStatus] = useState('Processing login...')

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Check if we've already processed this callback
        const processedCode = sessionStorage.getItem('processed_code')
        const params = new URLSearchParams(window.location.search)
        const code = params.get('code')
        
        if (processedCode === code) {
          console.log('Code already processed, skipping...')
          return
        }

        // Log the full URL for debugging
        const fullUrl = window.location.href
        console.log('Callback URL:', fullUrl)
        
        // Get the authorization code from URL
        const state = params.get('state')
        const errorParam = params.get('error')
        const errorDescription = params.get('error_description')

        console.log('Callback params:', { code, state, errorParam, errorDescription })

        // Check for Cognito error
        if (errorParam) {
          throw new Error(`Cognito error: ${errorParam} - ${errorDescription || 'No description'}`)
        }

        if (!code) {
          setStatus('Waiting for code...')
          // Wait a moment and check again (sometimes code takes a moment)
          await new Promise(resolve => setTimeout(resolve, 1000))
          
          const retryParams = new URLSearchParams(window.location.search)
          const retryCode = retryParams.get('code')
          
          if (!retryCode) {
            throw new Error('No authorization code received from Cognito. Check your redirect URI configuration.')
          }
        }

        // Mark this code as being processed
        sessionStorage.setItem('processed_code', code)

        setStatus('Exchanging code for tokens...')
        
        // Exchange code for tokens
        const clientId = import.meta.env.VITE_COGNITO_APP_CLIENT_ID
        const domain = import.meta.env.VITE_COGNITO_DOMAIN
        const redirectUri = import.meta.env.VITE_APP_REDIRECT_URI

        const tokenResponse = await fetch(`${domain}/oauth2/token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: clientId,
            code: code,
            redirect_uri: redirectUri,
          }),
        })

        if (!tokenResponse.ok) {
          const errorData = await tokenResponse.text()
          throw new Error(`Token exchange failed: ${tokenResponse.status} - ${errorData}`)
        }

        const tokens = await tokenResponse.json()
        console.log('Tokens received:', tokens)
        
        // Check if we have an access token
        const { access_token, id_token, refresh_token } = tokens
        if (!access_token) {
          throw new Error('No access token received from Cognito')
        }

        if (!id_token) {
          throw new Error('No ID token received (check openid scope)')
        }
        
        // Decode access token to get user info (no CORS issues)
        try {
          const parts = id_token.split('.')
        if (parts.length !== 3) {
          throw new Error('Invalid ID token format')
        }

        const payload = JSON.parse(atob(parts[1]))

        console.log('User payload from ID token:', payload)
          
          // Save user info and tokens
          const user = {
            email: payload.email || payload.username,
            name: payload.name || payload.preferred_username || payload.username || payload.sub,
            sub: payload.sub,
            username: payload.username
          }
          
          localStorage.setItem('user', JSON.stringify(user))
          localStorage.setItem('tokens', JSON.stringify(tokens))

          setStatus('Login successful! Redirecting...')
          
          // Call the parent callback
          if (onAuthSuccess) {
            onAuthSuccess(user)
          }
          
          // Redirect to home after a short delay
          setTimeout(() => {
            window.location.href = import.meta.env.VITE_APP_HOME_URL
          }, 500)
        } catch (decodeError) {
          console.error('Token decode error:', decodeError)
          throw new Error('Failed to decode access token: ' + decodeError.message)
        }
      } catch (err) {
        console.error('Callback error:', err)
        setError(err.message)
        setTimeout(() => {
          window.location.href = import.meta.env.VITE_APP_HOME_URL
        }, 3000)
      }
    }

    handleCallback()
  }, [])

  return (
    <div className="loading-container">
      {error ? (
        <div>
          <p style={{ color: 'red' }}>Error: {error}</p>
          <p>Redirecting to login in 3 seconds...</p>
        </div>
      ) : (
        <p>{status}</p>
      )}
    </div>
  )
}

export default Callback
