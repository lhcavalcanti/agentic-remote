const DEV_TUNNELS_REQUEST_LIMIT = 16_000_000
// One file part: two boundary lines (up to 70 bytes per boundary), headers,
// and line breaks. The filename and media type are counted separately.
const MULTIPART_FRAMING_ALLOWANCE = 256

export function devTunnelsUploadError(file: Pick<File, 'name' | 'size' | 'type'>): string | undefined {
  const hostname = globalThis.location?.hostname ?? ''
  if (hostname !== 'devtunnels.ms' && !hostname.endsWith('.devtunnels.ms')) return

  const filename = file.name.replaceAll('\r', '%0D').replaceAll('\n', '%0A').replaceAll('"', '%22')
  const metadataBytes = new TextEncoder().encode(filename + (file.type || 'application/octet-stream')).length
  if (file.size + MULTIPART_FRAMING_ALLOWANCE + metadataBytes > DEV_TUNNELS_REQUEST_LIMIT) {
    return 'Microsoft Dev Tunnels limits uploads to 16 MB per request, including multipart overhead. Use a smaller file or recording, or open the hub without that tunnel.'
  }
}
