import { defaultCache } from '@serwist/next/worker'
import {
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  Serwist,
} from 'serwist'

declare const self: any

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ sameOrigin, url: { pathname } }) =>
        sameOrigin && /^\/(?:student|admin|recruiter|trainer)(?:\/|$)/.test(pathname),
      handler: new NetworkFirst({
        cacheName: 'portal-pages',
        networkTimeoutSeconds: 5,
        plugins: [
          new ExpirationPlugin({ maxAgeSeconds: 30 * 60 }),
        ],
      }),
    },
    {
      matcher: ({ sameOrigin, url: { pathname } }) =>
        sameOrigin &&
        /^\/api\/(?:placements|students|training|dashboard|notifications)(?:\/|$)/.test(pathname),
      handler: new NetworkFirst({
        cacheName: 'api-data',
        networkTimeoutSeconds: 4,
        plugins: [
          new ExpirationPlugin({ maxAgeSeconds: 30 * 60 }),
        ],
      }),
    },
    {
      matcher: ({ sameOrigin, url: { pathname } }) =>
        sameOrigin && /^\/api\/(?:auth|upload)(?:\/|$)/.test(pathname),
      handler: new NetworkOnly(),
    },
    {
      matcher: /\.(?:js|css|woff2|woff|ttf)$/,
      handler: new CacheFirst({
        cacheName: 'static-assets',
        plugins: [
          new ExpirationPlugin({ maxAgeSeconds: 365 * 24 * 60 * 60 }),
        ],
      }),
    },
    {
      matcher: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/,
      handler: new CacheFirst({
        cacheName: 'images',
        plugins: [
          new ExpirationPlugin({ maxAgeSeconds: 30 * 24 * 60 * 60 }),
        ],
      }),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      {
        url: '/offline',
        matcher: ({ request }) => request.destination === 'document',
      },
    ],
  },
})

serwist.addEventListeners()

self.addEventListener('push', (event: any) => {
  const data = event.data?.json()
  if (!data) return
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-96x96.png',
      data: { url: data.url },
    })
  )
})

self.addEventListener('notificationclick', (event: any) => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow(event.notification.data?.url || '/student'))
})
