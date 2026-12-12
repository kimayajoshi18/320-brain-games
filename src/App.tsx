import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import ErrorBoundary from './components/ErrorBoundary.tsx'
import AppStateProvider from './state/AppStateProvider.tsx'
import Friends from './screens/Friends.tsx'
import Home from './screens/Home.tsx'
import Landing from './screens/Landing.tsx'
import LearningPath from './screens/LearningPath.tsx'
import Onboarding from './screens/Onboarding.tsx'
import Profile from './screens/Profile.tsx'
import Results from './screens/Results.tsx'

// The games are loaded when someone first plays one, so the first screen opens sooner.
const Play = lazy(() => import('./screens/Play.tsx'))

export default function App() {
  return (
    <ErrorBoundary>
      <AppStateProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/home" element={<Home />} />
            <Route
              path="/play/:gameId/*"
              element={
                <Suspense fallback={null}>
                  <Play />
                </Suspense>
              }
            />
            <Route path="/results" element={<Results />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/friends" element={<Friends />} />
            <Route path="/path" element={<LearningPath />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppStateProvider>
    </ErrorBoundary>
  )
}
