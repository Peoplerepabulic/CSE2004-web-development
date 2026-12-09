import { getPostcardLayout, postcardTitle } from "../../data/postcardLayout";
import type { PostcardFormat } from "../../data/postcardLayout";

export async function composePostcard(
  scene: Blob,
  format: PostcardFormat,
  name: string,
  atmosphere: string,
  date: Date,
) {
  const layout = getPostcardLayout(format);
  const url = URL.createObjectURL(scene);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    await document.fonts.ready;
    const canvas = document.createElement("canvas");
    canvas.width = layout.width;
    canvas.height = layout.height;
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error(
        "This browser could not prepare the postcard. Please try again.",
      );
    context.fillStyle = "#f2f5ed";
    context.fillRect(0, 0, layout.width, layout.height);
    context.drawImage(
      image,
      layout.border,
      layout.border,
      layout.imageWidth,
      layout.imageHeight,
    );
    const baseline = layout.height - layout.border - 63;
    context.fillStyle = "#294d3d";
    context.font = '500 30px "DM Sans", sans-serif';
    const title = postcardTitle(name);
    // Fit the title without overflowing into the frame, including wide characters.
    let size = 30;
    while (context.measureText(title).width > layout.imageWidth && size > 17) {
      context.font = `500 ${--size}px "DM Sans", sans-serif`;
    }
    context.fillText(title, layout.border, baseline);
    context.font = '400 17px "DM Sans", sans-serif';
    const when = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
    context.fillStyle = "#586e60";
    context.fillText(`${when}  ·  ${atmosphere}`, layout.border, baseline + 31);
    context.font = '500 14px "DM Sans", sans-serif';
    context.fillText("a small patch.", layout.border, baseline + 58);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(
                new Error(
                  "The postcard could not be created. Please try again.",
                ),
              ),
        "image/png",
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
