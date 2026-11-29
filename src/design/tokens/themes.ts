export type ThemeId =
  | 'midnight-arcade'
  | 'cozy-paper'
  | 'synthwave-sunset'
  | 'forest-zen'
  | 'deep-ocean';

export interface ThemeConfig {
  id: ThemeId;
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
  isDark: boolean;
  swatches: [string, string, string];
  canvas: {
    bg: string;
    bgAlt: string;
    grid: string;
    border: string;
    text: string;
    muted: string;
    accent: string;
    accentAlt: string;
    paddle: string;
    ball: string;
    hint: string;
    danger: string;
    success: string;
  };
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'midnight-arcade',
    nameVi: 'Đêm Arcade',
    nameEn: 'Midnight Arcade',
    descVi: 'Nền tối sâu thẳm kết hợp ánh sáng neon xanh lam và tím hiện đại.',
    descEn: 'Deep obsidian night paired with crisp cyan and violet arcade glow.',
    isDark: true,
    swatches: ['#0b1020', '#22d3ee', '#a855f7'],
    canvas: {
      bg: '#090e1c',
      bgAlt: '#111933',
      grid: 'rgba(148, 163, 184, 0.14)',
      border: 'rgba(34, 211, 238, 0.35)',
      text: '#f1f5f9',
      muted: '#94a3b8',
      accent: '#22d3ee',
      accentAlt: '#a855f7',
      paddle: '#38bdf8',
      ball: '#f8fafc',
      hint: '#fbbf24',
      danger: '#fb7185',
      success: '#34d399',
    },
  },
  {
    id: 'cozy-paper',
    nameVi: 'Giấy Ấm Áp',
    nameEn: 'Cozy Paper',
    descVi: 'Giao diện sáng dịu mắt như trang giấy thủ công với mực trầm ấm.',
    descEn: 'Warm handcrafted cream paper aesthetic with crisp ink contrast.',
    isDark: false,
    swatches: ['#faf6ef', '#ea580c', '#0f766e'],
    canvas: {
      bg: '#f5efe4',
      bgAlt: '#ebe1d0',
      grid: 'rgba(30, 41, 59, 0.12)',
      border: 'rgba(234, 88, 12, 0.35)',
      text: '#1e293b',
      muted: '#64748b',
      accent: '#ea580c',
      accentAlt: '#0f766e',
      paddle: '#0f766e',
      ball: '#ea580c',
      hint: '#d97706',
      danger: '#dc2626',
      success: '#15803d',
    },
  },
  {
    id: 'synthwave-sunset',
    nameVi: 'Hoàng Hôn Synth',
    nameEn: 'Synthwave Sunset',
    descVi: 'Sắc tím retro kết hợp hồng rực và vàng hoàng hôn thập niên 80.',
    descEn: 'Retro plum horizon lit by magenta, sunset coral, and electric teal.',
    isDark: true,
    swatches: ['#150924', '#f43f5e', '#fb923c'],
    canvas: {
      bg: '#120720',
      bgAlt: '#210f38',
      grid: 'rgba(244, 63, 94, 0.18)',
      border: 'rgba(251, 146, 60, 0.4)',
      text: '#fdf2f8',
      muted: '#d8b4fe',
      accent: '#f43f5e',
      accentAlt: '#fb923c',
      paddle: '#2dd4bf',
      ball: '#fde047',
      hint: '#fde047',
      danger: '#fb7185',
      success: '#2dd4bf',
    },
  },
  {
    id: 'forest-zen',
    nameVi: 'Rừng Thiền Tĩnh',
    nameEn: 'Forest Zen',
    descVi: 'Không gian xanh lá thông dịu nhẹ giúp tập trung giải đố lâu dài.',
    descEn: 'Calm moss-pine sanctuary tuned for long puzzle focus sessions.',
    isDark: true,
    swatches: ['#0a1914', '#34d399', '#eab308'],
    canvas: {
      bg: '#081510',
      bgAlt: '#10281f',
      grid: 'rgba(52, 211, 153, 0.14)',
      border: 'rgba(52, 211, 153, 0.35)',
      text: '#ecfdf5',
      muted: '#86efac',
      accent: '#34d399',
      accentAlt: '#eab308',
      paddle: '#34d399',
      ball: '#fef08a',
      hint: '#facc15',
      danger: '#f87171',
      success: '#4ade80',
    },
  },
  {
    id: 'deep-ocean',
    nameVi: 'Đại Dương Sâu',
    nameEn: 'Deep Ocean',
    descVi: 'Xanh biển thẳm mát lạnh cùng ánh phản quang ngọc bích dưới đáy biển.',
    descEn: 'Abyssal marine blues illuminated by bioluminescent aqua and seafoam.',
    isDark: true,
    swatches: ['#06131f', '#38bdf8', '#2dd4bf'],
    canvas: {
      bg: '#05111c',
      bgAlt: '#0c2236',
      grid: 'rgba(56, 189, 248, 0.15)',
      border: 'rgba(45, 212, 191, 0.35)',
      text: '#f0f9ff',
      muted: '#7dd3fc',
      accent: '#38bdf8',
      accentAlt: '#2dd4bf',
      paddle: '#2dd4bf',
      ball: '#e0f2fe',
      hint: '#fbbf24',
      danger: '#fb7185',
      success: '#34d399',
    },
  },
];

export const DEFAULT_THEME: ThemeId = 'midnight-arcade';

export function isValidTheme(value: string | null | undefined): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

export function getThemeConfig(themeId: ThemeId): ThemeConfig {
  return THEMES.find((t) => t.id === themeId) ?? THEMES[0];
}
