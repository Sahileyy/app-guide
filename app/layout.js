import './globals.css'

export const metadata = {
  title: 'Brick by Brick',
  description: 'Car Cleaning Service Study Guide',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}