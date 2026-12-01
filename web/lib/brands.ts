export const brandAssets = {
  linkedin: { src: "/linkedin.webp", width: 1024, height: 1024, invertOnDark: false },
  gmail: { src: "/gmail.svg", width: 800, height: 636, invertOnDark: false },
  meet: { src: "/google-meet.png", width: 192, height: 192, invertOnDark: false },
  calendar: { src: "/google-calendar.webp", width: 512, height: 512, invertOnDark: false },
  github: { src: "/github.svg", width: 1024, height: 1024, invertOnDark: true },
  deepseek: { src: "/deepseek.svg", width: 24, height: 24, invertOnDark: false },
} as const;

export type BrandName = keyof typeof brandAssets;
