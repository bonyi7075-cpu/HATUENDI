import { BRAND_SLOGAN, type LogoConfig } from './logoConfig';
import { getSymbolShapes } from './logoGeometry';

export type MerchProductId =
  | 'hoodie'
  | 'tee'
  | 'cap'
  | 'tote'
  | 'cup'
  | 'armband';

export type MerchInkId =
  | 'amber-puff'
  | 'reflective-silver'
  | 'chalk-white'
  | 'crimson-glow';

export type MerchPlacementId = 'left-chest' | 'center-lockup' | 'tour-back';

export type MerchSize = 'S' | 'M' | 'L' | 'XL' | 'OS';

export interface MerchInkSpec {
  id: MerchInkId;
  name: string;
  finish: string;
  ink: string;
  secondaryInk: string;
}

export interface MerchOverlayGeometry {
  top: string;
  left: string;
  width: string;
  transform: string;
  compact: boolean;
  lockupMode?: 'symbol' | 'horizontal' | 'stacked';
}

export interface MerchProductSpec {
  id: MerchProductId;
  name: string;
  shortName: string;
  category: string;
  fabricSpec: string;
  price: number;
  sizes: MerchSize[];
  imageSrc: string;
  imageAlt: string;
  allowedPlacements: MerchPlacementId[];
}

export interface MerchConfig {
  productId: MerchProductId;
  inkId: MerchInkId;
  placement: MerchPlacementId;
  size: MerchSize;
  dropLine: string;
  includeSlogan: boolean;
}

export interface MerchBagItem {
  key: string;
  productId: MerchProductId;
  inkId: MerchInkId;
  placement: MerchPlacementId;
  size: MerchSize;
  unitPrice: number;
  quantity: number;
}

export const MERCH_INKS: Record<MerchInkId, MerchInkSpec> = {
  'amber-puff': {
    id: 'amber-puff',
    name: 'Sodium Amber',
    finish: 'High-Density Puff Ink',
    ink: '#F59E0B',
    secondaryInk: '#F4F4F5',
  },
  'reflective-silver': {
    id: 'reflective-silver',
    name: '3M Reflective',
    finish: 'Glass-Bead Transfer',
    ink: '#E4E4E7',
    secondaryInk: '#A1A1AA',
  },
  'chalk-white': {
    id: 'chalk-white',
    name: 'Matte Chalk',
    finish: 'Water-Based Plastisol',
    ink: '#F5F4EF',
    secondaryInk: '#F59E0B',
  },
  'crimson-glow': {
    id: 'crimson-glow',
    name: 'Velvet Crimson',
    finish: 'Soft-Hand Screenprint',
    ink: '#FB7185',
    secondaryInk: '#FAF5F7',
  },
};

export const MERCH_PLACEMENTS: { id: MerchPlacementId; label: string }[] = [
  { id: 'left-chest', label: 'Chest Crest' },
  { id: 'center-lockup', label: 'Center Lockup' },
  { id: 'tour-back', label: 'Tour Back' },
];

export const MERCH_PRODUCTS: MerchProductSpec[] = [
  {
    id: 'hoodie',
    name: 'After-Hours Heavy Hoodie',
    shortName: 'Heavy Hoodie',
    category: '480 GSM Brushed Fleece',
    fabricSpec: '480 GSM Heavyweight Fleece · Boxy Drop',
    price: 98,
    sizes: ['S', 'M', 'L', 'XL'],
    imageSrc: '/src/assets/images/merch_heavy_hoodie_1795284265018.jpg',
    imageAlt:
      'Matte black heavyweight boxy cotton pullover hoodie photographed flat on dark slate',
    allowedPlacements: ['left-chest', 'center-lockup', 'tour-back'],
  },
  {
    id: 'tee',
    name: 'Warehouse Oversized Tee',
    shortName: 'Oversized Tee',
    category: '280 GSM Combed Jersey',
    fabricSpec: '280 GSM Enzyme-Washed Jersey · Rib Collar',
    price: 48,
    sizes: ['S', 'M', 'L', 'XL'],
    imageSrc: '/src/assets/images/merch_oversized_tee_1795284265314.jpg',
    imageAlt:
      'Washed charcoal-black boxy heavyweight streetwear t-shirt flat lay on dark stone',
    allowedPlacements: ['left-chest', 'center-lockup', 'tour-back'],
  },
  {
    id: 'cap',
    name: 'Portal 6-Panel Cap',
    shortName: '6-Panel Cap',
    category: '340 GSM Brushed Twill',
    fabricSpec: '340 GSM Heavy Twill · Satin Clasp Strap',
    price: 38,
    sizes: ['OS'],
    imageSrc: '/src/assets/images/merch_structured_cap_1795284266970.jpg',
    imageAlt:
      'Matte black structured 6-panel twill baseball cap resting on a dark basalt stone block',
    allowedPlacements: ['center-lockup'],
  },
  {
    id: 'tote',
    name: '12" Vinyl Canvas Tote',
    shortName: 'Record Tote',
    category: '16 oz Waxed Canvas',
    fabricSpec: '16 oz Waxed Canvas · Holds 25× 12" LPs',
    price: 42,
    sizes: ['OS'],
    imageSrc: '/src/assets/images/merch_record_tote_1795284266176.jpg',
    imageAlt:
      'Heavy black waxed canvas vinyl record tote bag standing upright on concrete plinth',
    allowedPlacements: ['center-lockup', 'tour-back'],
  },
  {
    id: 'cup',
    name: 'After-Hours Party Cup',
    shortName: 'Party Cup',
    category: '16 oz Matte Reusable Cup',
    fabricSpec: '16 oz Double-Wall Matte Polymer · Reusable Barware',
    price: 18,
    sizes: ['OS'],
    imageSrc: '/src/assets/images/merch_party_cup_1795286448342.jpg',
    imageAlt:
      'Matte black 16oz reusable festival party cup standing upright on dark basalt stone',
    allowedPlacements: ['center-lockup', 'tour-back'],
  },
  {
    id: 'armband',
    name: 'Tactical Event Arm Bands',
    shortName: 'Arm Bands',
    category: '38 mm Woven Webbing · Pair',
    fabricSpec: '38 mm Heavy Nylon Webbing · Quick-Release Clasp',
    price: 24,
    sizes: ['OS'],
    imageSrc: '/src/assets/images/merch_arm_bands_1795286448117.jpg',
    imageAlt:
      'Pair of matte black woven nylon event arm bands with quick-release buckles on dark slate',
    allowedPlacements: ['center-lockup', 'tour-back'],
  },
];

export const DEFAULT_MERCH_CONFIG: MerchConfig = {
  productId: 'hoodie',
  inkId: 'amber-puff',
  placement: 'left-chest',
  size: 'L',
  dropLine: 'NIGHTSHIFT 04 · WAREHOUSE DROP',
  includeSlogan: true,
};

export const FREE_SHIPPING_THRESHOLD = 120;

export function getMerchProduct(productId: MerchProductId): MerchProductSpec {
  return (
    MERCH_PRODUCTS.find((p) => p.id === productId) ?? MERCH_PRODUCTS[0]
  );
}

export function normalizeConfigForProduct(
  prev: MerchConfig,
  productId: MerchProductId,
): MerchConfig {
  const product = getMerchProduct(productId);
  const placement = product.allowedPlacements.includes(prev.placement)
    ? prev.placement
    : product.allowedPlacements[0];
  const size = product.sizes.includes(prev.size) ? prev.size : product.sizes[0];
  return {
    ...prev,
    productId,
    placement,
    size,
  };
}

export function getProductOverlayGeometry(
  productId: MerchProductId,
  placement: MerchPlacementId,
): MerchOverlayGeometry {
  if (productId === 'cap') {
    return {
      top: '36%',
      left: '41%',
      width: '21%',
      transform: 'translate(-50%, -50%) rotate(-7deg) skewY(2deg)',
      compact: true,
    };
  }
  if (productId === 'tote') {
    return {
      top: '56%',
      left: '50%',
      width: placement === 'tour-back' ? '25%' : '22%',
      transform: 'translate(-50%, -50%)',
      compact: false,
    };
  }
  if (productId === 'cup') {
    return {
      top: '48%',
      left: '50%',
      width: placement === 'tour-back' ? '19%' : '16.5%',
      transform: 'translate(-50%, -50%)',
      compact: false,
      lockupMode: 'stacked',
    };
  }
  if (productId === 'armband') {
    return {
      top: '34.5%',
      left: '34%',
      width: placement === 'tour-back' ? '34%' : '30%',
      transform: 'translate(-50%, -50%)',
      compact: false,
      lockupMode: 'horizontal',
    };
  }
  if (productId === 'tee') {
    if (placement === 'left-chest') {
      return {
        top: '32%',
        left: '57.5%',
        width: '12%',
        transform: 'translate(-50%, -50%)',
        compact: true,
      };
    }
    return {
      top: placement === 'tour-back' ? '45%' : '39%',
      left: '50%',
      width: placement === 'tour-back' ? '31%' : '26%',
      transform: 'translate(-50%, -50%)',
      compact: false,
    };
  }
  // hoodie
  if (placement === 'left-chest') {
    return {
      top: '44%',
      left: '57%',
      width: '10.5%',
      transform: 'translate(-50%, -50%)',
      compact: true,
    };
  }
  return {
    top: placement === 'tour-back' ? '48%' : '45%',
    left: '50%',
    width: placement === 'tour-back' ? '26%' : '22%',
    transform: 'translate(-50%, -50%)',
    compact: false,
  };
}

export function buildBagItemKey(
  productId: MerchProductId,
  inkId: MerchInkId,
  placement: MerchPlacementId,
  size: MerchSize,
): string {
  return `${productId}:${inkId}:${placement}:${size}`;
}

export function upsertBagItem(
  items: MerchBagItem[],
  config: MerchConfig,
): MerchBagItem[] {
  const product = getMerchProduct(config.productId);
  const key = buildBagItemKey(
    config.productId,
    config.inkId,
    config.placement,
    config.size,
  );
  const existing = items.find((item) => item.key === key);
  if (existing) {
    return items.map((item) =>
      item.key === key ? { ...item, quantity: item.quantity + 1 } : item,
    );
  }
  return [
    ...items,
    {
      key,
      productId: config.productId,
      inkId: config.inkId,
      placement: config.placement,
      size: config.size,
      unitPrice: product.price,
      quantity: 1,
    },
  ];
}

export function updateBagItemQuantity(
  items: MerchBagItem[],
  key: string,
  delta: number,
): MerchBagItem[] {
  return items
    .map((item) =>
      item.key === key ? { ...item, quantity: item.quantity + delta } : item,
    )
    .filter((item) => item.quantity > 0);
}

export function calculateBagSummary(items: MerchBagItem[]): {
  itemCount: number;
  subtotal: number;
  freeShippingEligible: boolean;
  remainingForFreeShipping: number;
} {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const freeShippingEligible = subtotal >= FREE_SHIPPING_THRESHOLD;
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - subtotal,
  );
  return {
    itemCount,
    subtotal,
    freeShippingEligible,
    remainingForFreeShipping,
  };
}

export function getMerchExportFilename(
  config: MerchConfig,
  ext: 'svg' | 'png',
): string {
  return `hatuendi-merch-${config.productId}-${config.inkId}-${config.placement}.${ext}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildMerchArtworkSvgString(
  merch: MerchConfig,
  logoConfig: LogoConfig,
): string {
  const product = getMerchProduct(merch.productId);
  const ink = MERCH_INKS[merch.inkId];
  const shapes = getSymbolShapes(logoConfig.variant);
  const dropLine = (
    merch.dropLine.trim() || 'NIGHTSHIFT 04 · WAREHOUSE DROP'
  ).toUpperCase();
  const placementLabel =
    MERCH_PLACEMENTS.find((p) => p.id === merch.placement)?.label.toUpperCase() ??
    'FRONT PRINT';

  const symbolMarkup = shapes
    .map((shape) => {
      const fill =
        shape.fill === 'ink'
          ? ink.secondaryInk
          : shape.fill === 'accent'
            ? ink.ink
            : 'none';
      const stroke =
        shape.stroke === 'ink'
          ? ink.secondaryInk
          : shape.stroke === 'accent'
            ? ink.ink
            : 'none';
      const attrs = [
        `d="${shape.d}"`,
        `fill="${fill}"`,
        stroke !== 'none' ? `stroke="${stroke}"` : '',
        shape.strokeWidth ? `stroke-width="${shape.strokeWidth}"` : '',
        shape.fillRule ? `fill-rule="${shape.fillRule}"` : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `<path ${attrs} />`;
    })
    .join('\n    ');

  const sloganMarkup = merch.includeSlogan
    ? `<text x="300" y="392" text-anchor="middle" fill="${ink.ink}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="14" font-weight="600" letter-spacing="2.8">${escapeXml(BRAND_SLOGAN)}</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 540" width="600" height="540" role="img" aria-label="HATUENDI ${escapeXml(product.name)} screenprint artwork">
  <rect width="600" height="540" rx="20" fill="#09090B" />
  <rect x="20" y="20" width="560" height="500" rx="14" fill="none" stroke="#27272A" stroke-width="1.5" stroke-dasharray="6 6" />
  <text x="44" y="54" fill="#A1A1AA" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="1.6">${escapeXml(product.name.toUpperCase())} · ${escapeXml(placementLabel)}</text>
  <text x="556" y="54" text-anchor="end" fill="${ink.ink}" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="1.4">${escapeXml(ink.name.toUpperCase())}</text>

  <g transform="translate(216, 118) scale(1.4)">
    ${symbolMarkup}
  </g>
  <text x="300" y="352" text-anchor="middle" fill="${ink.secondaryInk}" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="56" font-weight="800" letter-spacing="-1.6">HATUENDI</text>
  ${sloganMarkup}

  <line x1="88" y1="428" x2="512" y2="428" stroke="#27272A" stroke-width="1.5" />
  <text x="300" y="462" text-anchor="middle" fill="${ink.secondaryInk}" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="600" letter-spacing="2.4">${escapeXml(dropLine)}</text>
  <text x="300" y="488" text-anchor="middle" fill="#A1A1AA" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="1.5">${escapeXml(product.category.toUpperCase())} · ${escapeXml(ink.finish.toUpperCase())}</text>
</svg>`;
}
