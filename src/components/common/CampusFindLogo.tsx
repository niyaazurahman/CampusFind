import React from 'react';

export const CAMPUSFIND_LOGO_SRC = '/assets/campusfind-logo.png';

interface CampusFindLogoProps {
  className?: string;
}

export const CampusFindLogo: React.FC<CampusFindLogoProps> = ({ className = '' }) => (
  <img
    src={CAMPUSFIND_LOGO_SRC}
    alt="CampusFind Logo"
    className={`object-contain ${className}`}
  />
);
