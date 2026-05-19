import { useState, useRef, useEffect } from 'react';
import { SendIcon, BotIcon, UserIcon, Loader2Icon, PlusIcon, MessageSquareIcon, TrashIcon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

const ChatbotPage = () => {
  const { accessToken } = useAuth();
  const AI_API_BASE_URL = import.meta.env.VITE_API_AI_URL || 'http://localhost:8004';
  
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: 'Merhaba! Ben KobERP İşletme Asistanınızım. Size nasıl yardımcı olabilirim? Stok yönetimi, finans, satış stratejileri gibi konularda sorularınızı yanıtlayabilirim.',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [showConversationList, setShowConversationList] = useState(true); // Varsayılan olarak açık
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Conversation'ları yükle
  useEffect(() => {
    if (accessToken) {
      fetchConversations();
    }
  }, [accessToken]);

  const fetchConversations = async () => {
    try {
      setIsLoadingConversations(true);
      const response = await fetch(`${AI_API_BASE_URL}/api/v1/conversations?limit=50`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) throw new Error('Konuşmalar yüklenemedi');

      const data = await response.json();
      setConversations(data.conversations || []);
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setIsLoadingConversations(false);
    }
  };

  const loadConversationMessages = async (sessionId) => {
    try {
      setIsTyping(true);
      const response = await fetch(`${AI_API_BASE_URL}/api/v1/conversations/${sessionId}/messages?limit=500`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) throw new Error('Mesajlar yüklenemedi');

      const data = await response.json();
      
      // API'den gelen mesajları UI formatına çevir
      const formattedMessages = data.messages.map(msg => ({
        id: msg.id,
        type: msg.message_type === 'user' ? 'user' : 'bot',
        text: msg.content,
        timestamp: new Date(msg.sent_at)
      }));

      setMessages(formattedMessages);
      setCurrentSessionId(sessionId);
      setShowConversationList(false);
    } catch (err) {
      console.error('Error loading messages:', err);
      setError('Mesajlar yüklenemedi');
    } finally {
      setIsTyping(false);
    }
  };

  const createNewConversation = async () => {
    try {
      const response = await fetch(`${AI_API_BASE_URL}/api/v1/conversations`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) throw new Error('Yeni konuşma oluşturulamadı');

      const data = await response.json();
      
      // Yeni konuşmayı başlat
      setCurrentSessionId(data.session_id);
      setMessages([
        {
          id: 1,
          type: 'bot',
          text: 'Merhaba! Ben KobERP İşletme Asistanınızım. Size nasıl yardımcı olabilirim?',
          timestamp: new Date()
        }
      ]);
      
      // Konuşma listesini güncelle
      await fetchConversations();
      setShowConversationList(false);
    } catch (err) {
      console.error('Error creating conversation:', err);
      setError('Yeni konuşma oluşturulamadı');
    }
  };

  const deleteConversation = async (sessionId, e) => {
    e.stopPropagation(); // Conversation'ı açmayı önle
    
    if (!window.confirm('Bu konuşmayı silmek istediğinize emin misiniz?')) return;
    
    try {
      const response = await fetch(`${AI_API_BASE_URL}/api/v1/conversations/${sessionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) throw new Error('Konuşma silinemedi');

      // Eğer silinen konuşma aktif konuşma ise, yeni konuşma başlat
      if (currentSessionId === sessionId) {
        setCurrentSessionId(null);
        setMessages([
          {
            id: 1,
            type: 'bot',
            text: 'Merhaba! Ben KobERP İşletme Asistanınızım. Size nasıl yardımcı olabilirim?',
            timestamp: new Date()
          }
        ]);
      }
      
      // Konuşma listesini güncelle
      await fetchConversations();
    } catch (err) {
      console.error('Error deleting conversation:', err);
      setError('Konuşma silinemedi');
      setTimeout(() => setError(null), 3000);
    }
  };

  const sendMessageToAI = async (question, conversationHistory) => {
    try {
      console.log('Sending message to AI:', question);
      
      const response = await fetch(`${AI_API_BASE_URL}/api/v1/chat`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          session_id: currentSessionId,
          question: question,
          conversation_history: conversationHistory || []
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || 'AI servisinden yanıt alınamadı');
      }

      const data = await response.json();
      console.log('AI response:', data);
      
      // Session ID'yi güncelle (yeni konuşma ise)
      if (data.session_id && !currentSessionId) {
        setCurrentSessionId(data.session_id);
      }
      
      return data.answer;
    } catch (err) {
      console.error('AI request error:', err);
      throw err;
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!inputMessage.trim() || !accessToken) return;

    // Kullanıcı mesajını ekle
    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const currentQuestion = inputMessage;
    setInputMessage('');
    setIsTyping(true);
    setError(null);

    try {
      // Konuşma geçmişini hazırla (son 10 mesaj)
      const conversationHistory = messages.slice(-10).map(msg => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.text
      }));

      // AI'dan yanıt al
      const aiResponse = await sendMessageToAI(currentQuestion, conversationHistory);
      
      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: aiResponse,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, botMessage]);
    } catch (err) {
      setError(err.message);
      
      // Hata mesajını chat'e ekle
      const errorMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: `Üzgünüm, bir hata oluştu: ${err.message}. Lütfen tekrar deneyin.`,
        timestamp: new Date(),
        isError: true
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
      // Konuşma listesini güncelle
      await fetchConversations();
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('tr-TR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="dashboard-root">
      <Sidebar />
      
      <div className="chatbot-layout">
        {/* Chat History Sidebar - Sol tarafta sabit */}
        <aside className={`chat-sidebar ${showConversationList ? 'chat-sidebar--open' : 'chat-sidebar--closed'}`}>
          <div className="chat-sidebar__header">
            <button
              onClick={() => setShowConversationList(!showConversationList)}
              className="chat-sidebar__toggle"
              title={showConversationList ? "Kapat" : "Aç"}
            >
              <MessageSquareIcon size={20} />
            </button>
            {showConversationList && (
              <>
                <h3 className="chat-sidebar__title">Konuşmalar</h3>
                <button
                  onClick={createNewConversation}
                  className="chat-sidebar__new-btn"
                  title="Yeni Konuşma"
                >
                  <PlusIcon size={20} />
                </button>
              </>
            )}
          </div>
          
          {showConversationList && (
            <div className="chat-sidebar__content">
              {isLoadingConversations ? (
                <div className="text-center py-8">
                  <Loader2Icon className="spinning mx-auto" size={32} />
                  <p className="text-sm text-gray-500 mt-2">Yükleniyor...</p>
                </div>
              ) : conversations.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquareIcon size={32} className="mx-auto text-gray-400" />
                  <p className="text-sm text-gray-500 mt-2">Henüz konuşma yok</p>
                </div>
              ) : (
                <div className="conversation-list">
                  {conversations.map((conv) => (
                    <div
                      key={conv.id}
                      className={`conversation-item ${currentSessionId === conv.session_id ? 'conversation-item--active' : ''}`}
                      onClick={() => loadConversationMessages(conv.session_id)}
                    >
                      <div className="conversation-item__icon">
                        <MessageSquareIcon size={16} />
                      </div>
                      <div className="conversation-item__content">
                        <div className="conversation-item__title">
                          {conv.title || 'Başlıksız Konuşma'}
                        </div>
                        <div className="conversation-item__status">
                          {conv.is_active ? (
                            <span className="badge badge-success">Aktif</span>
                          ) : (
                            <span className="badge badge-secondary">Arşiv</span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={(e) => deleteConversation(conv.session_id, e)}
                        className="conversation-item__delete"
                        title="Konuşmayı Sil"
                      >
                        <TrashIcon size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Main Chat Area */}
        <div className="chatbot-container">
          {/* Error Message */}
          {error && (
            <div className="alert alert--error" style={{ position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 1000 }}>
              <span>{error}</span>
              <button onClick={() => setError(null)} className="alert-close">
                ×
              </button>
            </div>
          )}
          
          <header className="chatbot-header">
            <div className="chatbot-header__inner">
              <div className="chatbot-header__left">
                <div className="chatbot-header__icon">
                  <BotIcon size={24} />
                </div>
                <div>
                  <h1 className="chatbot-title">AI Chatbot</h1>
                  <p className="chatbot-status">Çevrimiçi</p>
                </div>
              </div>
            </div>
          </header>

          <main className="chatbot-messages">
            <div className="chatbot-messages__inner">
              {messages.map((message) => (
                <div 
                  key={message.id} 
                  className={`chat-message ${message.type === 'user' ? 'chat-message--user' : 'chat-message--bot'}`}
                >
                  <div className="chat-message__avatar">
                    {message.type === 'bot' ? (
                      <BotIcon size={20} />
                    ) : (
                      <UserIcon size={20} />
                    )}
                  </div>
                  <div className="chat-message__content">
                    <div className="chat-message__bubble">
                      <div className="chat-message__text">
                        <ReactMarkdown>{message.text}</ReactMarkdown>
                      </div>
                    </div>
                    <span className="chat-message__time">
                      {formatTime(message.timestamp)}
                    </span>
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="chat-message chat-message--bot">
                  <div className="chat-message__avatar">
                    <BotIcon size={20} />
                  </div>
                  <div className="chat-message__content">
                    <div className="chat-message__bubble chat-message__bubble--typing">
                      <div className="typing-indicator">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </main>

          <footer className="chatbot-footer">
            <form onSubmit={handleSendMessage} className="chatbot-input-form">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Mesajınızı yazın..."
                className="chatbot-input"
                disabled={isTyping}
              />
              <button 
                type="submit" 
                className="chatbot-send-btn"
                disabled={!inputMessage.trim() || isTyping}
              >
                {isTyping ? (
                  <Loader2Icon size={20} className="spinning" />
                ) : (
                  <SendIcon size={20} />
                )}
              </button>
            </form>
          </footer>
        </div>
      </div>
    </div>
  );
};

export default ChatbotPage;
