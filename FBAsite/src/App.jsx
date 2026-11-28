import { lazy, Suspense, useEffect } from 'react'
import { Routes , Route} from 'react-router-dom'
import AnimationsLayout from './layout/AnimationsLayout/Animationslayout'
import HomeLayout from './layout/HomeLayout/Homelayout'
import HelpLayout from './layout/Help/HelpLayout'
import { trackVisitor } from './service/api'
import './App.css'

const AccountPage = lazy(() => import('./pages/Account/AccountPage.jsx'))
const AuthCallback = lazy(() => import('./pages/Account/AuthCallback.jsx'))
const Editor = lazy(() => import('./pages/Editor/Editor.jsx'))

let temporaryVisitorID;
function getVisitorID() {
    let id;
    try { id = localStorage.getItem('visitorID'); } catch { /* Storage can be disabled. */ }
    if (!id) {
      id = temporaryVisitorID ??= crypto.randomUUID();
      try { localStorage.setItem('visitorID', id); } catch { /* Keep the current session working. */ }
    }
    return id;
    
    
}

function App() {

useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    let lastVisitDate;
    try { lastVisitDate = localStorage.getItem("lastVisitDate"); } catch { /* Optional persistence. */ }

    if (lastVisitDate === today) {
        return;
    }

    const visitorId = getVisitorID();

    trackVisitor(visitorId)
        .then(data => {
            console.log("Visitor tracked:", data);

            try { localStorage.setItem("lastVisitDate", today); } catch { /* Optional persistence. */ }
        })
        .catch(error => {
            console.error(
                "Failed to track visitor after retries:",
                error
            );
        });

}, []);

  return (
    <>
    <Routes>
      <Route path='/account' element={<Suspense fallback={<p role="status">Loading account…</p>}><AccountPage /></Suspense>}/>
      <Route path='/auth/callback' element={<Suspense fallback={<p role="status">Completing sign-in…</p>}><AuthCallback /></Suspense>}/>
      <Route path='/animations' element={<AnimationsLayout />}/>
      <Route path='/' element={<HomeLayout />}/>
      <Route path='/Help' element={<HelpLayout />}/>
      <Route path='/editor' element={<Suspense fallback={<p role="status">Loading editor…</p>}><Editor /></Suspense>}/>
    </Routes>
    </>
  )
}

getVisitorID()
export default App
