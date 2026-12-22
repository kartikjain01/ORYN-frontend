import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from "react-router-dom"
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App.jsx'
import SkipLink from './components/SkipLink.jsx'
import { ProfileProvider } from "./context/ProfileContext";
import { NotificationProvider } from "./context/NotificationContext";

/* Prerendered pages ship their <title>, meta, canonical and JSON-LD in the
   static HTML (for crawlers and link previews). React renders its own
   copies via <SEO>, so drop the static ones first to avoid duplicates and
   stale tags after client-side navigation (scripts/prerender.mjs). */
document.querySelectorAll('[data-prerendered]').forEach((el) => el.remove());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <SkipLink />
        <ProfileProvider>
          <NotificationProvider>
            <App />
          </NotificationProvider>
        </ProfileProvider>
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>
)