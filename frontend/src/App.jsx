import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import apiClient from './api/axios';
import { clearCredentials, setAuthLoading, setCredentials } from './features/auth/authSlice';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(setAuthLoading(true));
    apiClient
      .get('/auth/me')
      .then((res) => {
        dispatch(setCredentials(res.data?.data?.user || null));
      })
      .catch(() => {
        dispatch(clearCredentials());
      })
      .finally(() => {
        dispatch(setAuthLoading(false));
      });
  }, [dispatch]);

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Toaster theme="dark" richColors position="top-right" />
        <AppRoutes />
      </BrowserRouter>
    </MotionConfig>
  );
}
