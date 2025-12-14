type DiffanyReportImageProps = {
  alt: string;
  maxWidth?: string;
  src: string;
  width: number;
};

export default function DiffanyReportImage({
  alt,
  maxWidth = '98vw',
  src,
  width,
}: DiffanyReportImageProps) {
  return <img alt={alt} src={src} style={{ maxWidth, width }} />;
}
