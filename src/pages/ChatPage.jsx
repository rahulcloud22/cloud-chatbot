import { useState, useEffect, useRef } from 'react'
import '../styles/ChatPage.css'

const WS_URL = import.meta.env.VITE_WEBSOCKET_URL

function ChatPage({ currentUser, onLogout }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'Support Bot',
      text: 'Welcome to Cloud Chat!',
      timestamp: new Date(Date.now() - 5 * 60000)
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [connectionStatus, setConnectionStatus] = useState('disconnected')
  const wsRef = useRef(null)
  const messagesEndRef = useRef(null)

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // WebSocket Connection Setup
  useEffect(() => {
    connectWebSocket()

    return () => {
      disconnectWebSocket()
    }
  }, [])

  const connectWebSocket = () => {
    try {
      setConnectionStatus('connecting')
      const ws = new WebSocket(WS_URL)

      ws.onopen = () => {
        console.log('WebSocket connected')
        setConnectionStatus('connected')
        // Request messages when connected
        ws.send(JSON.stringify({
          action: 'getMessages'
        }))
      }

      ws.onmessage = (event) => {
        console.log('Message received:', event.data)
        const messageData = JSON.parse(event.data)
        
        // Check if this is a bulk messages response or a single message
        if (messageData.messages && Array.isArray(messageData.messages)) {
          // Initial messages load
          const welcomeMessage = {
            id: 1,
            sender: 'Support Bot',
            text: 'Welcome to Cloud Chat!',
            timestamp: new Date(Date.now() - 5 * 60000),
            hideTime: true
          }
          const formattedMessages = messageData.messages.map((msg) => ({
            id: msg.messageId,
            sender: msg.sender || msg.senderId,
            text: msg.message,
            timestamp: new Date(msg.timestamp)
          }))
          setMessages([welcomeMessage, ...formattedMessages])
        } else {
          // Single new message
          const newMessage = {
            id: messageData.messageId || Date.now(),
            sender: messageData.sender || messageData.senderId,
            text: messageData.message,
            timestamp: new Date(messageData.timestamp)
          }
          setMessages(prev => [...prev, newMessage])
        }
      }

      ws.onerror = (error) => {
        console.error('WebSocket error:', error)
        setConnectionStatus('error')
      }

      ws.onclose = () => {
        console.log('WebSocket disconnected')
        setConnectionStatus('disconnected')
      }

      wsRef.current = ws
    } catch (error) {
      console.error('Failed to connect WebSocket:', error)
      setConnectionStatus('error')
    }
  }

  const disconnectWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
      setConnectionStatus('disconnected')
    }
  }

  const handleSendMessage = () => {
    if (inputValue.trim() === '') return

    const newMessage = {
      id: messages.length + 1,
      sender: currentUser,
      text: inputValue,
      timestamp: new Date()
    }

    setMessages([...messages, newMessage])
    setInputValue('')

    // Send message through WebSocket
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        action: 'sendMessage',
        message: inputValue,
        sender: currentUser
      }))
    } else {
      console.warn('WebSocket is not connected')
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const handleLogoutClick = () => {
    onLogout()
  }

  return (
    <div className="chat-container">
      <div className="chat-card">
        {/* Header */}
        <div className="chat-header">
          <div className="header-info">
            <h1>Cloud Chat</h1>
            <p className="user-info">
              Welcome <strong>{currentUser?.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}</strong>
              <span className={`connection-status ${connectionStatus}`}>
                ● {connectionStatus}
              </span>
            </p>
          </div>
          <button className="logout-button" onClick={handleLogoutClick}>
            ← Logout
          </button>
        </div>

        {/* Messages */}
        <div className="messages-container">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`message ${msg.sender === currentUser ? 'sent' : 'received'}`}
            >
              <div className="message-content">
                <p className="message-sender">{msg.sender === currentUser ? 'You' : msg.sender}</p>
                <p className="message-text">{msg.text}</p>
                {!msg.hideTime && <span className="message-time">{formatTime(msg.timestamp)}</span>}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="input-container">
          <textarea
            className="message-input"
            placeholder="Type a message..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            rows="1"
          />
          <button
            className="send-button"
            onClick={handleSendMessage}
            disabled={!inputValue.trim()}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  )
}

export default ChatPage
