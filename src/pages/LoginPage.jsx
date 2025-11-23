import '../styles/LoginPage.css'

function LoginPage({ onSignIn }) {
  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Cloud Chat</h1>
        <p className="subtitle">Sign in with AWS Cognito</p>
        
        <button
          className="login-button"
          onClick={onSignIn}
        >
          Sign-In / Sign-Up
        </button>

        {/* <p className="signup-text">Don't have an account? Click above to sign up</p> */}
      </div>
    </div>
  )
}

export default LoginPage
