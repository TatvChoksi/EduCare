import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Video, VideoOff } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { useSocket } from '../../hooks/useSocket';
import { GlassCard } from '../../components/ui/GlassCard';

export default function LiveClassPage() {
  const socket = useSocket();
  const [searchParams] = useSearchParams();
  const localVideoRef = useRef(null);
  const streamRef = useRef(null);
  const [sessions, setSessions] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [mediaActive, setMediaActive] = useState(false);

  function stopMedia() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMediaActive(false);
  }

  useEffect(() => {
    apiClient.get('/tutor/sessions').then((res) => {
      const list = res.data?.data || [];
      setSessions(list);
      const roomParam = searchParams.get('room');
      if (roomParam) {
        const match = list.find((s) => s.roomCode === roomParam);
        if (match) joinRoom(match);
      }
    });
    return () => stopMedia();
  }, []);

  async function joinRoom(session) {
    setActiveRoom(session);
    socket?.emit('session:join', { roomCode: session.roomCode });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setMediaActive(true);
      toast.success(`Joined room ${session.roomCode}`);
    } catch {
      setMediaActive(false);
      toast.info(`Joined room ${session.roomCode} without camera/mic`);
    }
  }

  function leaveRoom() {
    stopMedia();
    setActiveRoom(null);
    toast.info('Left the classroom');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Live Study Sessions</h1>
        <p className="text-sm text-[#A1A1B5]">Join scheduled WebRTC classrooms with your Course Captain.</p>
      </div>

      {activeRoom && (
        <GlassCard hover={false} className="p-6 space-y-4 border-[#38BDF8]/40">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase text-[#34D399]">● Connected · Room {activeRoom.roomCode}</span>
              <h2 className="font-display text-lg font-bold text-white">{activeRoom.title}</h2>
            </div>
            <button onClick={leaveRoom} className="rounded-xl bg-[#FB7185] px-4 py-2 text-xs font-semibold text-white">
              Leave Classroom
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#090B18] aspect-video flex items-center justify-center">
              {mediaActive ? (
                <video ref={localVideoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
              ) : (
                <div className="text-xs text-[#71758C] flex items-center gap-2">
                  <VideoOff className="h-4 w-4" /> Camera/Mic permission not granted
                </div>
              )}
            </div>
            <div className="rounded-xl border border-white/10 bg-[#090B18] aspect-video flex items-center justify-center text-xs text-[#71758C]">
              Waiting for peers in room {activeRoom.roomCode}...
            </div>
          </div>
        </GlassCard>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sessions.length === 0 ? (
          <GlassCard hover={false} className="col-span-full p-8 text-center text-sm text-[#71758C]">
            No live sessions scheduled yet.
          </GlassCard>
        ) : (
          sessions.map((s) => (
            <GlassCard key={s._id} className="p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#38BDF8]">{s.subjectId?.name}</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 capitalize text-[#A1A1B5]">{s.status}</span>
              </div>
              <h3 className="mt-2 font-display font-bold text-white">{s.title}</h3>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-[#A1A1B5]">
                <Calendar className="h-3.5 w-3.5" /> {new Date(s.scheduledAt).toLocaleString()}
              </div>
              <button
                onClick={() => joinRoom(s)}
                disabled={s.status === 'cancelled'}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                <Video className="h-4 w-4" /> {s.status === 'cancelled' ? 'Cancelled' : 'Join Classroom'}
              </button>
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
}
