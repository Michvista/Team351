/** Static export: the app only reads JSON written by the pipeline, so it ships as plain files. */
const nextConfig = { output: 'export', trailingSlash: true, images: { unoptimized: true }, reactStrictMode: true }
export default nextConfig
