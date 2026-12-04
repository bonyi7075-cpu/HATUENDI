import React from 'react';
import { COLORWAYS, type LogoConfig } from '../brand/logoConfig';
import {
  formatWordmarkText,
  getLogoDimensions,
  getSubtitleText,
  getSymbolShapes,
} from '../brand/logoGeometry';

interface HatuendiLogoSvgProps {
  config: LogoConfig;
  className?: string;
  animateKey?: number;
  forceSymbolOnly?: boolean;
  showConstructionGrid?: boolean;
  overrideInk?: string;
  overrideAccent?: string;
  transparent?: boolean;
}

export const HatuendiLogoSvg: React.FC<HatuendiLogoSvgProps> = ({
  config,
  className = '',
  animateKey = 0,
  forceSymbolOnly = false,
  showConstructionGrid,
  overrideInk,
  overrideAccent,
  transparent = false,
}) => {
  const effectiveLockup = forceSymbolOnly ? 'symbol' : config.lockup;
  const dims = getLogoDimensions(effectiveLockup);
  const palette = COLORWAYS[config.colorway];
  const ink = overrideInk ?? palette.ink;
  const accent = overrideAccent ?? palette.accent;
  const mutedInk = overrideInk ? overrideInk : palette.mutedInk;
  const shapes = getSymbolShapes(config.variant);
  const wordmark = formatWordmarkText(config.wordmarkCase);
  const subtitle = getSubtitleText({
    ...config,
    lockup: effectiveLockup,
  });
  const isSlogan = config.subtitleMode === 'slogan';
  const gridVisible = showConstructionGrid ?? config.showGrid;
  const gridStroke = palette.isLight ? 'rgba(17,17,20,0.16)' : 'rgba(244,244,245,0.16)';
  const gridAccent = palette.isLight ? 'rgba(180,83,9,0.4)' : 'rgba(245,158,11,0.42)';

  const renderShapes = () =>
    shapes.map((shape, index) => {
      const fill =
        shape.fill === 'ink' ? ink : shape.fill === 'accent' ? accent : 'none';
      const stroke =
        shape.stroke === 'ink'
          ? ink
          : shape.stroke === 'accent'
            ? accent
            : undefined;
      const animClass =
        animateKey > 0
          ? shape.role === 'accent'
            ? 'animate-accent-in'
            : 'animate-beam-in'
          : '';

      return (
        <path
          key={`${config.variant}-${index}-${animateKey}`}
          d={shape.d}
          fill={fill}
          stroke={stroke}
          strokeWidth={shape.strokeWidth}
          fillRule={shape.fillRule}
          className={animClass}
        />
      );
    });

  const renderSymbolGrid = () => {
    if (!gridVisible) return null;
    return (
      <g pointerEvents="none" aria-hidden="true">
        <rect
          x="10"
          y="10"
          width="100"
          height="100"
          fill="none"
          stroke={gridStroke}
          strokeWidth="0.75"
          strokeDasharray="3 3"
        />
        <circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke={gridStroke}
          strokeWidth="0.75"
        />
        <line x1="60" y1="0" x2="60" y2="120" stroke={gridStroke} strokeWidth="0.75" />
        <line x1="0" y1="60" x2="120" y2="60" stroke={gridStroke} strokeWidth="0.75" />
        <line x1="20" y1="78" x2="100" y2="42" stroke={gridAccent} strokeWidth="0.75" />
        <line x1="42" y1="10" x2="42" y2="110" stroke={gridAccent} strokeWidth="0.75" />
        <line x1="78" y1="10" x2="78" y2="110" stroke={gridAccent} strokeWidth="0.75" />
      </g>
    );
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={dims.viewBox}
      className={className}
      role="img"
      aria-label={`${wordmark} events brand logo`}
    >
      {!transparent && !config.transparentExport && (
        <rect width={dims.width} height={dims.height} fill={palette.background} />
      )}

      {effectiveLockup === 'symbol' && (
        <g transform="translate(20, 20)">
          {renderSymbolGrid()}
          {renderShapes()}
        </g>
      )}

      {effectiveLockup === 'wordmark' && (
        <g key={`wm-${animateKey}`} className={animateKey > 0 ? 'animate-wordmark-in' : ''}>
          {gridVisible && (
            <g pointerEvents="none" aria-hidden="true">
              <line x1="20" y1="30" x2="420" y2="30" stroke={gridStroke} strokeWidth="0.75" />
              <line x1="20" y1="74" x2="420" y2="74" stroke={gridAccent} strokeWidth="0.75" />
              <line x1="20" y1="98" x2="420" y2="98" stroke={gridStroke} strokeWidth="0.75" />
            </g>
          )}
          <text
            x="220"
            y={subtitle ? 62 : 73}
            textAnchor="middle"
            fill={ink}
            style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
            fontSize="48"
            fontWeight="800"
            letterSpacing="-1.5"
          >
            {wordmark}
          </text>
          {subtitle && (
            <text
              x="220"
              y="92"
              textAnchor="middle"
              fill={isSlogan ? accent : mutedInk}
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              fontSize={isSlogan ? '10.5' : '13'}
              fontWeight="600"
              letterSpacing={isSlogan ? '2.4' : '6'}
            >
              {subtitle}
            </text>
          )}
        </g>
      )}

      {effectiveLockup === 'horizontal' && (
        <g>
          {gridVisible && (
            <g pointerEvents="none" aria-hidden="true">
              <rect
                x="14"
                y="12"
                width="532"
                height="116"
                fill="none"
                stroke={gridStroke}
                strokeWidth="0.75"
                strokeDasharray="3 3"
              />
              <line x1="140" y1="12" x2="140" y2="128" stroke={gridAccent} strokeWidth="0.75" />
            </g>
          )}
          <g transform="translate(24, 16) scale(0.9)">
            {renderSymbolGrid()}
            {renderShapes()}
          </g>
          <g key={`hz-${animateKey}`} className={animateKey > 0 ? 'animate-wordmark-in' : ''}>
            <text
              x="156"
              y={subtitle ? 72 : 84}
              fill={ink}
              style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
              fontSize="52"
              fontWeight="800"
              letterSpacing="-1.5"
            >
              {wordmark}
            </text>
            {subtitle && (
              <text
                x="158"
                y="102"
                fill={isSlogan ? accent : mutedInk}
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                fontSize={isSlogan ? '10.5' : '13'}
                fontWeight="600"
                letterSpacing={isSlogan ? '2.4' : '6'}
              >
                {subtitle}
              </text>
            )}
          </g>
        </g>
      )}

      {effectiveLockup === 'stacked' && (
        <g>
          {gridVisible && (
            <g pointerEvents="none" aria-hidden="true">
              <rect
                x="18"
                y="14"
                width="344"
                height="232"
                fill="none"
                stroke={gridStroke}
                strokeWidth="0.75"
                strokeDasharray="3 3"
              />
              <line x1="190" y1="14" x2="190" y2="246" stroke={gridAccent} strokeWidth="0.75" />
            </g>
          )}
          <g transform="translate(130, 22)">
            {renderSymbolGrid()}
            {renderShapes()}
          </g>
          <g key={`st-${animateKey}`} className={animateKey > 0 ? 'animate-wordmark-in' : ''}>
            <text
              x="190"
              y={subtitle ? 196 : 210}
              textAnchor="middle"
              fill={ink}
              style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
              fontSize="44"
              fontWeight="800"
              letterSpacing="-1.2"
            >
              {wordmark}
            </text>
            {subtitle && (
              <text
                x="190"
                y="226"
                textAnchor="middle"
                fill={isSlogan ? accent : mutedInk}
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                fontSize={isSlogan ? '10.5' : '13'}
                fontWeight="600"
                letterSpacing={isSlogan ? '2.4' : '6'}
              >
                {subtitle}
              </text>
            )}
          </g>
        </g>
      )}
    </svg>
  );
};
