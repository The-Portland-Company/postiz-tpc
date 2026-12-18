import React from 'react';

export const LogoTextComponent = () => {
  return (
    <span className="inline-flex items-center gap-[8px]">
      <img
        src="/tpc-logo.png"
        alt="TPC Social Poster"
        width="33"
        height="33"
        className="object-contain"
      />
      <span className="font-semibold text-[18px] leading-none whitespace-nowrap">
        TPC Social Poster
      </span>
    </span>
  );
};
