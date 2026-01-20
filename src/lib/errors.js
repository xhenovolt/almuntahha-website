/**
 * Centralized Error Registry
 * Defines all HTTP error responses for Al-Muntahha
 * Used across error pages, API responses, and error boundaries
 */

export const ErrorRegistry = {
  400: {
    statusCode: 400,
    title: 'Bad Request',
    description: 'The request was invalid or malformed.',
    message: 'Please check your input and try again.',
    icon: 'AlertCircle',
    suggestedAction: 'Go Home',
    suggestedActionHref: '/',
    color: 'from-yellow-400 to-orange-400',
    bgColor: 'bg-yellow-50 dark:bg-yellow-900/20',
    textColor: 'text-yellow-900 dark:text-yellow-200',
    borderColor: 'border-yellow-200 dark:border-yellow-800'
  },

  401: {
    statusCode: 401,
    title: 'Unauthorized',
    description: 'You need to be signed in to access this resource.',
    message: 'Please sign in to continue.',
    icon: 'Lock',
    suggestedAction: 'Sign In',
    suggestedActionHref: '/login',
    color: 'from-blue-400 to-cyan-400',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    textColor: 'text-blue-900 dark:text-blue-200',
    borderColor: 'border-blue-200 dark:border-blue-800'
  },

  403: {
    statusCode: 403,
    title: 'Access Denied',
    description: 'You do not have permission to access this resource.',
    message: 'This content is not available to you.',
    icon: 'Shield',
    suggestedAction: 'Go Home',
    suggestedActionHref: '/',
    color: 'from-red-400 to-pink-400',
    bgColor: 'bg-red-50 dark:bg-red-900/20',
    textColor: 'text-red-900 dark:text-red-200',
    borderColor: 'border-red-200 dark:border-red-800'
  },

  404: {
    statusCode: 404,
    title: 'Not Found',
    description: 'The page or resource you are looking for does not exist.',
    message: 'We could not find what you were looking for.',
    icon: 'Search',
    suggestedAction: 'Go Home',
    suggestedActionHref: '/',
    color: 'from-purple-400 to-indigo-400',
    bgColor: 'bg-purple-50 dark:bg-purple-900/20',
    textColor: 'text-purple-900 dark:text-purple-200',
    borderColor: 'border-purple-200 dark:border-purple-800'
  },

  500: {
    statusCode: 500,
    title: 'Server Error',
    description: 'Something went wrong on our end. Please try again later.',
    message: 'We are working to fix this issue.',
    icon: 'AlertTriangle',
    suggestedAction: 'Go Home',
    suggestedActionHref: '/',
    color: 'from-red-500 to-rose-500',
    bgColor: 'bg-red-50 dark:bg-red-900/20',
    textColor: 'text-red-900 dark:text-red-200',
    borderColor: 'border-red-200 dark:border-red-800'
  },

  501: {
    statusCode: 501,
    title: 'Not Implemented',
    description: 'This feature is not yet available.',
    message: 'We are still working on this feature.',
    icon: 'Zap',
    suggestedAction: 'Go Home',
    suggestedActionHref: '/',
    color: 'from-orange-400 to-yellow-400',
    bgColor: 'bg-orange-50 dark:bg-orange-900/20',
    textColor: 'text-orange-900 dark:text-orange-200',
    borderColor: 'border-orange-200 dark:border-orange-800'
  },

  502: {
    statusCode: 502,
    title: 'Bad Gateway',
    description: 'The service is temporarily unavailable.',
    message: 'Please check back in a few moments.',
    icon: 'Network',
    suggestedAction: 'Retry',
    suggestedActionHref: null,
    color: 'from-pink-400 to-red-400',
    bgColor: 'bg-pink-50 dark:bg-pink-900/20',
    textColor: 'text-pink-900 dark:text-pink-200',
    borderColor: 'border-pink-200 dark:border-pink-800'
  },

  503: {
    statusCode: 503,
    title: 'Service Unavailable',
    description: 'Our service is temporarily down for maintenance.',
    message: 'We will be back online shortly.',
    icon: 'Wrench',
    suggestedAction: 'Go Home',
    suggestedActionHref: '/',
    color: 'from-slate-400 to-zinc-400',
    bgColor: 'bg-slate-50 dark:bg-slate-900/20',
    textColor: 'text-slate-900 dark:text-slate-200',
    borderColor: 'border-slate-200 dark:border-slate-800'
  }
};

/**
 * Get error details by status code
 */
export function getErrorDetails(statusCode) {
  return ErrorRegistry[statusCode] || ErrorRegistry[500];
}

/**
 * Common error messages
 */
export const ErrorMessages = {
  COURSE_NOT_FOUND: 'The course you are looking for does not exist.',
  COURSE_UNPUBLISHED: 'This course is not yet available.',
  INVALID_SLUG: 'The course URL is invalid.',
  DATABASE_ERROR: 'We are having trouble connecting to our database. Please try again.',
  UNAUTHORIZED: 'You must be signed in to access this resource.',
  FORBIDDEN: 'You do not have permission to access this resource.',
  NETWORK_ERROR: 'Network connection error. Please check your internet connection.',
  TIMEOUT: 'The request took too long. Please try again.',
};
