export const isVideoMedia = media => {
  const mimeType = media?.mimeType || ''
  const url = media?.url || ''

  return mimeType.startsWith('video/') || /\.(mp4|mov|webm)(?:[?#]|$)/i.test(url)
}

export const getVideoPosterUrl = media => {
  const explicitPoster = media?.posterUrl || media?.thumbnailUrl
  if (explicitPoster) return explicitPoster

  const videoUrl = media?.url || ''
  if (!videoUrl.includes('/video/upload/')) return ''

  const [baseUrl, query = ''] = videoUrl.split('?')
  const posterUrl = baseUrl
    .replace('/video/upload/', '/video/upload/so_0,q_auto,f_jpg/')
    .replace(/\.[^./]+$/, '.jpg')

  return query ? `${posterUrl}?${query}` : posterUrl
}
