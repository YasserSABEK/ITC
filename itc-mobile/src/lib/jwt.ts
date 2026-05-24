const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Decodes a base64 string.
 */
function decodeBase64(input: string): string {
  let str = input.replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/');
  let output = '';
  
  if (str.length % 4 === 1) {
    throw new Error("'atob' failed: The string to be decoded is not correctly encoded.");
  }
  
  for (
    let bc = 0, bs = 0, buffer, idx = 0;
    (buffer = str.charAt(idx++));
    ~buffer && ((bs = bc % 4 ? bs * 64 + buffer : buffer),
      bc++ % 4) ? (output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6)))) : 0
  ) {
    buffer = chars.indexOf(buffer);
  }
  return output;
}

/**
 * Decodes a JSON Web Token payload without external library dependencies.
 */
export function decodeJwt(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    const payload = parts[1];
    const decoded = decodeBase64(payload);
    
    // Support UTF-8 multi-byte decoding
    return JSON.parse(
      decoded
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
  } catch (error) {
    // Fallback if UTF-8 multi-byte fails, try standard parse
    try {
      const parts = token.split('.');
      const payload = parts[1];
      const decoded = decodeBase64(payload);
      return JSON.parse(decoded);
    } catch (e) {
      console.error('Failed to parse decoded JWT:', e);
      return null;
    }
  }
}
