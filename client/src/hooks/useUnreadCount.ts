import { useEffect, useState, useCallback } from 'react';
import { unreadCount } from '@/api/innovator/notifications';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';

export function useUnreadCount() {
  const { isAuthenticated } = useAuth();
  const { socket } = useSocket();
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) { setCount(0); return; }
    try {
      const res = await unreadCount();
      setCount(res.count);
    } catch {}
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!socket) return;
    const onNew = () => setCount((c) => c + 1);
    socket.on('notification', onNew);
    return () => { socket.off('notification', onNew); };
  }, [socket]);

  return { count, refresh };
}