const NFT_IMAGE_MAP: Record<string, string> = {
  'nft-101': encodeURI("/Nft's/nft1.png"),
  'nft-102': encodeURI("/Nft's/nft2.png"),
  'nft-103': encodeURI("/Nft's/nft3.png"),
  'nft-104': encodeURI("/Nft's/nft4.png"),
};

function resolveNftImageSrc(nftId?: string, imageUrl?: string): string {
  if (nftId && NFT_IMAGE_MAP[nftId]) {
    return NFT_IMAGE_MAP[nftId];
  }
  if (imageUrl && (imageUrl.startsWith('/') || imageUrl.startsWith('http'))) {
    return encodeURI(imageUrl);
  }
  return encodeURI("/Nft's/nft1.png");
}

export function NftArtwork({
  nftId,
  imageUrl,
  alt,
  className = '',
}: {
  nftId?: string;
  imageUrl?: string;
  alt: string;
  className?: string;
}) {
  const src = resolveNftImageSrc(nftId, imageUrl);

  return (
    <div
      className={`relative aspect-square w-full overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[#120b06] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        style={{ imageRendering: 'pixelated' }}
        className="h-full w-full object-cover"
      />
    </div>
  );
}