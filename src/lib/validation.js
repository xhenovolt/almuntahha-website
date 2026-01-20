/**
 * INPUT VALIDATION & SANITIZATION UTILITIES
 * Comprehensive validation for all user inputs
 * XSS and SQL injection prevention
 */

// Email regex pattern
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// URL regex pattern
const URL_REGEX = /^https?:\/\/.+/i;

// Slug regex pattern (alphanumeric, hyphens, underscores)
const SLUG_REGEX = /^[a-z0-9_-]+$/i;

// YouTube URL regex
const YOUTUBE_REGEX = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/i;

// Vimeo URL regex
const VIMEO_REGEX = /(?:vimeo\.com\/)(\d+)/;

/**
 * Validate email format
 */
export function validateEmail(email) {
  if (!email || typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Validate password strength
 * Minimum 8 chars, at least 1 uppercase, 1 number
 */
export function validatePassword(password) {
  if (!password || typeof password !== 'string') return false;
  if (password.length < 8) return false;
  if (!/[A-Z]/.test(password)) return false;
  if (!/[0-9]/.test(password)) return false;
  return true;
}

/**
 * Validate URL format
 */
export function validateURL(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate slug format
 */
export function validateSlug(slug) {
  if (!slug || typeof slug !== 'string') return false;
  return SLUG_REGEX.test(slug) && slug.length > 0 && slug.length <= 255;
}

/**
 * Validate and extract YouTube video ID
 */
export function extractYouTubeId(url) {
  if (!url) return null;
  const match = url.match(YOUTUBE_REGEX);
  return match?.[1] || null;
}

/**
 * Validate and extract Vimeo video ID
 */
export function extractVimeoId(url) {
  if (!url) return null;
  const match = url.match(VIMEO_REGEX);
  return match?.[1] || null;
}

/**
/**
 * Sanitize HTML content
 * Prevents XSS attacks while allowing safe formatting
 * Uses built-in DOMPurify-like approach without external dependencies
 */
export function sanitizeHTML(html, allowedTags = null) {
  if (!html || typeof html !== 'string') return '';
  
  const defaultAllowedTags = [
    'p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'a', 'img',
    'table', 'thead', 'tbody', 'tr', 'th', 'td'
  ];
  
  const tagsToUse = allowedTags || defaultAllowedTags;
  const tagPattern = tagsToUse.map(t => `</?${t}[^>]*>`).join('|');
  
  // Remove script tags and event handlers completely
  let sanitized = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/on\w+\s*=\s*[^\s>]*/gi, '');
  
  // Keep only allowed tags
  const regex = new RegExp(`(${tagPattern}|[^<]+)`, 'gi');
  const matches = sanitized.match(regex) || [];
  
  sanitized = matches
    .map(match => {
      // Check if this is a tag
      if (match.startsWith('<')) {
        // Extract tag name
        const tagMatch = match.match(/^<\/?(\w+)/i);
        if (tagMatch) {
          const tagName = tagMatch[1].toLowerCase();
          // Keep if in allowed tags, otherwise remove
          return tagsToUse.includes(tagName) ? match : '';
        }
      }
      // Not a tag, keep as-is
      return match;
    })
    .join('')
    .trim();
  
  // Limit length
  return sanitized.substring(0, 10000);
}

/**
 * Sanitize plain text (remove all HTML)
 */
export function sanitizePlainText(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .trim()
    .substring(0, 5000); // Limit length
}

/**
 * Validate pagination parameters
 */
export function validatePagination(page, limit) {
  page = parseInt(page) || 1;
  limit = parseInt(limit) || 20;
  
  // Ensure valid ranges
  if (page < 1) page = 1;
  if (limit < 1) limit = 20;
  if (limit > 100) limit = 100; // Max 100 per page
  
  return { page, limit };
}

/**
 * Validate and normalize image URL
 */
export function validateImageURL(url) {
  if (!validateURL(url)) return null;
  
  const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
  const lowerUrl = url.toLowerCase();
  
  // Check if URL ends with valid image extension
  if (!validExtensions.some(ext => lowerUrl.includes(ext))) {
    // Allow Cloudinary and other CDN URLs without extensions
    if (!url.includes('cloudinary.com') && 
        !url.includes('unsplash.com') &&
        !url.includes('pexels.com')) {
      return null;
    }
  }
  
  return url;
}

/**
 * Validate UUID format
 */
export function validateUUID(id) {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

/**
 * Validate numeric ID (integers only)
 */
export function validateNumericId(id) {
  const parsed = parseInt(id);
  return !isNaN(parsed) && parsed > 0 && id === String(parsed);
}

/**
 * Validate required fields
 */
export function validateRequiredFields(data, requiredFields) {
  const missing = [];
  
  for (const field of requiredFields) {
    if (!data[field] && data[field] !== 0 && data[field] !== false) {
      missing.push(field);
    }
  }
  
  return {
    valid: missing.length === 0,
    missing
  };
}

/**
 * Validate JSON payload
 */
export function validateJSON(jsonString) {
  try {
    JSON.parse(jsonString);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate file type based on MIME type
 */
export function validateFileMime(mime, allowedTypes) {
  if (!mime || typeof mime !== 'string') return false;
  return allowedTypes.includes(mime);
}

/**
 * Validate file size
 */
export function validateFileSize(bytes, maxBytes) {
  return bytes > 0 && bytes <= maxBytes;
}

/**
 * Rate limiting check (in-memory, simple)
 * For production, use Redis
 */
const requestCounts = new Map();

export function checkRateLimit(key, maxRequests = 100, windowSeconds = 60) {
  const now = Date.now();
  const window = windowSeconds * 1000;
  
  if (!requestCounts.has(key)) {
    requestCounts.set(key, []);
  }
  
  const requests = requestCounts.get(key);
  
  // Remove old requests outside the window
  const validRequests = requests.filter(time => now - time < window);
  requestCounts.set(key, validRequests);
  
  if (validRequests.length >= maxRequests) {
    return false;
  }
  
  validRequests.push(now);
  return true;
}

/**
 * Clean old rate limit entries (run periodically)
 */
export function cleanupRateLimit() {
  const now = Date.now();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  
  for (const [key, requests] of requestCounts.entries()) {
    const validRequests = requests.filter(time => now - time < maxAge);
    if (validRequests.length === 0) {
      requestCounts.delete(key);
    } else {
      requestCounts.set(key, validRequests);
    }
  }
}
