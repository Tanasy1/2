// @ts-nocheck
function makeRng(z) {
  let i = z >>> 0;
  return () => {
    i = (i + 1831565813) | 0;
    let u = Math.imul(i ^ (i >>> 15), 1 | i);
    return (
      (u = (u + Math.imul(u ^ (u >>> 7), 61 | u)) ^ u),
      ((u ^ (u >>> 14)) >>> 0) / 4294967296
    );
  };
}
function makeNoise(z) {
  const i = makeRng(z),
    u = new Uint8Array(512),
    c = [];
  for (let A = 0; A < 256; A++) c.push(A);
  for (let A = 255; A > 0; A--) {
    const M = Math.floor(i() * (A + 1));
    [c[A], c[M]] = [c[M], c[A]];
  }
  for (let A = 0; A < 512; A++) u[A] = c[A & 255];
  const o = (A) => A * A * A * (A * (A * 6 - 15) + 10),
    r = (A, M, b) => A + (M - A) * b,
    h = (A, M, b) => {
      switch (A & 7) {
        case 0:
          return M + b;
        case 1:
          return -M + b;
        case 2:
          return M - b;
        case 3:
          return -M - b;
        case 4:
          return M;
        case 5:
          return -M;
        case 6:
          return b;
        default:
          return -b;
      }
    },
    y = (A, M) => {
      const b = Math.floor(A) & 255,
        k = Math.floor(M) & 255;
      ((A -= Math.floor(A)), (M -= Math.floor(M)));
      const V = o(A),
        L = o(M),
        I = u[u[b] + k],
        le = u[u[b] + k + 1],
        ee = u[u[b + 1] + k],
        F = u[u[b + 1] + k + 1];
      return r(
        r(h(I, A, M), h(ee, A - 1, M), V),
        r(h(le, A, M - 1), h(F, A - 1, M - 1), V),
        L,
      );
    };
  return {
    noise: y,
    fbm: (A, M, b = 5) => {
      let k = 1,
        V = 1,
        L = 0,
        I = 0;
      for (let le = 0; le < b; le++)
        ((L += y(A * V, M * V) * k), (I += k), (k *= 0.5), (V *= 2));
      return L / I;
    },
    ridge: (A, M, b = 4) => {
      let k = 1,
        V = 1,
        L = 0,
        I = 0;
      for (let le = 0; le < b; le++)
        ((L += (1 - Math.abs(y(A * V, M * V))) * k),
          (I += k),
          (k *= 0.5),
          (V *= 2));
      return L / I;
    },
  };
}
export { makeRng, makeNoise };
