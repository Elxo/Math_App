/**
 * Site-wide configuration. Edit this file to set the survey URL, video IDs,
 * analytics and the GitHub Pages address.
 */
export const config = {
  /** Placeholder brand name shown in the header. */
  siteName: 'MatemātikaSkaidri',
  /** Origin of the GitHub Pages site (no trailing slash). */
  site: 'https://elxo.github.io',
  /** Project page base path: "/<repo>". Use "/" for a user/custom-domain site. */
  basePath: '/Math_App',
  /** External survey form (Tally.so or Google Forms embed URL). Empty = "coming soon". */
  surveyUrl: '',
  /** YouTube video IDs (the part after "v=") per pilot subtopic. Empty = placeholder. */
  videos: {
    'trig-pilot': '',
    'log-pilot': '',
    'prob-pilot': '',
  } as Record<string, string>,
  /** Cookie-less GoatCounter analytics. Off by default. */
  analytics: {
    enabled: false,
    /** The "code" part of https://<code>.goatcounter.com */
    goatcounterCode: '',
  },
};

export type VideoKey = keyof typeof config.videos;
