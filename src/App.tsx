import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { LibraryProvider } from './context/LibraryContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { DigitalCollectionPage } from './pages/DigitalCollectionPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { DigitalReaderPage } from './pages/DigitalReaderPage';
import { AboutPage } from './pages/AboutPage';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  StaffLoginPage,
} from './pages/AuthPages';
import { MemberDashboard } from './pages/MemberDashboard';
import { LibrarianDashboard } from './pages/LibrarianDashboard';
import { AdminDashboard } from './pages/AdminDashboard';

export default function App() {
  return (
    <LanguageProvider>
      <LibraryProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <Layout>
                  <HomePage />
                </Layout>
              }
            />
            <Route
              path="/catalog"
              element={
                <Layout>
                  <CatalogPage />
                </Layout>
              }
            />
            <Route
              path="/digital"
              element={
                <Layout>
                  <DigitalCollectionPage />
                </Layout>
              }
            />
            <Route
              path="/book/:id"
              element={
                <Layout>
                  <BookDetailPage />
                </Layout>
              }
            />
            <Route
              path="/reader/:bookId/:fileId?"
              element={
                <Layout hideFooter>
                  <DigitalReaderPage />
                </Layout>
              }
            />
            <Route
              path="/about"
              element={
                <Layout>
                  <AboutPage />
                </Layout>
              }
            />
            <Route
              path="/login"
              element={
                <Layout>
                  <LoginPage />
                </Layout>
              }
            />
            <Route
              path="/staff/login"
              element={
                <Layout>
                  <StaffLoginPage />
                </Layout>
              }
            />
            <Route
              path="/register"
              element={
                <Layout>
                  <RegisterPage />
                </Layout>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <Layout>
                  <ForgotPasswordPage />
                </Layout>
              }
            />

            {/* Role-Protected Dashboards Inside One Unified Website */}
            <Route
              path="/dashboard/member"
              element={
                <ProtectedRoute allowedRoles={['member', 'librarian', 'admin']}>
                  <Layout>
                    <MemberDashboard />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/librarian"
              element={
                <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                  <Layout>
                    <LibrarianDashboard />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <Layout>
                    <AdminDashboard />
                  </Layout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </LibraryProvider>
    </LanguageProvider>
  );
}
