import { useState } from 'react';
import {
  COLORWAYS,
  DEFAULT_LOGO_CONFIG,
  type LogoConfig,
} from './brand/logoConfig';
import {
  buildLogoSvgString,
  getBackgroundPhotoSource,
  getExportFilename,
  getLogoDimensions,
  resolveLogoStagePalette,
} from './brand/logoGeometry';
import {
  buildVipPassSvgString,
  DEFAULT_VIP_PASS_CONFIG,
  getVipPassExportFilename,
  type VipPassConfig,
} from './brand/vipPass';
import {
  buildHandTagSvgString,
  DEFAULT_HAND_TAG_CONFIG,
  getHandTagDimensions,
  getHandTagExportFilename,
  type HandTagConfig,
} from './brand/handTag';
import {
  calculateBagSummary,
  DEFAULT_MERCH_CONFIG,
  getMerchExportFilename,
  getMerchProduct,
  getProductOverlayGeometry,
  MERCH_INKS,
  updateBagItemQuantity,
  upsertBagItem,
  type MerchBagItem,
  type MerchConfig,
} from './brand/merch';
import {
  buildPromoStickerSvgString,
  DEFAULT_PROMO_STICKER_CONFIG,
  getPromoStickerDimensions,
  getPromoStickerExportFilename,
  type PromoStickerConfig,
} from './brand/promoSticker';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { ApplicationsShowcase } from './components/ApplicationsShowcase';
import { CredentialsStudio } from './components/CredentialsStudio';
import { MerchandiseStudio } from './components/MerchandiseStudio';
import { PromoStickerStudio } from './components/PromoStickerStudio';
import { Footer } from './components/Footer';

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
) {
  const imgRatio = img.width / img.height;
  const targetRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > targetRatio) {
    drawW = targetH * imgRatio;
    offsetX = -(drawW - targetW) / 2;
  } else {
    drawH = targetW / imgRatio;
    offsetY = -(drawH - targetH) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

export default function App() {
  const [config, setConfig] = useState<LogoConfig>({
    ...DEFAULT_LOGO_CONFIG,
    lockup: 'stacked',
  });
  const [passConfig, setPassConfig] = useState<VipPassConfig>(
    DEFAULT_VIP_PASS_CONFIG,
  );
  const [tagConfig, setTagConfig] = useState<HandTagConfig>(
    DEFAULT_HAND_TAG_CONFIG,
  );
  const [merchConfig, setMerchConfig] = useState<MerchConfig>(
    DEFAULT_MERCH_CONFIG,
  );
  const [stickerConfig, setStickerConfig] = useState<PromoStickerConfig>(
    DEFAULT_PROMO_STICKER_CONFIG,
  );
  const [bagItems, setBagItems] = useState<MerchBagItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const bagSummary = calculateBagSummary(bagItems);

  const notifyExport = (message: string) => {
    setExportNotice(message);
    window.setTimeout(() => {
      setExportNotice((curr) => (curr === message ? null : curr));
    }, 3000);
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notifyExport(`Saved ${filename}`);
  };

  const handleDownloadLogoPng = () => {
    const dims = getLogoDimensions(config.lockup);
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = dims.width * scale;
    canvas.height = dims.height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const photo = getBackgroundPhotoSource(config);
    const stagePalette = resolveLogoStagePalette(config);

    const svgConfig: LogoConfig = photo
      ? { ...config, transparentExport: true }
      : config;

    let svgString = buildLogoSvgString(svgConfig);
    if (photo && stagePalette.usesPhotoOverlay) {
      svgString = svgString
        .replace(/fill="#111114"/g, `fill="${stagePalette.ink}"`)
        .replace(/fill="#52525B"/g, `fill="${stagePalette.mutedInk}"`)
        .replace(/fill="#B45309"/g, `fill="${stagePalette.accent}"`);
    }

    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const svgUrl = URL.createObjectURL(svgBlob);

    const finalizePng = () => {
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        triggerDownload(pngBlob, getExportFilename(config, 'png'));
      }, 'image/png');
    };

    const drawLogoOnCanvas = () => {
      const svgImg = new Image();
      svgImg.onload = () => {
        ctx.drawImage(svgImg, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(svgUrl);
        finalizePng();
      };
      svgImg.src = svgUrl;
    };

    if (photo) {
      const bgImg = new Image();
      bgImg.crossOrigin = 'anonymous';
      bgImg.onload = () => {
        drawCoverImage(ctx, bgImg, canvas.width, canvas.height);
        const grad = ctx.createLinearGradient(0, canvas.height, 0, 0);
        grad.addColorStop(0, 'rgba(9, 9, 11, 0.85)');
        grad.addColorStop(0.5, 'rgba(9, 9, 11, 0.55)');
        grad.addColorStop(1, 'rgba(9, 9, 11, 0.45)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawLogoOnCanvas();
      };
      bgImg.onerror = () => {
        ctx.fillStyle = '#09090B';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawLogoOnCanvas();
      };
      bgImg.src = photo.src;
    } else {
      drawLogoOnCanvas();
    }
  };

  const handleDownloadPassPng = () => {
    const svgString = buildVipPassSvgString(passConfig, config);
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const svgUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(svgUrl);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        triggerDownload(pngBlob, getVipPassExportFilename(passConfig, 'png'));
      }, 'image/png');
    };
    img.src = svgUrl;
  };

  const handleDownloadTagPng = () => {
    const dims = getHandTagDimensions(tagConfig.format);
    const svgString = buildHandTagSvgString(tagConfig, config);
    const canvas = document.createElement('canvas');
    canvas.width = dims.width * 2;
    canvas.height = dims.height * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const svgUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(svgUrl);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        triggerDownload(pngBlob, getHandTagExportFilename(tagConfig, 'png'));
      }, 'image/png');
    };
    img.src = svgUrl;
  };

  const handleDownloadMerchPng = () => {
    const product = getMerchProduct(merchConfig.productId);
    const ink = MERCH_INKS[merchConfig.inkId];
    const geo = getProductOverlayGeometry(
      merchConfig.productId,
      merchConfig.placement,
    );
    const activeColorway = COLORWAYS[config.colorway];
    const overlayConfig: LogoConfig = {
      ...config,
      lockup: geo.lockupMode ?? (geo.compact ? 'symbol' : 'stacked'),
      subtitleMode:
        !geo.compact && merchConfig.includeSlogan ? 'slogan' : 'none',
      transparentExport: true,
    };

    const printSvg = buildLogoSvgString(overlayConfig)
      .split(activeColorway.ink)
      .join(ink.secondaryInk)
      .split(activeColorway.accent)
      .join(ink.ink);

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dims = getLogoDimensions(overlayConfig.lockup);
    const svgBlob = new Blob([printSvg], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const svgUrl = URL.createObjectURL(svgBlob);

    const drawOverlayAndExport = () => {
      const printImg = new Image();
      printImg.onload = () => {
        const cx = (parseFloat(geo.left) / 100) * canvas.width;
        const cy = (parseFloat(geo.top) / 100) * canvas.height;
        const drawW = (parseFloat(geo.width) / 100) * canvas.width;
        const drawH = drawW * (dims.height / dims.width);

        ctx.save();
        ctx.translate(cx, cy);
        if (merchConfig.productId === 'cap') {
          ctx.rotate((-7 * Math.PI) / 180);
        }
        ctx.globalAlpha = 0.94;
        ctx.drawImage(printImg, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();

        URL.revokeObjectURL(svgUrl);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) return;
          triggerDownload(pngBlob, getMerchExportFilename(merchConfig, 'png'));
        }, 'image/png');
      };
      printImg.src = svgUrl;
    };

    const bgImg = new Image();
    bgImg.crossOrigin = 'anonymous';
    bgImg.onload = () => {
      drawCoverImage(ctx, bgImg, canvas.width, canvas.height);
      const grad = ctx.createLinearGradient(0, canvas.height, 0, 0);
      grad.addColorStop(0, 'rgba(9, 9, 11, 0.45)');
      grad.addColorStop(0.5, 'rgba(9, 9, 11, 0)');
      grad.addColorStop(1, 'rgba(9, 9, 11, 0.15)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawOverlayAndExport();
    };
    bgImg.onerror = () => {
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawOverlayAndExport();
    };
    bgImg.src = product.imageSrc;
  };

  const handleDownloadStickerPng = () => {
    const dims = getPromoStickerDimensions(stickerConfig.format);
    const svgString = buildPromoStickerSvgString(
      { ...stickerConfig, showCutLine: false },
      config,
    );
    const canvas = document.createElement('canvas');
    canvas.width = dims.width * 2;
    canvas.height = dims.height * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const svgUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(svgUrl);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        triggerDownload(
          pngBlob,
          getPromoStickerExportFilename(stickerConfig, 'png'),
        );
      }, 'image/png');
    };
    img.src = svgUrl;
  };

  const handleAddToBag = (targetConfig: MerchConfig) => {
    const product = getMerchProduct(targetConfig.productId);
    setBagItems((prev) => upsertBagItem(prev, targetConfig));
    notifyExport(`Added ${product.shortName} (${targetConfig.size}) to bag`);
  };

  const handleUpdateBagQuantity = (key: string, delta: number) => {
    setBagItems((prev) => updateBagItemQuantity(prev, key, delta));
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <TopBar
        bagCount={bagSummary.itemCount}
        onOpenBag={() => setBagOpen(true)}
      />

      <main>
        <HeroSection
          config={config}
          onChange={setConfig}
          onDownloadPng={handleDownloadLogoPng}
        />

        <ApplicationsShowcase config={config} />

        <CredentialsStudio
          logoConfig={config}
          passConfig={passConfig}
          tagConfig={tagConfig}
          onChangePass={setPassConfig}
          onChangeTag={setTagConfig}
          onDownloadPassPng={handleDownloadPassPng}
          onDownloadTagPng={handleDownloadTagPng}
        />

        <MerchandiseStudio
          logoConfig={config}
          merchConfig={merchConfig}
          bagItems={bagItems}
          bagOpen={bagOpen}
          onChange={setMerchConfig}
          onAddToBag={handleAddToBag}
          onUpdateBagQuantity={handleUpdateBagQuantity}
          onClearBag={() => setBagItems([])}
          onOpenBag={() => setBagOpen(true)}
          onCloseBag={() => setBagOpen(false)}
          onDownloadMerchPng={handleDownloadMerchPng}
          onNotify={notifyExport}
        />

        <PromoStickerStudio
          logoConfig={config}
          stickerConfig={stickerConfig}
          onChange={setStickerConfig}
          onDownloadStickerPng={handleDownloadStickerPng}
        />
      </main>

      <Footer />

      {exportNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-6 z-50 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-medium text-zinc-100 shadow-lg"
        >
          {exportNotice}
        </div>
      )}
    </div>
  );
}
