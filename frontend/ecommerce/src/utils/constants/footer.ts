// TODO: thay URL Instagram và Twitter bằng tài khoản thật; hiện trỏ về trang chủ vì chưa có link.
export const FOOTER_SOCIAL_LINKS = [
  { key: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/pdcthanh112/' },
  { key: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/pdcthanh112dev/' },
  { key: 'github', label: 'GitHub', url: 'https://github.com/pdcthanh112/CongThanhApp' },
  { key: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/' },
  { key: 'twitter', label: 'Twitter', url: 'https://x.com/' },
] as const;

export type FooterSocialKey = (typeof FOOTER_SOCIAL_LINKS)[number]['key'];

export const FOOTER_REPOSITORY_URL = 'https://github.com/pdcthanh112/CongThanhApp.git';

// TODO: dữ liệu mẫu giữ chỗ cho 2 cột giữa; khi chốt nội dung thì thay bằng link thật và đưa chữ vào src/locales.
export const FOOTER_PLACEHOLDER_COLUMNS = [
  { title: 'Lorem ipsum', items: ['Dolor sit amet', 'Consectetur', 'Adipiscing elit', 'Sed do eiusmod'] },
  { title: 'Ut labore', items: ['Et dolore magna', 'Aliqua enim', 'Minim veniam', 'Quis nostrud'] },
] as const;

export const FOOTER_CONTACT = {
  address: 'Silicon Valley, San Francisco, California, US',
  phone: '(+84) 382-722-849',
  phoneHref: 'tel:+84382722849',
  website: 'congthanhapp.com',
  websiteHref: 'https://congthanhapp.com',
  email: 'pdcthanh112.dev@gmail.com',
} as const;
