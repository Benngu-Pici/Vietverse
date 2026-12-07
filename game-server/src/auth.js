// Xác thực Firebase Auth ID Token (RS256) qua Google Secure Token JWKS.
// Không cần private service account JSON trên Render — chỉ cần FIREBASE_PROJECT_IDS.
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { DEFAULT_FIREBASE_PROJECTS } from './config.js';

const FIREBASE_JWKS_URL = new URL(
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
);

const defaultJwks = createRemoteJWKSet(FIREBASE_JWKS_URL);

/**
 * Tạo hàm xác thực token Firebase cho Colyseus onAuth.
 * @param {{ projectIds?: string[], allowDevAuth?: boolean, jwks?: any, customVerifier?: (token:string)=>Promise<{uid:string,name?:string}> }} [opt]
 */
export function createFirebaseAuthVerifier(opt = {}) {
  const projectIds = Array.isArray(opt.projectIds) && opt.projectIds.length
    ? opt.projectIds
    : DEFAULT_FIREBASE_PROJECTS;
  const allowDevAuth = Boolean(opt.allowDevAuth);
  const jwks = opt.jwks || defaultJwks;
  const customVerifier = typeof opt.customVerifier === 'function' ? opt.customVerifier : null;

  const allowedIssuers = new Map(
    projectIds.map((pid) => [`https://securetoken.google.com/${pid}`, pid]),
  );

  return async function verifyJoinAuth(options = {}) {
    if (allowDevAuth && typeof options.devUid === 'string' && options.devUid.trim()) {
      const uid = options.devUid.trim().slice(0, 128);
      return { uid, dev: true };
    }

    const token = typeof options.token === 'string' ? options.token.trim() : '';
    if (!token) {
      throw new Error('missing_auth_token');
    }

    if (customVerifier) {
      const res = await customVerifier(token);
      if (!res || typeof res.uid !== 'string' || !res.uid) {
        throw new Error('invalid_auth_token');
      }
      return { uid: res.uid, name: res.name || '' };
    }

    const { payload } = await jwtVerify(token, jwks, {
      algorithms: ['RS256'],
      audience: projectIds,
      issuer: [...allowedIssuers.keys()],
    });

    const uid = typeof payload.sub === 'string' ? payload.sub.trim() : '';
    const expectedProject = allowedIssuers.get(payload.iss);
    if (!uid || !expectedProject || payload.aud !== expectedProject) {
      throw new Error('invalid_auth_claims');
    }

    return {
      uid,
      projectId: expectedProject,
      name: typeof payload.name === 'string' ? payload.name : '',
    };
  };
}
