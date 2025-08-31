import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { authAPI, setAuthToken, getAuthToken } from '../services/api';
import type { User } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  hasRole: (roles: string | string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // التحقق من وجود token عند تحميل التطبيق
    const initAuth = async () => {
      const token = getAuthToken();
      if (token) {
        try {
          const response = await authAPI.verify();
          if (response.success) {
            setUser(response.user);
          } else {
            // إزالة token غير صالح
            setAuthToken(null);
          }
        } catch (error) {
          console.error('فشل في التحقق من المصادقة:', error);
          setAuthToken(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await authAPI.login(username, password);
      
      if (response.success) {
        setUser(response.user);
        setAuthToken(response.token);
        return true;
      } else {
        setError(response.error || 'فشل في تسجيل الدخول');
        return false;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'فشل في تسجيل الدخول';
      setError(errorMessage);
      console.error('خطأ في تسجيل الدخول:', error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setError(null);
    setAuthToken(null);
    authAPI.logout();
  };

  const hasRole = (roles: string | string[]): boolean => {
    if (!user) return false;
    
    if (typeof roles === 'string') {
      roles = [roles];
    }

    // Admin له صلاحية الوصول لكل شيء
    if (user.role === 'Admin') {
      return true;
    }

    return roles.includes(user.role);
  };

  const value: AuthContextType = {
    user,
    loading,
    error,
    login,
    logout,
    isAuthenticated: !!user,
    hasRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Hook للحماية من الوصول غير المصرح به
export const useRequireAuth = (requiredRoles?: string | string[]) => {
  const { user, loading, hasRole } = useAuth();

  const isAuthorized = () => {
    if (!user) return false;
    if (!requiredRoles) return true;
    return hasRole(requiredRoles);
  };

  return {
    user,
    loading,
    isAuthenticated: !!user,
    isAuthorized: isAuthorized(),
    hasRole,
  };
};

// Hook للتحقق من الصلاحيات
export const usePermissions = () => {
  const { user, hasRole } = useAuth();

  const permissions = {
    // صلاحيات الطلاب
    canViewStudents: hasRole(['Admin', 'Director', 'HeadTrainer', 'Teacher', 'Agent']),
    canCreateStudents: hasRole(['Admin', 'Director', 'HeadTrainer', 'Agent']),
    canEditStudents: hasRole(['Admin', 'Director', 'HeadTrainer', 'Agent']),
    canDeleteStudents: hasRole(['Admin', 'Director']),

    // صلاحيات المدرسين
    canViewTeachers: hasRole(['Admin', 'Director', 'HeadTrainer']),
    canCreateTeachers: hasRole(['Admin', 'Director']),
    canEditTeachers: hasRole(['Admin', 'Director', 'HeadTrainer']),
    canDeleteTeachers: hasRole(['Admin', 'Director']),

    // صلاحيات المدفوعات
    canViewPayments: hasRole(['Admin', 'Director', 'HeadTrainer', 'Agent']),
    canCreatePayments: hasRole(['Admin', 'Director', 'HeadTrainer', 'Agent']),
    canEditPayments: hasRole(['Admin', 'Director', 'HeadTrainer']),
    canDeletePayments: hasRole(['Admin', 'Director']),

    // صلاحيات الحضور
    canViewAttendance: hasRole(['Admin', 'Director', 'HeadTrainer', 'Teacher']),
    canMarkAttendance: hasRole(['Admin', 'Director', 'HeadTrainer', 'Teacher']),
    canEditAttendance: hasRole(['Admin', 'Director', 'HeadTrainer']),

    // صلاحيات المجموعات
    canViewGroups: hasRole(['Admin', 'Director', 'HeadTrainer', 'Teacher']),
    canCreateGroups: hasRole(['Admin', 'Director', 'HeadTrainer']),
    canEditGroups: hasRole(['Admin', 'Director', 'HeadTrainer']),
    canDeleteGroups: hasRole(['Admin', 'Director']),

    // صلاحيات الزوار
    canViewVisitors: hasRole(['Admin', 'Director', 'HeadTrainer', 'Agent', 'Marketer']),
    canCreateVisitors: hasRole(['Admin', 'Director', 'HeadTrainer', 'Agent', 'Marketer']),
    canEditVisitors: hasRole(['Admin', 'Director', 'HeadTrainer', 'Agent']),
    canDeleteVisitors: hasRole(['Admin', 'Director']),

    // صلاحيات التقارير
    canViewReports: hasRole(['Admin', 'Director', 'HeadTrainer']),
    canExportReports: hasRole(['Admin', 'Director', 'HeadTrainer']),

    // صلاحيات الذكاء الاصطناعي
    canUseAI: hasRole(['Admin', 'Director', 'HeadTrainer', 'Teacher', 'Agent', 'Marketer']),
    canViewAIAnalytics: hasRole(['Admin', 'Director', 'HeadTrainer']),

    // صلاحيات إدارة المستخدمين
    canViewUsers: hasRole(['Admin', 'Director']),
    canCreateUsers: hasRole(['Admin']),
    canEditUsers: hasRole(['Admin', 'Director']),
    canDeleteUsers: hasRole(['Admin']),
  };

  return {
    user,
    permissions,
    hasRole,
    isAdmin: user?.role === 'Admin',
    isDirector: user?.role === 'Director',
    isHeadTrainer: user?.role === 'HeadTrainer',
    isTeacher: user?.role === 'Teacher',
    isAgent: user?.role === 'Agent',
    isMarketer: user?.role === 'Marketer',
  };
};