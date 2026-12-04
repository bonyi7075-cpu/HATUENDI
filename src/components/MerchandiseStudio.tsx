import React, { useEffect, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Minus,
  Plus,
  Shirt,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { BRAND_SLOGAN, type LogoConfig } from '../brand/logoConfig';
import {
  calculateBagSummary,
  getMerchProduct,
  getProductOverlayGeometry,
  MERCH_INKS,
  MERCH_PLACEMENTS,
  MERCH_PRODUCTS,
  normalizeConfigForProduct,
  type MerchBagItem,
  type MerchConfig,
  type MerchInkId,
  type MerchPlacementId,
  type MerchProductId,
  type MerchSize,
} from '../brand/merch';
import { HatuendiLogoSvg } from './HatuendiLogoSvg';

interface MerchandiseStudioProps {
  logoConfig: LogoConfig;
  merchConfig: MerchConfig;
  bagItems: MerchBagItem[];
  bagOpen: boolean;
  onChange: (next: MerchConfig) => void;
  onAddToBag: (target: MerchConfig) => void;
  onUpdateBagQuantity: (key: string, delta: number) => void;
  onClearBag: () => void;
  onOpenBag: () => void;
  onCloseBag: () => void;
  onDownloadMerchPng: () => void;
  onNotify: (message: string) => void;
}

export const MerchandiseStudio: React.FC<MerchandiseStudioProps> = ({
  logoConfig,
  merchConfig,
  bagItems,
  bagOpen,
  onChange,
  onAddToBag,
  onUpdateBagQuantity,
  onClearBag,
  onOpenBag,
  onCloseBag,
  onDownloadMerchPng,
  onNotify,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);

  const activeProduct = getMerchProduct(merchConfig.productId);
  const activeInk = MERCH_INKS[merchConfig.inkId];
  const bagSummary = calculateBagSummary(bagItems);

  useEffect(() => {
    if (!bagOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseBag();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [bagOpen, onCloseBag]);

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  const handleSelectProduct = (productId: MerchProductId) => {
    onChange(normalizeConfigForProduct(merchConfig, productId));
  };

  const handleAddConfiguredToBag = (targetConfig: MerchConfig = merchConfig) => {
    setConfirmedOrderId(null);
    onAddToBag(targetConfig);
  };

  const handleReserveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestEmail.trim() || !guestEmail.includes('@')) {
      setFormError('Enter your name and a valid email to reserve this drop.');
      return;
    }
    setFormError(null);
    const code = `HT-${String(1000 + ((bagSummary.subtotal * 17) % 8999))}`;
    setConfirmedOrderId(code);
    onClearBag();
    onNotify(`Drop reservation ${code} confirmed`);
  };

  const renderFabricPrint = (
    productId: MerchProductId,
    placement: MerchPlacementId,
    inkId: MerchInkId,
    includeSlogan: boolean,
    isThumbnail = false,
  ) => {
    const geo = getProductOverlayGeometry(productId, placement);
    const ink = MERCH_INKS[inkId];
    const isHorizontal = geo.lockupMode === 'horizontal';
    const compact = geo.compact || (isThumbnail && !isHorizontal);

    if (isHorizontal) {
      return (
        <div
          className="pointer-events-none absolute flex items-center justify-center gap-1.5 select-none"
          style={{
            top: geo.top,
            left: geo.left,
            width: geo.width,
            transform: geo.transform,
            opacity: 0.94,
          }}
          aria-hidden="true"
        >
          <HatuendiLogoSvg
            config={{
              ...logoConfig,
              lockup: 'symbol',
              transparentExport: true,
              showGrid: false,
            }}
            forceSymbolOnly
            transparent
            overrideInk={ink.secondaryInk}
            overrideAccent={ink.ink}
            className={
              isThumbnail ? 'h-4 w-4 shrink-0' : 'h-6 w-6 shrink-0 sm:h-7 sm:w-7'
            }
          />
          <div className="flex flex-col leading-none text-left">
            <span
              className={`font-display font-extrabold tracking-tight ${
                isThumbnail ? 'text-[10px]' : 'text-sm sm:text-base'
              }`}
              style={{ color: ink.secondaryInk }}
            >
              HATUENDI
            </span>
            {!isThumbnail && includeSlogan && (
              <span
                className="mt-0.5 text-[4.5px] font-semibold tracking-[0.12em] sm:text-[5.5px]"
                style={{ color: ink.ink }}
              >
                {BRAND_SLOGAN}
              </span>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        className="pointer-events-none absolute flex flex-col items-center text-center select-none"
        style={{
          top: geo.top,
          left: geo.left,
          width: geo.width,
          transform: geo.transform,
          opacity: 0.94,
        }}
        aria-hidden="true"
      >
        <HatuendiLogoSvg
          config={{
            ...logoConfig,
            lockup: 'symbol',
            transparentExport: true,
            showGrid: false,
          }}
          forceSymbolOnly
          transparent
          overrideInk={ink.secondaryInk}
          overrideAccent={ink.ink}
          className={
            compact ? 'h-auto w-3/4 drop-shadow-sm' : 'h-auto w-1/2 drop-shadow-sm'
          }
        />
        {!compact && (
          <>
            <span
              className="mt-1 font-display text-[11px] font-extrabold tracking-tight sm:text-xs"
              style={{ color: ink.secondaryInk }}
            >
              HATUENDI
            </span>
            {includeSlogan && (
              <span
                className="mt-0.5 text-[5px] font-semibold tracking-[0.14em] sm:text-[6px]"
                style={{ color: ink.ink }}
              >
                {BRAND_SLOGAN}
              </span>
            )}
          </>
        )}
        {compact && (
          <span
            className="mt-0.5 font-display text-[7px] font-extrabold tracking-wider sm:text-[8px]"
            style={{ color: ink.secondaryInk }}
          >
            HATUENDI
          </span>
        )}
      </div>
    );
  };

  return (
    <section
      id="merchandise"
      className="scroll-mt-20 border-b border-zinc-800/80 py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-800/80 pb-8 md:flex-row md:items-end">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider text-[#F59E0B]">
              Official Capsule
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-100 sm:text-4xl text-balance">
              Heavyweight apparel, barware, and event gear
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenBag}
            aria-label={`Open merchandise bag (${bagSummary.itemCount} items)`}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-[#F59E0B] whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span>Bag ({bagSummary.itemCount})</span>
          </button>
        </div>

        {/* Active Piece Spotlight */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#111114] p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 tabular-nums">
                <span className="font-semibold text-zinc-100">
                  {activeProduct.name}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeProduct.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-zinc-100">
                  ${activeProduct.price}
                </span>
              </div>

              {activeProduct.allowedPlacements.length > 1 && (
                <div
                  role="group"
                  aria-label="Print placement"
                  className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090B] p-1"
                >
                  {MERCH_PLACEMENTS.filter((pl) =>
                    activeProduct.allowedPlacements.includes(pl.id),
                  ).map((pl) => {
                    const active = merchConfig.placement === pl.id;
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() =>
                          onChange({ ...merchConfig, placement: pl.id })
                        }
                        aria-pressed={active}
                        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-zinc-100 text-[#09090B]'
                            : 'text-zinc-400 hover:text-zinc-100'
                        }`}
                      >
                        {pl.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              data-testid="merch-preview-stage"
              className="relative my-6 aspect-[4/3] w-full overflow-hidden rounded-xl border border-zinc-800/80 bg-[#09090B]"
            >
              {!failedImages[activeProduct.id] ? (
                <img
                  src={activeProduct.imageSrc}
                  alt={`${activeProduct.imageAlt} featuring HATUENDI ${activeInk.name} print`}
                  referrerPolicy="no-referrer"
                  onError={() => markImageFailed(activeProduct.id)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-900 via-[#111114] to-zinc-800 text-zinc-400">
                  <Shirt className="h-8 w-8" aria-hidden="true" />
                  <span className="text-xs">{activeProduct.name}</span>
                </div>
              )}

              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15"
                aria-hidden="true"
              />

              {renderFabricPrint(
                merchConfig.productId,
                merchConfig.placement,
                merchConfig.inkId,
                merchConfig.includeSlogan,
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800/80 pt-4 text-xs text-zinc-400">
              <span>
                {activeInk.name} · {activeInk.finish}
              </span>
              <button
                type="button"
                onClick={onDownloadMerchPng}
                className="inline-flex items-center gap-1.5 font-medium text-zinc-300 hover:text-[#F59E0B] transition-colors cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Preview</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-zinc-800 bg-[#111114] p-6 lg:col-span-5">
            <div className="space-y-5">
              <div>
                <div className="text-xs font-medium text-zinc-300">
                  Capsule Piece
                </div>
                <div
                  role="group"
                  aria-label="Merchandise item selector"
                  className="mt-2 grid grid-cols-2 gap-2"
                >
                  {MERCH_PRODUCTS.map((item) => {
                    const active = merchConfig.productId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectProduct(item.id)}
                        aria-pressed={active}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F59E0B] bg-zinc-900 text-zinc-100'
                            : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                        }`}
                      >
                        <span className="truncate text-xs font-medium">
                          {item.shortName}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-zinc-300">
                          ${item.price}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-zinc-300">
                  Print Finish
                </div>
                <div
                  role="group"
                  aria-label="Screenprint ink selector"
                  className="mt-2 grid grid-cols-2 gap-2"
                >
                  {(Object.keys(MERCH_INKS) as MerchInkId[]).map((id) => {
                    const ink = MERCH_INKS[id];
                    const active = merchConfig.inkId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChange({ ...merchConfig, inkId: id })}
                        aria-pressed={active}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F59E0B] bg-zinc-900 text-zinc-100'
                            : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded border border-zinc-600/70"
                          style={{ backgroundColor: ink.ink }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-medium">
                          {ink.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="text-xs font-medium text-zinc-300">Size</div>
                  <div
                    role="group"
                    aria-label="Merchandise size"
                    className="mt-2 flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#09090B] p-1"
                  >
                    {activeProduct.sizes.map((sz: MerchSize) => {
                      const active = merchConfig.size === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => onChange({ ...merchConfig, size: sz })}
                          aria-pressed={active}
                          className={`flex-1 rounded-md px-2.5 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-zinc-100 text-[#09090B]'
                              : 'text-zinc-400 hover:text-zinc-100'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-zinc-300">
                    Slogan Graphic
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...merchConfig,
                        includeSlogan: !merchConfig.includeSlogan,
                      })
                    }
                    aria-pressed={merchConfig.includeSlogan}
                    className={`mt-2 flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      merchConfig.includeSlogan
                        ? 'border-[#F59E0B] bg-zinc-900 text-zinc-100'
                        : 'border-zinc-800 bg-[#09090B] text-zinc-400 hover:border-zinc-600'
                    }`}
                  >
                    <span>Show Brand Slogan</span>
                    <span className="font-mono text-[11px] text-[#F59E0B]">
                      {merchConfig.includeSlogan ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              </div>

              <p className="border-t border-zinc-800/80 pt-4 text-xs leading-relaxed text-zinc-400">
                {activeProduct.fabricSpec}. Printed to order for Nightshift 04
                with courier delivery or venue pickup at Warehouse B.
              </p>
            </div>

            <div className="border-t border-zinc-800/80 pt-5">
              <button
                type="button"
                onClick={() => handleAddConfiguredToBag(merchConfig)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#d97706] whitespace-nowrap cursor-pointer tabular-nums"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>Add to Bag — ${activeProduct.price}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 6-Piece Capsule Collection Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MERCH_PRODUCTS.map((item) => {
            const isSelected = merchConfig.productId === item.id;
            const cardPlacement = item.allowedPlacements[0];
            return (
              <div
                key={item.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border bg-[#111114] transition-transform duration-200 hover:-translate-y-0.5 ${
                  isSelected ? 'border-[#F59E0B]/80' : 'border-zinc-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectProduct(item.id)}
                  aria-label={`Select ${item.name} in merch showcase`}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#09090B] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  {!failedImages[item.id] ? (
                    <img
                      src={item.imageSrc}
                      alt={item.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed(item.id)}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-zinc-500">
                      <Shirt className="h-7 w-7" aria-hidden="true" />
                    </div>
                  )}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  {renderFabricPrint(
                    item.id,
                    cardPlacement,
                    merchConfig.inkId,
                    false,
                    true,
                  )}
                </button>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-zinc-400">
                      {item.category}
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-zinc-100">
                        {item.name}
                      </h3>
                      <span className="font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                        ${item.price}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-3.5">
                    <button
                      type="button"
                      onClick={() => handleSelectProduct(item.id)}
                      className="text-xs font-medium text-zinc-300 transition-colors hover:text-[#F59E0B] whitespace-nowrap cursor-pointer"
                    >
                      {isSelected ? 'Selected' : 'View Details'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAddConfiguredToBag(
                          normalizeConfigForProduct(merchConfig, item.id),
                        )
                      }
                      aria-label={`Quick add ${item.name} to bag`}
                      className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-[#F59E0B] hover:text-[#F59E0B] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Add to Bag
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Slide-Over Merch Bag Drawer */}
      {bagOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Merchandise bag"
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
          onClick={onCloseBag}
        >
          <div
            className="flex h-full w-full max-w-md flex-col justify-between border-l border-zinc-800 bg-[#111114] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-zinc-100">
                  Merchandise Drop Bag
                </h3>
                <p className="mt-0.5 font-mono text-xs text-zinc-400 tabular-nums">
                  {bagSummary.itemCount}{' '}
                  {bagSummary.itemCount === 1 ? 'item' : 'items'} ·{' '}
                  {bagSummary.freeShippingEligible
                    ? 'Free courier shipping unlocked'
                    : `$${bagSummary.remainingForFreeShipping} away from free shipping`}
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseBag}
                aria-label="Close merchandise bag"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="my-5 flex-1 space-y-4 overflow-y-auto pr-1">
              {confirmedOrderId ? (
                <div className="rounded-xl border border-zinc-700 bg-[#09090B] p-5">
                  <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#F59E0B]">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>DROP RESERVATION CONFIRMED</span>
                  </div>
                  <div className="mt-2 font-display text-xl font-bold text-zinc-100">
                    Order {confirmedOrderId}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    Reserved for {guestName} ({guestEmail}). Pickup pass details
                    are queued for the next HATUENDI event night.
                  </p>
                </div>
              ) : bagItems.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-[#09090B] p-6 text-center">
                  <ShoppingBag
                    className="h-6 w-6 text-zinc-500"
                    aria-hidden="true"
                  />
                  <div className="mt-2 text-sm font-medium text-zinc-200">
                    Your bag is empty
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    Select any piece from the capsule grid to add it here.
                  </p>
                </div>
              ) : (
                bagItems.map((item) => {
                  const prod = getMerchProduct(item.productId);
                  const ink = MERCH_INKS[item.inkId];
                  const placementLabel =
                    MERCH_PLACEMENTS.find((p) => p.id === item.placement)
                      ?.label ?? item.placement;
                  return (
                    <div
                      key={item.key}
                      className="flex items-start justify-between gap-4 border-b border-zinc-800/80 pb-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm font-semibold text-zinc-100">
                          {prod.name}
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-400">
                          {ink.name} · {placementLabel} · Size {item.size}
                        </div>
                        <div className="mt-2.5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateBagQuantity(item.key, -1)}
                            aria-label={`Decrease quantity of ${prod.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-700 bg-[#09090B] text-zinc-200 hover:border-zinc-500 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-6 text-center font-mono text-xs text-zinc-100 tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateBagQuantity(item.key, 1)}
                            aria-label={`Increase quantity of ${prod.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-700 bg-[#09090B] text-zinc-200 hover:border-zinc-500 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBagQuantity(item.key, -item.quantity)
                            }
                            aria-label={`Remove ${prod.name} from bag`}
                            className="ml-2 inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                        ${item.unitPrice * item.quantity}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {bagItems.length > 0 && !confirmedOrderId && (
              <form
                onSubmit={handleReserveSubmit}
                className="space-y-3 border-t border-zinc-800 pt-4"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-400">Subtotal</span>
                  <span className="font-mono text-base font-bold text-zinc-100 tabular-nums">
                    ${bagSummary.subtotal}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  <div>
                    <label htmlFor="merch-guest-name" className="sr-only">
                      Full Name
                    </label>
                    <input
                      id="merch-guest-name"
                      type="text"
                      placeholder="Your full name"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="merch-guest-email" className="sr-only">
                      Email Address
                    </label>
                    <input
                      id="merch-guest-email"
                      type="email"
                      placeholder="Email for pickup pass"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                </div>
                {formError && (
                  <p className="text-xs text-rose-400" role="alert">
                    {formError}
                  </p>
                )}
                <button
                  type="submit"
                  className="flex w-full items-center justify-center rounded-lg bg-[#F59E0B] px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#d97706] cursor-pointer tabular-nums"
                >
                  Reserve Capsule Drop — ${bagSummary.subtotal}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
