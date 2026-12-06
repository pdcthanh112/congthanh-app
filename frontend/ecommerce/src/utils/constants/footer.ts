export const FOOTER_SOCIAL_LINKS = [
  { key: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/pdcthanh112/' },
  { key: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/pdcthanh112dev/' },
  { key: 'github', label: 'GitHub', url: 'https://github.com/pdcthanh112/CongThanhApp' },
] as const;

export type FooterSocialKey = (typeof FOOTER_SOCIAL_LINKS)[number]['key'];

export const FOOTER_REPOSITORY_URL = 'https://github.com/pdcthanh112/CongThanhApp.git';

export const FOOTER_BACKEND_STACK = ['Java Spring', 'NodeJS', 'Python Django', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch'] as const;
export const FOOTER_FRONTEND_STACK = ['React', 'Next.js', 'Angular', 'Flutter', 'React Native', 'AWS', 'Firebase'] as const;

export const FOOTER_CONTACT = {
  address: 'Silicon Valley, San Francisco, California, US',
  phone: '(+84) 382-722-849',
  phoneHref: 'tel:+84382722849',
  website: 'congthanhapp.com',
  websiteHref: 'https://congthanhapp.com',
  email: 'pdcthanh112.dev@gmail.com',
} as const;
