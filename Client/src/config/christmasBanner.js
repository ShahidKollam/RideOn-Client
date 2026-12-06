/**
 * Seasonal Christmas banner configuration (IST / Asia/Kolkata).
 * Toggle ENABLED or adjust dates to control visibility without code changes elsewhere.
 * After the season, set ENABLED to false or delete the seasonal component + AppLayout import.
 */
export const CHRISTMAS_BANNER_CONFIG = {
  /** Master switch — when false the banner never renders */
  ENABLED: true,

  /**
   * Inclusive start (IST). Banner is hidden before this moment.
   * Format: ISO-like local IST wall time interpreted as Asia/Kolkata.
   */
  START_IST: '2026-12-01T00:00:00',

  /**
   * Inclusive end (IST). Banner is hidden after this moment.
   * Example: end of Boxing Day / New Year window.
   */
  END_IST: '2027-01-05T23:59:59',

  /** sessionStorage key for dismiss-for-this-session */
  DISMISS_KEY: 'rideon_christmas_banner_dismissed_2026',

  HEADING: 'Merry Christmas!',
  MESSAGE: 'Wishing you joyful journeys and happy rides! — Team RideOn',
}
