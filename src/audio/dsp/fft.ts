/** In-place radix-2 FFT. The size must be a power of two. */
export class Fft {
  private readonly cosines: Float64Array;
  private readonly sines: Float64Array;
  private readonly reversedIndexes: Uint32Array;

  constructor(readonly size: number) {
    if (size < 2 || (size & (size - 1)) !== 0)
      throw new Error(`FFT size must be a power of two, got ${size}`);
    const half = size / 2;
    this.cosines = new Float64Array(half);
    this.sines = new Float64Array(half);
    for (let i = 0; i < half; i++) {
      this.cosines[i] = Math.cos((2 * Math.PI * i) / size);
      this.sines[i] = -Math.sin((2 * Math.PI * i) / size);
    }
    this.reversedIndexes = new Uint32Array(size);
    for (let i = 1; i < size; i++)
      this.reversedIndexes[i] =
        (this.reversedIndexes[i >> 1] >> 1) | (i & 1 ? half : 0);
  }

  transform(real: Float32Array, imaginary: Float32Array) {
    const { size, cosines, sines, reversedIndexes } = this;
    for (let i = 0; i < size; i++) {
      const j = reversedIndexes[i];
      if (j <= i) continue;
      [real[i], real[j]] = [real[j], real[i]];
      [imaginary[i], imaginary[j]] = [imaginary[j], imaginary[i]];
    }
    for (let length = 2; length <= size; length *= 2) {
      const half = length / 2;
      const step = size / length;
      for (let start = 0; start < size; start += length) {
        for (let k = 0; k < half; k++) {
          const cos = cosines[k * step];
          const sin = sines[k * step];
          const a = start + k;
          const b = a + half;
          const re = real[b] * cos - imaginary[b] * sin;
          const im = real[b] * sin + imaginary[b] * cos;
          real[b] = real[a] - re;
          imaginary[b] = imaginary[a] - im;
          real[a] += re;
          imaginary[a] += im;
        }
      }
    }
  }
}
