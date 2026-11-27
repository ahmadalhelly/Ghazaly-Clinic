import { getEnv } from '@/lib/env'

const ANDROID_PACKAGE = 'com.ghazalyclinics.app'

// Android checks this file before opening the app full screen; without a matching key it shows a browser bar.
export function GET(): Response {
  const fingerprints = getEnv().ANDROID_CERT_SHA256
  if (!fingerprints) return new Response(null, { status: 404 })

  const statement = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: fingerprints },
    },
  ]
  return Response.json(statement, { headers: { 'Cache-Control': 'public, max-age=3600' } })
}
