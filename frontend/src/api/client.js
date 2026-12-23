/**
 * Axios instance shared by every API call.
 * - adds the JWT from localStorage to each request
 * - reports expired sessions to the AuthContext through a callback
 *
 * Every API body has the unified shape { code, message, data } (code 0 = success).
 */
import axios from 'axios';

export const TOKEN_KEY = 'lingualink_token';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
});

// Business codes that mean "the session is not valid any more" (see backend utils/errorCodes.js).
// 40103 (wrong password) is also a 401 but must not log the user out.
const SESSION_ERROR_CODES = [40101, 40102];

let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const code = error.response?.data?.code;
    if (error.response?.status === 401 && SESSION_ERROR_CODES.includes(code) && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

/** Extracts a readable message from an API error. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error.response) {
    return 'Cannot reach the server. Check that the backend is running.';
  }
  const body = error.response.data;
  // Validation errors (40001) list the invalid fields in data
  if (body?.code === 40001 && body.data && typeof body.data === 'object') {
    return Object.values(body.data).join('. ');
  }
  return body?.message || fallback;
}

export default client;
