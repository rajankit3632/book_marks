export type LegalDocId =
  | 'terms'
  | 'privacy'
  | 'cookies'
  | 'disclaimer'
  | 'acceptable-use'
  | 'contact';

export interface LegalDocument {
  id: LegalDocId;
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections: {
    heading: string;
    content: string | string[];
    subsections?: { title: string; content: string | string[] }[];
  }[];
}

export const LEGAL_CONSENT_VERSION = '1.0.0';
export const LEGAL_CONSENT_STORAGE_KEY = 'bookmarks_legal_consent';
export const SUPPORT_EMAIL_CONFIG = 'support@bookmarks.example.com';
export const PRIVACY_EMAIL_CONFIG = 'privacy@bookmarks.example.com';

export interface ConsentRecord {
  version: string;
  timestamp: string;
  accepted: boolean;
}

export function getStoredLegalConsent(): ConsentRecord | null {
  try {
    const raw = localStorage.getItem(LEGAL_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveStoredLegalConsent(accepted = true): void {
  try {
    const record: ConsentRecord = {
      version: LEGAL_CONSENT_VERSION,
      timestamp: new Date().toISOString(),
      accepted,
    };
    localStorage.setItem(LEGAL_CONSENT_STORAGE_KEY, JSON.stringify(record));
  } catch (err) {
    console.error('Failed to save legal consent:', err);
  }
}

export const LEGAL_DOCUMENTS: Record<LegalDocId, LegalDocument> = {
  terms: {
    id: 'terms',
    title: 'Terms and Conditions',
    subtitle: 'Clear terms governing your use of BOOKMARKS and our services.',
    lastUpdated: 'October 9, 2026',
    sections: [
      {
        heading: '1. Acceptance of Terms',
        content: [
          'By accessing, browsing, or using the BOOKMARKS application ("the Service"), whether through Google Sign-In or Continue as Guest, you agree to be bound by these Terms and Conditions. If you do not agree to these terms, please do not use the application.',
          'These terms apply equally to authenticated Google Drive users and guest mode users accessing local storage features.',
        ],
      },
      {
        heading: '2. Description of the Service',
        content: [
          'BOOKMARKS is a client-side productivity application designed to help individuals save, organize, categorize, tag, and search their personal web bookmarks.',
          'The application operates directly in your web browser. For authenticated users, bookmarks are saved directly to your personal Google Drive account at "My Drive/bookmarks/bookmark.json". For guest users, bookmarks are saved locally on your device using browser localStorage.',
          'BOOKMARKS does not operate intermediate user databases, proprietary cloud storage servers, or centralized repositories of user links.',
        ],
      },
      {
        heading: '3. Authentication Modes and User Access',
        content: [
          'Google Sign-In: When choosing "Continue with Google", you authenticate using your existing Google account through Google Identity Services. BOOKMARKS requests minimal read/write access strictly limited to files created by this application (drive.file scope).',
          'Guest Mode: When choosing "Continue as Guest", you may use the application without providing an email, password, or Google account. Your data remains stored exclusively on the device and browser you are currently using.',
          'Transfer Option: Guest users may elect to sign in with Google at any time to transfer their locally stored guest bookmarks into Google Drive.',
        ],
      },
      {
        heading: '4. Bookmark Ownership & User Responsibility',
        content: [
          'You retain sole ownership of, and full responsibility for, all bookmarks, URLs, titles, descriptions, categories, tags, and notes that you add to the Service.',
          'You acknowledge that BOOKMARKS merely stores links on your behalf and does not review, monitor, or endorse external web content.',
          'You are responsible for ensuring that the bookmarks you save comply with applicable laws and do not infringe on the intellectual property or legal rights of third parties.',
        ],
      },
      {
        heading: '5. Service Availability and Termination',
        content: [
          'The Service is provided on an "as is" and "as available" basis. While we strive for high reliability and bug-free operation, we do not guarantee uninterrupted or error-free service.',
          'You may discontinue using the Service at any time. Authenticated users may disconnect Google Drive permissions through Google Account Security settings (myaccount.google.com/permissions). Guest users may clear their local data using the "Clear Guest Data" button in Settings.',
        ],
      },
      {
        heading: '6. Limitation of Liability',
        content: [
          'To the fullest extent permitted by applicable law, BOOKMARKS and its contributors shall not be liable for any direct, indirect, incidental, consequential, or punitive damages arising from the use of, or inability to use, the Service, including but not limited to loss of data, loss of access to external URLs, or browser data clearing.',
        ],
      },
      {
        heading: '7. Changes to the Terms',
        content: [
          'We reserve the right to modify these Terms and Conditions as needed. Updated terms will always reflect a revised "Last Updated" date. In the event of material modifications, users will be provided with an updated consent acknowledgement flow.',
        ],
      },
      {
        heading: '8. Contact Information',
        content: [
          `For questions or inquiries regarding these Terms and Conditions, please contact us at: ${SUPPORT_EMAIL_CONFIG} (Configurable project support contact).`,
        ],
      },
    ],
  },
  privacy: {
    id: 'privacy',
    title: 'Privacy Policy',
    subtitle: 'Transparent disclosures on data handling, Google Drive storage, and guest data isolation.',
    lastUpdated: 'October 9, 2026',
    sections: [
      {
        heading: '1. What Information We Collect and Process',
        content: [
          'BOOKMARKS is designed with a privacy-first, client-side architecture. We do not operate proprietary tracking servers, remote user databases, or third-party analytics pipelines.',
          'Depending on which mode you use, the following data is processed:',
        ],
        subsections: [
          {
            title: 'A. Google Sign-In Mode',
            content: [
              '• Profile Information: When you sign in with Google, Google Identity Services provides your display name, email address, and avatar image via the non-sensitive openid, userinfo.email, and userinfo.profile scopes. This information is displayed in the application header and settings to confirm your identity.',
              '• Access Token: An OAuth 2.0 access token is received directly from Google in the browser and held in runtime memory and browser sessionStorage for the current tab session only (cleared upon sign-out or closing the tab). It is used solely to authorize direct client-side requests to Google Drive APIs.',
              '• Bookmark Storage: Your bookmarks are saved in your personal Google Drive at "My Drive/Bookmarks/bookmark.json". We request only the non-sensitive, per-file "https://www.googleapis.com/auth/drive.file" scope, meaning the application can only access files and folders it creates or opens and cannot read, modify, or view any other files in your Drive.',
            ],
          },
          {
            title: 'B. Guest Mode',
            content: [
              '• No Registration: You do not provide an email, name, password, or Google account.',
              '• Local Device Storage: All bookmarks, categories, tags, and preferences created in guest mode are stored exclusively inside your browser\'s localStorage under the key "bookmarks-guest-data".',
              '• Zero Cloud Upload: No guest bookmarks are sent across the network or uploaded to Google Drive unless you explicitly choose to transfer them upon signing in.',
            ],
          },
        ],
      },
      {
        heading: '2. Google API Services User Data Policy (Limited Use)',
        content: [
          'BOOKMARKS\'s use and transfer to any other app of information received from Google APIs adheres to the Google API Services User Data Policy (https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.',
          'Google user data is accessed solely to display your signed-in profile and to read, save, and synchronize your personal bookmark file ("bookmark.json") directly between your browser and your own Google Drive. We never sell, share, or transfer Google user data to third parties or use it for advertising or AI/ML model training.',
        ],
      },
      {
        heading: '3. No Telemetry, Tracking, or Advertising',
        content: [
          '• We do not use Google Analytics, Meta Pixel, tracking pixels, or third-party advertising networks.',
          '• We do not profile your browsing habits, monitor which links you click, or monetize your bookmark data.',
          '• Favicons for bookmarked links are requested directly from Google Favicon Service or the target websites via public HTTPS endpoints.',
        ],
      },
      {
        heading: '4. Data Retention and User Control',
        content: [
          '• Total Data Ownership: You have full control over your data at all times.',
          '• Export: You can export your entire bookmark collection at any time as a standard JSON backup file.',
          '• Deletion: In Google Drive mode, you can delete individual bookmarks or delete the "bookmark.json" file from your Google Drive. In Guest mode, you can delete individual bookmarks or click "Clear Guest Data" to permanently erase local browser storage.',
          '• Disconnection: You can revoke Google OAuth permissions at any time via your Google Account Security Dashboard (https://myaccount.google.com/permissions).',
        ],
      },
      {
        heading: '5. Third-Party Services',
        content: [
          'The application integrates directly with Google Identity Services (GIS) and Google Drive API. Your interaction with Google services is governed by Google\'s Privacy Policy (https://policies.google.com/privacy) and Google Terms of Service.',
        ],
      },
      {
        heading: '6. Security Limitations',
        content: [
          'While communications with Google APIs use secure HTTPS connections and Google OAuth 2.0 standards, you are responsible for maintaining the physical security of your device, browser, and Google account credentials.',
        ],
      },
      {
        heading: '7. Privacy Inquiries',
        content: [
          `If you have questions about this Privacy Policy or your data rights, please contact: ${PRIVACY_EMAIL_CONFIG} (Configurable project privacy contact).`,
        ],
      },
    ],
  },
  cookies: {
    id: 'cookies',
    title: 'Cookie and Browser Storage Policy',
    subtitle: 'Accurate technical documentation of browser storage and session mechanisms.',
    lastUpdated: 'October 9, 2026',
    sections: [
      {
        heading: '1. Web Storage vs. Cookies',
        content: [
          'BOOKMARKS relies primarily on modern HTML5 Web Storage (localStorage and sessionStorage) rather than traditional HTTP cookies.',
          'Unlike HTTP cookies, Web Storage data is never automatically transmitted to servers on every HTTP request. Web Storage remains isolated inside your browser environment.',
        ],
      },
      {
        heading: '2. Browser Storage Keys Utilized',
        content: [
          'The application uses the following localStorage keys to provide core features:',
        ],
        subsections: [
          {
            title: 'Functional & Appearance Keys',
            content: [
              '• "bookmarks_theme": Stores your dark or light mode interface preference ("light", "dark", or "system").',
              '• "bookmarks_legal_consent": Stores your versioned agreement to Terms and Privacy Policy (timestamp and version).',
            ],
          },
          {
            title: 'Authentication & Drive Sync Keys (Google Sign-In)',
            content: [
              '• "bookmarks_oauth_user" (sessionStorage): Caches your Google user profile name, email, and avatar for the current browser tab session.',
              '• "bookmarks_oauth_access_token" & "bookmarks_oauth_expires_at" (sessionStorage): Holds the short-lived OAuth access token and expiry timestamp for the current browser tab session (cleared on sign-out or tab close).',
              '• "bookmarks_drive_folder_id" / "bookmarks_drive_file_id" / "bookmarks_drive_folder_name": Caches the verified Google Drive resource IDs for your Bookmarks folder and "bookmark.json".',
            ],
          },
          {
            title: 'Guest Mode Keys (Local Only)',
            content: [
              '• "bookmarks-guest-data": Stores the entire dataset of bookmarks created while in Guest Mode.',
              '• "bookmarks_is_guest": Flags that the current active session is running in guest mode.',
            ],
          },
        ],
      },
      {
        heading: '3. Third-Party Cookies',
        content: [
          'When you interact with Google Sign-In, Google Identity Services may set session cookies under Google\'s own domains (accounts.google.com) to authenticate your Google session. These cookies are subject to Google\'s Cookie Policy.',
          'BOOKMARKS does not set any third-party marketing, analytics, or behavioral cookies.',
        ],
      },
      {
        heading: '4. Managing and Clearing Browser Storage',
        content: [
          'You can inspect or delete these storage entries at any time via your browser developer tools (Application > Local Storage) or through your browser\'s "Clear Browsing Data" settings.',
          'Within the application, you can use the "Clear Guest Data" button in Settings to purge guest bookmarks, or click "Sign Out" to clear authentication session data.',
        ],
      },
    ],
  },
  disclaimer: {
    id: 'disclaimer',
    title: 'Disclaimer',
    subtitle: 'Important disclosures regarding external websites and service availability.',
    lastUpdated: 'October 9, 2026',
    sections: [
      {
        heading: '1. External Websites and Third-Party Links',
        content: [
          'BOOKMARKS functions solely as a personal organizational tool for saving and indexing links provided directly by the user.',
          'BOOKMARKS does not own, control, operate, verify, endorse, or guarantee the content, availability, security, accuracy, legality, or practices of any external websites or third-party domains linked in your bookmark collection.',
          'Clicking any saved bookmark opens external destinations in your browser. You access external websites entirely at your own discretion and risk.',
        ],
      },
      {
        heading: '2. No Endorsement or Affiliation',
        content: [
          'The display of domain names, site titles, or favicons in the application does not imply any partnership, sponsorship, or affiliation with the owners or operators of those external websites.',
          'Google, Google Drive, Google Identity Services, and related marks are trademarks of Google LLC. BOOKMARKS is an independent application integrating with official Google APIs.',
        ],
      },
      {
        heading: '3. "As Is" Service Provision',
        content: [
          'BOOKMARKS is provided "as is" and "as available" without warranties of any kind, whether express, implied, statutory, or otherwise. We do not warrant that the application will always meet your specific requirements, be free from defects, or experience zero downtime.',
        ],
      },
      {
        heading: '4. Data Responsibility and Backups',
        content: [
          'While Google Drive provides robust cloud resilience and our application includes automatic merge conflict protection, we strongly recommend taking regular backups of your bookmarks using the built-in "Export Bookmarks" feature.',
        ],
      },
    ],
  },
  'acceptable-use': {
    id: 'acceptable-use',
    title: 'Acceptable Use Policy',
    subtitle: 'Standards for lawful and secure utilization of the BOOKMARKS platform.',
    lastUpdated: 'October 9, 2026',
    sections: [
      {
        heading: '1. Purpose and Scope',
        content: [
          'This Acceptable Use Policy outlines prohibited conduct when using BOOKMARKS. By accessing the application, you agree to abide by these guidelines.',
        ],
      },
      {
        heading: '2. Prohibited Activities',
        content: [
          'When using BOOKMARKS, you strictly agree NOT to:',
        ],
        subsections: [
          {
            title: 'A. Malicious Content & Exploits',
            content: [
              '• Store, index, or distribute links containing malware, viruses, ransomware, trojan horses, or phishing payloads.',
              '• Attempt to inject malicious scripts, Cross-Site Scripting (XSS) vectors, or invalid payloads into bookmark title, URL, note, or tag fields.',
              '• Probe, scan, or test the vulnerability of the application or circumvent any authentication controls.',
            ],
          },
          {
            title: 'B. Unlawful & Infringing Activities',
            content: [
              '• Save or propagate links that violate local, state, national, or international laws or regulations.',
              '• Use the Service to store links facilitating fraud, harassment, illegal trafficking, or copyright infringement.',
            ],
          },
          {
            title: 'C. Abusive API & Network Usage',
            content: [
              '• Generate automated, excessive, or abusive requests against Google Drive APIs or Google Favicon endpoints.',
              '• Interfere with or disrupt the integrity or performance of the Service for other users.',
            ],
          },
        ],
      },
      {
        heading: '3. Enforcement and Compliance',
        content: [
          'We reserve the right to restrict or terminate access to the application, disallow token authorization, or report unlawful activities to appropriate authorities if violations of this Acceptable Use Policy occur.',
        ],
      },
      {
        heading: '4. Reporting Violations',
        content: [
          `If you discover security vulnerabilities or suspect abusive utilization of the application, please report it promptly to: ${SUPPORT_EMAIL_CONFIG}.`,
        ],
      },
    ],
  },
  contact: {
    id: 'contact',
    title: 'Contact and Support',
    subtitle: 'How to get assistance, configure Google credentials, and reach support.',
    lastUpdated: 'October 9, 2026',
    sections: [
      {
        heading: '1. Official Support Channel',
        content: [
          `For questions, bug reports, feature requests, or technical support, please contact our support team at:`,
          `Configurable Email: ${SUPPORT_EMAIL_CONFIG}`,
          `*Note for Project Administrators: The email address above is a configurable placeholder. To configure your production support email, update the SUPPORT_EMAIL_CONFIG constant in src/data/legalPolicies.ts.*`,
        ],
      },
      {
        heading: '2. Frequently Asked Technical Inquiries',
        content: [
          'Below are quick solutions for common questions:',
        ],
        subsections: [
          {
            title: 'A. Google OAuth "Error 401: invalid_client / unauthorized origin"',
            content: [
              'This occurs when your current browser origin is not listed in your Google Cloud Console Web Client ID. Go to Google Cloud Console > APIs & Services > Credentials > Edit your OAuth 2.0 Client ID > Add your current origin (e.g. window.location.origin) under "Authorized JavaScript origins", then save and wait 3-5 minutes.',
            ],
          },
          {
            title: 'B. Where are my bookmarks stored?',
            content: [
              'If signed in with Google: In your personal Google Drive in "My Drive/bookmarks/bookmark.json". You own the file and can download it anytime.',
              'If using Guest mode: In your local browser storage (localStorage key "bookmarks-guest-data"). It never leaves your device.',
            ],
          },
          {
            title: 'C. How do I transfer guest bookmarks to Google Drive?',
            content: [
              'Click "Sign in with Google" in Settings or in the account menu. After authenticating, a transfer dialog will ask whether you want to transfer your guest bookmarks or start fresh. Choosing "Transfer Guest Bookmarks" safely merges your guest links into Google Drive.',
            ],
          },
          {
            title: 'D. How do I back up my bookmarks?',
            content: [
              'Navigate to Settings or use the Sidebar "Export Bookmarks" button to download a complete, portable JSON backup of your bookmarks collection.',
            ],
          },
        ],
      },
      {
        heading: '3. Response Time & Availability',
        content: [
          'Support inquiries are typically reviewed within 2 business days. For urgent OAuth or Cloud project issues, please consult the Google Cloud documentation.',
        ],
      },
    ],
  },
};
