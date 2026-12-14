/** Match the current input device without UA sniffing or changing saved state. */
export function InputHint({ pointer, touch }: { pointer: string; touch: string }) {
  return <>
    <span className="input-hint-pointer">{pointer}</span>
    <span className="input-hint-touch">{touch}</span>
  </>;
}
