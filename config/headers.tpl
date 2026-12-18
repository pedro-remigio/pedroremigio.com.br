/*
  Content-Security-Policy: __CSP__
  Strict-Transport-Security: max-age=31536000
  X-Frame-Options: DENY
  Cross-Origin-Opener-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()
  Reporting-Endpoints: csp="/api/report"
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/ard.json
  Content-Type: application/ard+json
  Access-Control-Allow-Origin: *

/.well-known/ard.json
  Content-Type: application/ard+json
  Access-Control-Allow-Origin: *

/
  Link: </.well-known/ard.json>; rel="ard"

/llms.txt
  Content-Type: text/markdown; charset=utf-8

/archivo.woff2
  Cache-Control: public, max-age=31536000, immutable

/avatar.webp
  Cache-Control: public, max-age=31536000

/avatar-sm.webp
  Cache-Control: public, max-age=31536000

/avatar-md.webp
  Cache-Control: public, max-age=31536000

/favicon.png
  Cache-Control: public, max-age=31536000

/foto.jpg
  Cache-Control: public, max-age=31536000
