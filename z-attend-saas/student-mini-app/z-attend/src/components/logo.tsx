import React from 'react';

interface ZAttendLogoIconProps {
  size?: number;
  className?: string;
}

/**
 * Biểu tượng chính thức của Z Attend:
 * Khối vuông bo góc xanh dương, chữ Z trắng trung tâm, mũ tốt nghiệp góc trên trái và dấu tích xanh lá bên phải.
 */
export const ZAttendLogoIcon: React.FC<ZAttendLogoIconProps> = ({
  size = 64,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Z Attend"
  >
    <defs>
      <linearGradient id="zattendBgGrad" x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="55%" stopColor="#2563EB" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id="zattendCheckGrad" x1="68" y1="54" x2="108" y2="86" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#4ADE80" />
        <stop offset="100%" stopColor="#22C55E" />
      </linearGradient>
    </defs>

    {/* Nền vuông bo góc xanh dương */}
    <rect x="4" y="4" width="112" height="112" rx="28" fill="url(#zattendBgGrad)" />

    {/* Chi tiết trang trí tinh tế bên trong */}
    <circle cx="88" cy="22" r="2.2" fill="white" fillOpacity="0.55" />
    <rect x="94" y="20" width="10" height="2.4" rx="1.2" fill="white" fillOpacity="0.45" />
    <rect x="94" y="25" width="7" height="2.2" rx="1.1" fill="white" fillOpacity="0.35" />

    <circle cx="96" cy="39" r="3" fill="white" fillOpacity="0.7" />
    <path
      d="M91 46.5C91 44.3 93.2 43 96 43C98.8 43 101 44.3 101 46.5"
      stroke="white"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeOpacity="0.7"
    />

    <circle cx="24" cy="58" r="2.2" fill="white" fillOpacity="0.55" />
    <circle cx="27" cy="76" r="3.4" fill="white" fillOpacity="0.8" />
    <path
      d="M21 84.5C21 81.8 23.7 80.2 27 80.2C30.3 80.2 33 81.8 33 84.5"
      stroke="white"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeOpacity="0.8"
    />

    <rect x="38" y="54" width="14" height="3.2" rx="1.6" fill="white" fillOpacity="0.55" />
    <rect x="38" y="61" width="10" height="3" rx="1.5" fill="white" fillOpacity="0.42" />
    <circle cx="92" cy="95" r="2.4" fill="white" fillOpacity="0.55" />

    {/* Chữ Z đậm màu trắng ở trung tâm */}
    <path
      d="M36 33H84V46.5L54.5 78.5H84.5V92H34.5V79L64.5 46.5H36V33Z"
      fill="white"
    />

    {/* Mũ tốt nghiệp nghiêng ở góc trên trái chữ Z */}
    <g transform="translate(15, 16) rotate(-22 22 14)">
      <polygon
        points="22,4 42,13 22,22 2,13"
        fill="#2563EB"
        stroke="white"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M11 17.5V24.5C11 26.8 16 29 22 29C28 29 33 26.8 33 24.5V17.5"
        fill="#2563EB"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6 15V25"
        stroke="white"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="6" cy="26.5" r="2.2" fill="white" />
    </g>

    {/* Dấu tích xanh lá nổi bật bên phải chữ Z */}
    <path
      d="M72 67L82.5 77.5L103 53"
      stroke="#1D4ED8"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M72 67L82.5 77.5L103 53"
      stroke="url(#zattendCheckGrad)"
      strokeWidth="7.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface ZAttendLogoProps {
  iconSize?: number;
  wordmarkClassName?: string;
  horizontal?: boolean;
  className?: string;
}

/**
 * Logo đầy đủ gồm biểu tượng + chữ "Z Attend" hai tông màu (Z xanh dương, Attend xanh lá)
 */
export const ZAttendLogo: React.FC<ZAttendLogoProps> = ({
  iconSize = 84,
  wordmarkClassName = 'text-2xl',
  horizontal = false,
  className = '',
}) => (
  <div
    className={`inline-flex items-center ${
      horizontal ? 'flex-row gap-2.5' : 'flex-col gap-2.5'
    } ${className}`}
  >
    <ZAttendLogoIcon
      size={iconSize}
      className="drop-shadow-[0_8px_20px_rgba(37,99,235,0.22)]"
    />
    <span
      className={`font-extrabold leading-none tracking-[-0.03em] ${wordmarkClassName}`}
    >
      <span className="text-[#2563EB]">Z</span>{' '}
      <span className="text-[#22C55E]">Attend</span>
    </span>
  </div>
);

export default ZAttendLogo;
