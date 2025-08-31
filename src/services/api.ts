const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://your-production-api.com/api' 
  : 'http://localhost:3001/api';

// Auth token management
let authToken: string | null = localStorage.getItem('authToken');

export const setAuthToken = (token: string | null) => {
  authToken = token;
  if (token) {
    localStorage.setItem('authToken', token);
  } else {
    localStorage.removeItem('authToken');
  }
};

export const getAuthToken = () => authToken;

// API request helper
const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const config: RequestInit = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
};

// Authentication API
export const authAPI = {
  login: async (username: string, password: string) => {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    
    if (response.token) {
      setAuthToken(response.token);
    }
    
    return response;
  },

  verify: async () => {
    return await apiRequest('/auth/verify');
  },

  logout: () => {
    setAuthToken(null);
  },
};

// Students API
export const studentsAPI = {
  getAll: async () => await apiRequest('/students'),
  getById: async (id: string) => await apiRequest(`/students/${id}`),
  create: async (student: any) => await apiRequest('/students', {
    method: 'POST',
    body: JSON.stringify(student),
  }),
  update: async (id: string, student: any) => await apiRequest(`/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(student),
  }),
  delete: async (id: string) => await apiRequest(`/students/${id}`, {
    method: 'DELETE',
  }),
};

// Teachers API
export const teachersAPI = {
  getAll: async () => await apiRequest('/teachers'),
  create: async (teacher: any) => await apiRequest('/teachers', {
    method: 'POST',
    body: JSON.stringify(teacher),
  }),
  update: async (id: string, teacher: any) => await apiRequest(`/teachers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(teacher),
  }),
  delete: async (id: string) => await apiRequest(`/teachers/${id}`, {
    method: 'DELETE',
  }),
  addPerformanceNote: async (id: string, note: string) => await apiRequest(`/teachers/${id}/performance-notes`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  }),
};

// Payments API
export const paymentsAPI = {
  getAll: async (filters?: { month?: number; year?: number; studentId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.month) params.append('month', filters.month.toString());
    if (filters?.year) params.append('year', filters.year.toString());
    if (filters?.studentId) params.append('studentId', filters.studentId);
    
    const endpoint = params.toString() ? `/payments?${params}` : '/payments';
    return await apiRequest(endpoint);
  },
  create: async (payment: any) => await apiRequest('/payments', {
    method: 'POST',
    body: JSON.stringify(payment),
  }),
  update: async (id: string, payment: any) => await apiRequest(`/payments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payment),
  }),
  delete: async (id: string) => await apiRequest(`/payments/${id}`, {
    method: 'DELETE',
  }),
};

// Groups API
export const groupsAPI = {
  getAll: async () => await apiRequest('/groups'),
  create: async (group: any) => await apiRequest('/groups', {
    method: 'POST',
    body: JSON.stringify(group),
  }),
  update: async (id: string, group: any) => await apiRequest(`/groups/${id}`, {
    method: 'PUT',
    body: JSON.stringify(group),
  }),
  delete: async (id: string) => await apiRequest(`/groups/${id}`, {
    method: 'DELETE',
  }),
};

// Attendance API
export const attendanceAPI = {
  getAll: async (filters?: { month?: number; year?: number; groupId?: string; teacherId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.month) params.append('month', filters.month.toString());
    if (filters?.year) params.append('year', filters.year.toString());
    if (filters?.groupId) params.append('groupId', filters.groupId);
    if (filters?.teacherId) params.append('teacherId', filters.teacherId);
    
    const endpoint = params.toString() ? `/attendance?${params}` : '/attendance';
    return await apiRequest(endpoint);
  },
  bulkSave: async (records: any[]) => await apiRequest('/attendance/bulk', {
    method: 'POST',
    body: JSON.stringify({ records }),
  }),
  getStats: async (filters?: { groupId?: string; teacherId?: string; month?: number; year?: number }) => {
    const params = new URLSearchParams();
    if (filters?.groupId) params.append('groupId', filters.groupId);
    if (filters?.teacherId) params.append('teacherId', filters.teacherId);
    if (filters?.month) params.append('month', filters.month.toString());
    if (filters?.year) params.append('year', filters.year.toString());
    
    const endpoint = params.toString() ? `/attendance/stats?${params}` : '/attendance/stats';
    return await apiRequest(endpoint);
  },
};

// AI API
export const aiAPI = {
  getDashboardAnalysis: async () => await apiRequest('/ai/dashboard-analysis', {
    method: 'POST',
  }),
  askAssistant: async (query: string) => await apiRequest('/ai/assistant', {
    method: 'POST',
    body: JSON.stringify({ query }),
  }),
  generateContent: async (topic: string, contentType: 'marketing' | 'quiz') => await apiRequest('/ai/generate-content', {
    method: 'POST',
    body: JSON.stringify({ topic, contentType }),
  }),
  analyzeStudentRisk: async (studentId: string) => await apiRequest('/ai/student-risk-analysis', {
    method: 'POST',
    body: JSON.stringify({ studentId }),
  }),
};

// Upload API
export const uploadAPI = {
  uploadReceipt: async (paymentId: string, file: File) => {
    const formData = new FormData();
    formData.append('receipt', file);

    return await fetch(`${API_BASE_URL}/uploads/receipt/${paymentId}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: formData,
    }).then(res => res.json());
  },

  uploadReport: async (title: string, description: string, uploadedBy: string, uploadedByName: string, file: File) => {
    const formData = new FormData();
    formData.append('report', file);
    formData.append('title', title);
    formData.append('description', description);
    formData.append('uploadedBy', uploadedBy);
    formData.append('uploadedByName', uploadedByName);

    return await fetch(`${API_BASE_URL}/uploads/report`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: formData,
    }).then(res => res.json());
  },

  downloadFile: async (type: string, filename: string) => {
    const response = await fetch(`${API_BASE_URL}/uploads/download/${type}/${filename}`, {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to download file');
    }
    
    return response.blob();
  },
};

// Visitors API
export const visitorsAPI = {
  getAll: async (filters?: { status?: string; source?: string }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.source) params.append('source', filters.source);
    
    const endpoint = params.toString() ? `/visitors?${params}` : '/visitors';
    return await apiRequest(endpoint);
  },
  create: async (visitor: any) => await apiRequest('/visitors', {
    method: 'POST',
    body: JSON.stringify(visitor),
  }),
  update: async (id: string, visitor: any) => await apiRequest(`/visitors/${id}`, {
    method: 'PUT',
    body: JSON.stringify(visitor),
  }),
  delete: async (id: string) => await apiRequest(`/visitors/${id}`, {
    method: 'DELETE',
  }),
  convertToStudent: async (id: string, studentData: any) => await apiRequest(`/visitors/${id}/convert`, {
    method: 'POST',
    body: JSON.stringify(studentData),
  }),
};

// Expenses API
export const expensesAPI = {
  getAll: async (filters?: { month?: number; year?: number; category?: string }) => {
    const params = new URLSearchParams();
    if (filters?.month) params.append('month', filters.month.toString());
    if (filters?.year) params.append('year', filters.year.toString());
    if (filters?.category) params.append('category', filters.category);
    
    const endpoint = params.toString() ? `/expenses?${params}` : '/expenses';
    return await apiRequest(endpoint);
  },
  create: async (expense: any) => await apiRequest('/expenses', {
    method: 'POST',
    body: JSON.stringify(expense),
  }),
  update: async (id: string, expense: any) => await apiRequest(`/expenses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(expense),
  }),
  delete: async (id: string) => await apiRequest(`/expenses/${id}`, {
    method: 'DELETE',
  }),
  approve: async (id: string) => await apiRequest(`/expenses/${id}/approve`, {
    method: 'POST',
  }),
  reject: async (id: string, reason: string) => await apiRequest(`/expenses/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  }),
};

// Marketing Campaigns API
export const campaignsAPI = {
  getAll: async () => await apiRequest('/campaigns'),
  create: async (campaign: any) => await apiRequest('/campaigns', {
    method: 'POST',
    body: JSON.stringify(campaign),
  }),
  update: async (id: string, campaign: any) => await apiRequest(`/campaigns/${id}`, {
    method: 'PUT',
    body: JSON.stringify(campaign),
  }),
  delete: async (id: string) => await apiRequest(`/campaigns/${id}`, {
    method: 'DELETE',
  }),
  getStats: async (id: string) => await apiRequest(`/campaigns/${id}/stats`),
};

// Inventory API
export const inventoryAPI = {
  getAll: async () => await apiRequest('/inventory'),
  create: async (item: any) => await apiRequest('/inventory', {
    method: 'POST',
    body: JSON.stringify(item),
  }),
  update: async (id: string, item: any) => await apiRequest(`/inventory/${id}`, {
    method: 'PUT',
    body: JSON.stringify(item),
  }),
  delete: async (id: string) => await apiRequest(`/inventory/${id}`, {
    method: 'DELETE',
  }),
  updateStock: async (id: string, quantity: number, type: 'add' | 'remove', reason: string) => 
    await apiRequest(`/inventory/${id}/stock`, {
      method: 'POST',
      body: JSON.stringify({ quantity, type, reason }),
    }),
};

// Enhanced AI API
export const enhancedAiAPI = {
  getStudentAnalytics: async (studentId: string) => 
    await apiRequest(`/ai/student/${studentId}/analytics`),
  
  getGroupAnalytics: async (groupId: string) => 
    await apiRequest(`/ai/group/${groupId}/analytics`),
  
  chat: async (message: string, context?: string) => 
    await apiRequest('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, context }),
    }),
  
  generateReport: async (reportType: string, dateFrom: string, dateTo: string, filters?: any) => 
    await apiRequest('/ai/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ reportType, dateFrom, dateTo, filters }),
    }),
  
  predictAtRiskStudents: async () => 
    await apiRequest('/ai/students/at-risk'),
};

// Enhanced Upload API
export const enhancedUploadAPI = {
  uploadSingle: async (file: File, entityType?: string, entityId?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (entityType) formData.append('entityType', entityType);
    if (entityId) formData.append('entityId', entityId);

    return await fetch(`${API_BASE_URL}/upload/single`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: formData,
    }).then(res => res.json());
  },

  uploadMultiple: async (files: File[], entityType?: string, entityId?: string) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    if (entityType) formData.append('entityType', entityType);
    if (entityId) formData.append('entityId', entityId);

    return await fetch(`${API_BASE_URL}/upload/multiple`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: formData,
    }).then(res => res.json());
  },

  uploadStudentPhoto: async (file: File, studentId: string) => {
    const formData = new FormData();
    formData.append('student_photo', file);
    formData.append('entityType', 'Student');
    formData.append('entityId', studentId);

    return await fetch(`${API_BASE_URL}/upload/student-photo`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: formData,
    }).then(res => res.json());
  },

  uploadTeacherPhoto: async (file: File, teacherId: string) => {
    const formData = new FormData();
    formData.append('teacher_photo', file);
    formData.append('entityType', 'Teacher');
    formData.append('entityId', teacherId);

    return await fetch(`${API_BASE_URL}/upload/teacher-photo`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: formData,
    }).then(res => res.json());
  },

  uploadReceipt: async (file: File, paymentId: string) => {
    const formData = new FormData();
    formData.append('receipt_file', file);
    formData.append('entityType', 'Payment');
    formData.append('entityId', paymentId);

    return await fetch(`${API_BASE_URL}/upload/receipt`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: formData,
    }).then(res => res.json());
  },

  getAllFiles: async (page = 1, limit = 10, entityType?: string, entityId?: string) => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (entityType) params.append('entityType', entityType);
    if (entityId) params.append('entityId', entityId);

    return await apiRequest(`/upload?${params}`);
  },

  downloadFile: async (fileId: string) => {
    const response = await fetch(`${API_BASE_URL}/upload/${fileId}/download`, {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('فشل في تحميل الملف');
    }
    
    return response.blob();
  },

  deleteFile: async (fileId: string) => 
    await apiRequest(`/upload/${fileId}`, {
      method: 'DELETE',
    }),

  getFileStats: async () => 
    await apiRequest('/upload/stats/overview'),
};

// Dashboard API
export const dashboardAPI = {
  getKPIs: async () => await apiRequest('/dashboard/kpis'),
  getChartData: async (chartType: string, period?: string) => {
    const params = period ? `?period=${period}` : '';
    return await apiRequest(`/dashboard/charts/${chartType}${params}`);
  },
  getRecentActivities: async () => await apiRequest('/dashboard/activities'),
  getAlerts: async () => await apiRequest('/dashboard/alerts'),
};

// Reports API
export const reportsAPI = {
  getFinancialReport: async (dateFrom: string, dateTo: string) => 
    await apiRequest(`/reports/financial?from=${dateFrom}&to=${dateTo}`),
  
  getStudentsReport: async (dateFrom: string, dateTo: string, groupId?: string) => {
    const params = new URLSearchParams();
    params.append('from', dateFrom);
    params.append('to', dateTo);
    if (groupId) params.append('groupId', groupId);
    
    return await apiRequest(`/reports/students?${params}`);
  },
  
  getAttendanceReport: async (dateFrom: string, dateTo: string, groupId?: string) => {
    const params = new URLSearchParams();
    params.append('from', dateFrom);
    params.append('to', dateTo);
    if (groupId) params.append('groupId', groupId);
    
    return await apiRequest(`/reports/attendance?${params}`);
  },
  
  getTeachersReport: async (dateFrom: string, dateTo: string) => 
    await apiRequest(`/reports/teachers?from=${dateFrom}&to=${dateTo}`),
  
  exportReport: async (reportType: string, format: 'pdf' | 'excel', filters: any) => {
    const response = await fetch(`${API_BASE_URL}/reports/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ reportType, format, filters }),
    });
    
    if (!response.ok) {
      throw new Error('فشل في تصدير التقرير');
    }
    
    return response.blob();
  },
};

// Users API (for admin management)
export const usersAPI = {
  getAll: async () => await apiRequest('/users'),
  create: async (user: any) => await apiRequest('/users', {
    method: 'POST',
    body: JSON.stringify(user),
  }),
  update: async (id: string, user: any) => await apiRequest(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(user),
  }),
  delete: async (id: string) => await apiRequest(`/users/${id}`, {
    method: 'DELETE',
  }),
  changePassword: async (id: string, currentPassword: string, newPassword: string) => 
    await apiRequest(`/users/${id}/change-password`, {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  resetPassword: async (id: string) => 
    await apiRequest(`/users/${id}/reset-password`, {
      method: 'POST',
    }),
};

