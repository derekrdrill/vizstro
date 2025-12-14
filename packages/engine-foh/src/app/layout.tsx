import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  description: 'Visual regression testing report by Diffany the Expo',
  title: "Diffany the Expo's Report | Vizstro",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='en'>
      <body>{children}</body>
    </html>
  );
}
