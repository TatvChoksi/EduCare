import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Send } from 'lucide-react';
import apiClient from '../../api/axios';
import { useSocket } from '../../hooks/useSocket';
import { GlassCard } from '../../components/ui/GlassCard';

export default function ChatPage() {
  const { user } = useSelector((state) => state.auth);
  const socket = useSocket();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typingUser, setTypingUser] = useState('');

  useEffect(() => {
    apiClient.get('/chat/conversations').then((res) => {
      const list = res.data?.data || [];
      setConversations(list);
      if (list[0]) setActiveConv(list[0]);
    });
  }, []);

  useEffect(() => {
    if (!activeConv) return;
    apiClient.get(`/chat/messages/${activeConv._id}`).then((res) => setMessages(res.data?.data || []));
    socket?.emit('chat:join', activeConv._id);
  }, [activeConv, socket]);

  useEffect(() => {
    if (!socket) return;
    const onMsg = (msg) => {
      if (msg.conversationId === activeConv?._id) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
    };
    const onTyping = ({ name, isTyping }) => {
      setTypingUser(isTyping ? `${name} is typing...` : '');
    };
    socket.on('chat:message', onMsg);
    socket.on('chat:typing', onTyping);
    return () => {
      socket.off('chat:message', onMsg);
      socket.off('chat:typing', onTyping);
    };
  }, [socket, activeConv]);

  async function sendMessage(e) {
    e.preventDefault();
    if (!text.trim() || !activeConv) return;
    const res = await apiClient.post('/chat/messages', { conversationId: activeConv._id, text });
    const msg = res.data?.data;
    setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
    setText('');
    socket?.emit('chat:typing', { conversationId: activeConv._id, isTyping: false });
  }

  return (
    <div className="grid h-[calc(100vh-8rem)] gap-4 lg:grid-cols-4">
      <GlassCard hover={false} className="p-4 overflow-y-auto">
        <h2 className="font-display text-sm font-bold text-white">Conversations</h2>
        <div className="mt-3 space-y-2">
          {conversations.length === 0 ? (
            <p className="text-xs text-[#71758C]">No assigned conversations yet.</p>
          ) : (
            conversations.map((c) => {
              const peer = user.role === 'student' ? c.tutorId : c.studentId;
              return (
                <button
                  key={c._id}
                  onClick={() => setActiveConv(c)}
                  className={`w-full rounded-xl p-3 text-left transition ${
                    activeConv?._id === c._id ? 'bg-[#8B5CF6]/20 border border-[#8B5CF6]/40' : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">{peer?.name || 'User'}</span>
                    <span className={`h-2 w-2 rounded-full ${c.peerOnline ? 'bg-[#34D399]' : 'bg-[#71758C]'}`} />
                  </div>
                  <div className="mt-1 truncate text-xs text-[#A1A1B5]">{c.lastMessage || 'Start a conversation'}</div>
                </button>
              );
            })
          )}
        </div>
      </GlassCard>

      <GlassCard hover={false} className="lg:col-span-3 flex flex-col overflow-hidden">
        {activeConv ? (
          <>
            <div className="border-b border-white/10 px-5 py-3.5 flex items-center justify-between">
              <div className="font-display font-bold text-white">
                {(user.role === 'student' ? activeConv.tutorId?.name : activeConv.studentId?.name) || 'Chat'}
              </div>
              <span className={`text-xs ${activeConv.peerOnline ? 'text-[#34D399]' : 'text-[#71758C]'}`}>
                {activeConv.peerOnline ? '● Online' : 'Offline (messages saved)'}
              </span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {messages.map((m) => {
                const mine = String(m.senderId?._id || m.senderId) === String(user._id);
                return (
                  <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-md rounded-2xl px-4 py-2.5 text-sm ${
                        mine
                          ? 'bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] text-white'
                          : 'border border-white/10 bg-[#090B18]/80 text-[#F8FAFC]'
                      }`}
                    >
                      <div>{m.text}</div>
                      <div className={`mt-1 text-[10px] ${mine ? 'text-white/75' : 'text-[#71758C]'}`}>
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
              {typingUser && <div className="text-xs italic text-[#A1A1B5]">{typingUser}</div>}
            </div>

            <form onSubmit={sendMessage} className="border-t border-white/10 p-4 flex gap-2">
              <input
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  socket?.emit('chat:typing', { conversationId: activeConv._id, isTyping: Boolean(e.target.value) });
                }}
                placeholder="Type your message..."
                className="flex-1 rounded-xl border border-white/10 bg-[#090B18]/80 px-4 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
              />
              <button type="submit" className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2 text-white">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-[#71758C]">
            Select a conversation to start chatting.
          </div>
        )}
      </GlassCard>
    </div>
  );
}
