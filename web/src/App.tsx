import { lazy } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { PublicOnly, useAuth } from '@/features/auth'
import { AppLayout } from '@/pages/AppLayout'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { LegalPage } from '@/pages/LegalPage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OAuthCallbackPage } from '@/pages/OAuthCallbackPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { SessionExpiredPage } from '@/pages/SessionExpiredPage'
import { VerifyEmailPage } from '@/pages/VerifyEmailPage'

const BuilderPage = lazy(() => import('@/pages/BuilderPage').then((module) => ({ default: module.BuilderPage })))
const HistoryPage = lazy(() => import('@/pages/HistoryPage').then((module) => ({ default: module.HistoryPage })))
const RunDetailPage = lazy(() => import('@/pages/RunDetailPage').then((module) => ({ default: module.RunDetailPage })))
const ServicesPage = lazy(() => import('@/pages/ServicesPage').then((module) => ({ default: module.ServicesPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((module) => ({ default: module.SettingsPage })))
const WorkflowsPage = lazy(() => import('@/pages/WorkflowsPage').then((module) => ({ default: module.WorkflowsPage })))

const INDEXABLE = ['/login', '/register', '/forgot-password', '/legal/']

export default function App() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { pathname } = useLocation()
  const indexable = INDEXABLE.some((path) => (path.endsWith('/') ? pathname.startsWith(path) : pathname === path))
  return (
    <>
      {!indexable && <meta name="robots" content="noindex, nofollow" />}
      <a href="#contenu" className="skipLink">
        {t('app.skipToContent')}
      </a>
      <Routes key={user?.id ?? 'anonymous'}>
        <Route path="/" element={<Navigate to="/workflows" replace />} />
        <Route
          path="/login"
          element={
            <PublicOnly>
              <LoginPage />
            </PublicOnly>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnly>
              <RegisterPage />
            </PublicOnly>
          }
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/session-expired" element={<SessionExpiredPage />} />
        <Route path="/legal/:document" element={<LegalPage />} />
        <Route path="/oauth/:service/callback" element={<OAuthCallbackPage />} />
        <Route element={<AppLayout />}>
          <Route path="/workflows" element={<WorkflowsPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<RunDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/:section" element={<SettingsPage />} />
        </Route>
        <Route element={<AppLayout fullBleed />}>
          <Route path="/workflows/new" element={<BuilderPage />} />
          <Route path="/workflows/:id/edit" element={<BuilderPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}
