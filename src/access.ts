import { createRemoteJWKSet, jwtVerify } from "jose";
const issuer = process.env.ACCESS_ISSUER;
const keys =
  issuer && createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
export async function authorized(h: Headers) {
  if (
    process.env.NODE_ENV === "development" &&
    /^127\.0\.0\.1:\d+$/.test(h.get("host") || "")
  )
    return true;
  const audience = process.env.ACCESS_AUDIENCE,
    owner = process.env.OWNER_EMAIL;
  const token = h.get("cf-access-jwt-assertion");
  if (!keys || !issuer || !audience || !owner || !token) return false;
  try {
    return (
      (
        await jwtVerify(token, keys, {
          issuer,
          audience,
          algorithms: ["RS256"],
          requiredClaims: ["exp"],
        })
      ).payload.email === owner
    );
  } catch {
    return false;
  }
}
