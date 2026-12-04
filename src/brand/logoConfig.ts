export type MarkVariantId = 'gate' | 'pulse' | 'pass';

export type LockupMode = 'horizontal' | 'stacked' | 'symbol' | 'wordmark';

export type WordmarkCase = 'upper' | 'lower';

export type SubtitleMode = 'division' | 'slogan' | 'none';

export type DivisionName =
  | 'EVENTS'
  | 'AFTER HOURS'
  | 'NIGHTS'
  | 'LIVE'
  | 'COLLECTIVE';

export type ColorwayId =
  | 'midnight-amber'
  | 'velvet-crimson'
  | 'chalk-obsidian'
  | 'electric-cobalt';

export interface ColorwaySpec {
  id: ColorwayId;
  name: string;
  surfaceLabel: string;
  background: string;
  surface: string;
  ink: string;
  mutedInk: string;
  accent: string;
  border: string;
  isLight: boolean;
}

export interface MarkVariantSpec {
  id: MarkVariantId;
  name: string;
  discipline: string;
  rationale: string;
  angleSpec: string;
}

export type BackgroundPhotoId =
  | 'none'
  | 'warehouse'
  | 'stage'
  | 'slate'
  | 'custom';

export interface BackgroundPhotoPreset {
  id: Exclude<BackgroundPhotoId, 'none' | 'custom'>;
  name: string;
  src: string;
  alt: string;
}

export const BACKGROUND_PHOTOS: BackgroundPhotoPreset[] = [
  {
    id: 'warehouse',
    name: 'Warehouse',
    src: '/src/assets/images/afterhours_stage_crowd_1795266527035.jpg',
    alt: 'Energized late-night warehouse crowd under warm amber stage beams',
  },
  {
    id: 'stage',
    name: 'Stage Rig',
    src: '/src/assets/images/stage_laminate_backstage_1795265956946.jpg',
    alt: 'Architectural concert stage illuminated by amber spotlight beams',
  },
  {
    id: 'slate',
    name: 'Slate Vinyl',
    src: '/src/assets/images/vinyl_sleeve_studio_1795265956854.jpg',
    alt: 'Dark charcoal sleeve and vinyl record resting on slate stone',
  },
];

export interface LogoConfig {
  variant: MarkVariantId;
  lockup: LockupMode;
  wordmarkCase: WordmarkCase;
  division: DivisionName;
  subtitleMode: SubtitleMode;
  colorway: ColorwayId;
  showGrid: boolean;
  transparentExport: boolean;
  backgroundPhoto: BackgroundPhotoId;
  customPhotoUrl: string | null;
}

export const BRAND_SLOGAN = "THE NIGHT'S NOT OVER, NEITHER ARE WE";
export const BRAND_SLOGAN_PROSE = "The night's not over, neither are we.";

export const COLORWAYS: Record<ColorwayId, ColorwaySpec> = {
  'midnight-amber': {
    id: 'midnight-amber',
    name: 'Midnight & Amber',
    surfaceLabel: 'After-Hours Dark',
    background: '#09090B',
    surface: '#121216',
    ink: '#F4F4F5',
    mutedInk: '#A1A1AA',
    accent: '#F59E0B',
    border: '#27272A',
    isLight: false,
  },
  'velvet-crimson': {
    id: 'velvet-crimson',
    name: 'Velvet & Crimson',
    surfaceLabel: 'Warehouse Stage',
    background: '#0B090C',
    surface: '#151017',
    ink: '#FAF5F7',
    mutedInk: '#A8A29E',
    accent: '#FB7185',
    border: '#2B222D',
    isLight: false,
  },
  'chalk-obsidian': {
    id: 'chalk-obsidian',
    name: 'Chalk & Burnished',
    surfaceLabel: 'Flyer & Poster Print',
    background: '#F5F4EF',
    surface: '#E8E6DF',
    ink: '#111114',
    mutedInk: '#52525B',
    accent: '#B45309',
    border: '#D4D4D8',
    isLight: true,
  },
  'electric-cobalt': {
    id: 'electric-cobalt',
    name: 'Deep Night & Sky',
    surfaceLabel: 'Rooftop Set',
    background: '#070D1F',
    surface: '#0E1833',
    ink: '#F8FAFC',
    mutedInk: '#94A3B8',
    accent: '#38BDF8',
    border: '#1E293B',
    isLight: false,
  },
};

export const MARK_VARIANTS: Record<MarkVariantId, MarkVariantSpec> = {
  gate: {
    id: 'gate',
    name: 'Midnight Gate',
    discipline: 'Flagship Events & Mainstage Mark',
    rationale:
      'Twin beveled portal pillars form an unmistakable architectural H bridged by a 12-degree rising horizon bar—signaling momentum past midnight.',
    angleSpec: '12° Rising Beam · Portal Pillars',
  },
  pulse: {
    id: 'pulse',
    name: 'Pulse Crest',
    discipline: 'Club Nights, Sound Systems & Lineups',
    rationale:
      'Concentric acoustic arcs frame a sharp double-pillar H joined by a notched bass-pulse bridge built for flyers, decks, and subwoofers.',
    angleSpec: 'R46 Sound Arcs · Notched Bridge',
  },
  pass: {
    id: 'pass',
    name: 'All-Night Frame',
    discipline: 'VIP Passes, Wristbands & Stage LEDs',
    rationale:
      'A chamfered credential frame houses a heavy stencil H and centered horizon core, engineered to stay crisp on lanyards, stamps, and 4K LED walls.',
    angleSpec: '45° Pass Chamfer · Stencil Core',
  },
};

export const DIVISIONS: DivisionName[] = [
  'EVENTS',
  'AFTER HOURS',
  'NIGHTS',
  'LIVE',
  'COLLECTIVE',
];

export const DEFAULT_LOGO_CONFIG: LogoConfig = {
  variant: 'gate',
  lockup: 'horizontal',
  wordmarkCase: 'upper',
  division: 'EVENTS',
  subtitleMode: 'slogan',
  colorway: 'midnight-amber',
  showGrid: false,
  transparentExport: false,
  backgroundPhoto: 'warehouse',
  customPhotoUrl: null,
};
