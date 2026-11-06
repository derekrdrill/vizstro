type DiffanyReportImageProps = {
  alt: string;
  src: string;
};

export default function DiffanyReportImage({ alt, src }: DiffanyReportImageProps) {
  return <img alt={alt} src={src} />;
}
