/**
 * The backend's address. A build that names none (a self-hosted instance,
 * where one address serves both) calls the address the app is open at.
 */
export const API_URL: string = import.meta.env.VITE_API_URL || window.location.origin
