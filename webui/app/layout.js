import '@fontsource/marcellus'
import './style.css'

export const metadata = { title: 'Bahamut settings' }

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
