export type PostcardFormat = "landscape" | "square";
export function getPostcardLayout(format: PostcardFormat) {
  const width = format === "square" ? 1000 : 1200;
  const height = format === "square" ? 1000 : 800;
  const border = 36;
  const footer = 112;
  return {
    width,
    height,
    border,
    footer,
    imageWidth: width - border * 2,
    imageHeight: height - border * 2 - footer,
  };
}
export function postcardTitle(name: string) {
  return name.trim().replace(/\s+/g, " ").slice(0, 48) || "My small patch";
}
