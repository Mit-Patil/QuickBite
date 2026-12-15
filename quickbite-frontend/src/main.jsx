import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import { LiveProvider } from './live/LiveProvider.jsx';
import './styles/global.css';
import App from './App.jsx'
import { DialogProvider } from './components/DialogProvider.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LiveProvider>
          <DialogProvider>
            <App/>
          </DialogProvider>
        </LiveProvider>  
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
