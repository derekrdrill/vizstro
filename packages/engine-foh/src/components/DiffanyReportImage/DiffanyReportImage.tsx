type DiffanyReportImageProps = {
  alt: string;
  src: string;
};

/**
 * Plain report image. Lightbox is opened via the explicit expand control on
 * the stage — images themselves are not clickable, so they never fight the
 * slider drag gesture.
 */
export default function DiffanyReportImage({ alt, src }: DiffanyReportImageProps) {
  return <img alt={alt} src={src} />;
}
