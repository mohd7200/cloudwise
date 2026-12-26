import './globals.css';

export const metadata = {
  title: 'CloudWise - Cloud Cost Optimization & Auto Scaling Advisor',
  description: 'Compare cloud costs, simulate auto scaling and get explainable cloud model recommendations.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
