import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useLibrary } from '../context/LibraryContext';
import { UserRole } from '../types/library';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { currentUser } = useLibrary();
  const location = useLocation();

  if (!currentUser) {
    const isStaffOnly = !allowedRoles.includes('member');
    return (
      <Navigate
        to={isStaffOnly ? '/staff/login' : '/login'}
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  if (!allowedRoles.includes(currentUser.role)) {
    const fallback =
      currentUser.role === 'admin'
        ? '/dashboard/admin'
        : currentUser.role === 'librarian'
        ? '/dashboard/librarian'
        : '/dashboard/member';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
};
